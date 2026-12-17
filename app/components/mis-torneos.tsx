"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { lugarRonda } from "@/app/torneos/[id]/eliminatoria";
import Cargando from "@/app/components/cargando";
import { Copa } from "@/app/components/premios";
import type { Premio } from "@/lib/premios";
import { reglas } from "@/lib/deportes";

type Torneo = {
  id: string; nombre: string; creado_por: string; cancelado_en: string | null; estado: "borrador" | "activo"; borrador_expira: string | null;
  deporte: string; organizacion: string | null; tipo: "liga" | "eliminatoria" | "grupos" | "doble_liga"; logo_url: string | null; publico?: boolean; premios: Premio[] | null;
};
type Partido = {
  id: string; torneo_id: string; jugador_a_id: string | null; jugador_b_id: string | null;
  estado: "pendiente" | "jugado"; fecha_limite: string | null; ronda: number | null; es_tercer_puesto: boolean; grupo: number | null;
};
type Participante = { torneo_id: string; jugador_id: string; jugadores: { nombre: string } | null };
type Fila = { torneo_id: string; jugador_id: string; posicion: number };
type Miembro = { torneo_id: string; jugador_id: string; pareja_id: string; titular: boolean; parejas: { nombre: string } | null };

type Proximo = { partido: Partido; rival: string; vencido: boolean };

function fecha(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

const chip = "rounded-full px-[9px] py-[3px] text-xs font-semibold";

function BloqueProximo({ p }: { p: Proximo }) {
  const f = p.partido.fecha_limite;
  return (
    <span className={`flex items-center justify-between gap-2 rounded-[10px] px-3 py-2.5 ${p.vencido ? "bg-aviso" : "bg-[#F4FBD3]"}`}>
      <span className="flex flex-col">
        <span className={`text-[11px] font-semibold uppercase tracking-[0.1em] ${p.vencido ? "text-arcilla-oscura" : "text-suave"}`}>
          {p.vencido ? "Plazo vencido" : "Tu próximo partido"}
        </span>
        <span className="text-sm font-semibold">vs {p.rival}</span>
      </span>
      {f && <span className={`text-[13px] font-semibold ${p.vencido ? "text-arcilla-oscura" : "text-bosque"}`}>{p.vencido ? `el ${fecha(f)}` : `hasta el ${fecha(f)}`}</span>}
    </span>
  );
}

export default function MisTorneos({ userId }: { userId: string }) {
  const [datos, setDatos] = useState<{
    torneos: Torneo[]; participantes: Participante[]; partidos: Partido[]; filas: Fila[]; yo: string | null; miembros: Miembro[];
  } | null>(null);
  const [verCancelados, setVerCancelados] = useState(false);
  const [permisos, setPermisos] = useState<{ administrador: boolean; puede_crear: boolean } | null>(null);
  const [error, setError] = useState("");
  const [pendientesDe, setPendientesDe] = useState<Map<string, number>>(new Map());

  useEffect(() => {
    supabase.rpc("solicitudes_pendientes").then(({ data }) =>
      setPendientesDe(new Map(((data ?? []) as { torneo_id: string; n: number }[]).map((s) => [s.torneo_id, s.n])))
    );
  }, []);

  useEffect(() => {
    supabase.rpc("mis_permisos").then(({ data }) => setPermisos((data ?? null) as { administrador: boolean; puede_crear: boolean } | null));
  }, []);

  useEffect(() => {
    // Gracias a las reglas de seguridad, solo llegan los torneos que organizas o en los que juegas.
    Promise.all([
      supabase.from("torneos").select("*").order("creado_en", { ascending: false }),
      supabase.from("participantes").select("torneo_id, jugador_id, jugadores(nombre)"),
      supabase.from("partidos").select("id, torneo_id, jugador_a_id, jugador_b_id, estado, fecha_limite, ronda, es_tercer_puesto, grupo"),
      supabase.from("clasificacion").select("torneo_id, jugador_id, posicion"),
      supabase.from("jugadores").select("id").eq("user_id", userId).maybeSingle(),
      supabase.from("pareja_miembros").select("torneo_id, jugador_id, pareja_id, titular, parejas(nombre)"),
    ]).then(([t, pa, pt, cl, yo, pm]) => {
      if (t.error) {
        setError("No se han podido cargar tus torneos. Prueba a recargar la página.");
        return;
      }
      setDatos({
        torneos: (t.data ?? []) as Torneo[],
        participantes: (pa.data ?? []) as unknown as Participante[],
        partidos: (pt.data ?? []) as Partido[],
        filas: (cl.data ?? []) as Fila[],
        yo: (yo.data as { id: string } | null)?.id ?? null,
        miembros: (pm.data ?? []) as unknown as Miembro[],
      });
    });
  }, [userId]);

  if (error) return <main className="mx-auto max-w-2xl lg:max-w-6xl p-6"><p className="caja-aviso text-sm">{error}</p></main>;
  if (!datos) return <Cargando />;

  const { torneos: todos, participantes, partidos, filas, yo, miembros } = datos;
  // Los borradores (torneos sin pagar) no se mezclan con los demás: van en su bloque, al final.
  // Excepción: un torneo público de otra persona en el que ya te han aceptado se ve aunque aún no esté pagado.
  const torneos = todos.filter((t) => t.estado !== "borrador" || (t.publico && t.creado_por !== userId));
  const borradores = todos.filter((t) => t.estado === "borrador" && t.creado_por === userId);
  const hoy = new Date().toISOString().slice(0, 10);
  const nombres = new Map(participantes.map((p) => [p.jugador_id, p.jugadores?.nombre ?? "—"]));
  // En dobles, el "jugador" de un partido es el titular de la pareja, y se nombra por pareja.
  const miembroDe = (torneoId: string, jugadorId: string) =>
    miembros.find((m) => m.torneo_id === torneoId && m.jugador_id === jugadorId);
  const titularDeYo = (torneoId: string): string | null => {
    if (!yo) return null;
    const pareja = miembroDe(torneoId, yo)?.pareja_id;
    if (!pareja) return yo;
    return miembros.find((m) => m.torneo_id === torneoId && m.pareja_id === pareja && m.titular)?.jugador_id ?? yo;
  };
  const nombreLado = (torneoId: string, titular: string) =>
    miembros.find((m) => m.torneo_id === torneoId && m.jugador_id === titular && m.titular)?.parejas?.nombre ??
    nombres.get(titular) ?? "—";

  // Mis partidos por jugar (con los dos jugadores ya conocidos), el más urgente primero.
  const activos = new Set(torneos.filter((t) => !t.cancelado_en).map((t) => t.id));
  const mios: Proximo[] = partidos
    .filter((p) => {
      const mi = yo ? titularDeYo(p.torneo_id) : null;
      return mi && activos.has(p.torneo_id) && p.estado === "pendiente" && p.jugador_a_id && p.jugador_b_id && (p.jugador_a_id === mi || p.jugador_b_id === mi);
    })
    .map((p) => {
      const mi = titularDeYo(p.torneo_id);
      const rivalId = p.jugador_a_id === mi ? p.jugador_b_id! : p.jugador_a_id!;
      return {
        partido: p,
        rival: nombreLado(p.torneo_id, rivalId),
        vencido: p.fecha_limite !== null && p.fecha_limite < hoy,
      };
    })
    .sort((a, b) => (a.partido.fecha_limite ?? "9999").localeCompare(b.partido.fecha_limite ?? "9999"));
  const proximoGlobal = mios[0];
  const torneoDe = (id: string) => torneos.find((t) => t.id === id);

  function renderTarjeta(t: Torneo) {
    const suyos = partidos.filter((p) => p.torneo_id === t.id);
    const jugados = suyos.filter((p) => p.estado === "jugado").length;
    const pendientes = suyos.length - jugados;
    const n = participantes.filter((p) => p.torneo_id === t.id).length;
    const organizo = t.creado_por === userId;
    const eliminatoria = t.tipo === "eliminatoria";
    const enPreparacion = suyos.length === 0;
    const terminado = !enPreparacion && pendientes === 0 && (t.tipo !== "grupos" || suyos.some((p) => p.ronda)) && (t.tipo !== "doble_liga" || suyos.some((p) => p.grupo === null));
    const proximo = mios.find((m) => m.partido.torneo_id === t.id);
    const miTitular = yo ? titularDeYo(t.id) : null;
    const miFila = miTitular ? filas.find((f) => f.torneo_id === t.id && f.jugador_id === miTitular) : undefined;

    let estado = "En juego";
    if (enPreparacion) estado = "En preparación";
    else if (terminado) estado = "Terminado";
    else if (eliminatoria) {
      const total = suyos.reduce((m, p) => (!p.es_tercer_puesto && p.ronda ? Math.max(m, p.ronda) : m), 0);
      const pend = suyos.filter((p) => p.estado === "pendiente" && !p.es_tercer_puesto && p.ronda);
      const r = pend.length ? Math.min(...pend.map((p) => p.ronda!)) : total;
      estado = `En ${lugarRonda(r, total)}`;
    }
    const campeon = terminado && miFila?.posicion === 1;

    return (
      <Link
        key={t.id}
        href={`/torneos/${t.id}`}
        className={`flex flex-col gap-[11px] rounded-[14px] border bg-white p-4 hover:bg-white/60 ${t.cancelado_en ? "opacity-60" : ""}`}
      >
        <span className="flex items-start justify-between gap-2.5">
          {t.logo_url && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={t.logo_url} alt="" className="h-10 w-10 shrink-0 rounded-lg border bg-white object-contain" />
          )}
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className={`text-[17px] font-semibold ${t.cancelado_en ? "line-through text-suave" : ""}`}>{t.nombre}</span>
            {t.organizacion && <span className="text-[13px] text-suave">{t.organizacion}</span>}
          </span>
          <span className={`${chip} whitespace-nowrap px-2.5 py-1 ${organizo ? "bg-lima text-bosque" : "bg-[#EFE5D6] text-suave"}`}>
            {organizo ? "Organizador" : "Jugador"}
          </span>
        </span>

        <span className="flex flex-wrap gap-1.5">
          <span className={`${chip} bg-[#EFE5D6] text-suave`}>{reglas(t.deporte).nombre}</span>
          <span className={`${chip} bg-[#EFE5D6] text-suave`}>{eliminatoria ? "Eliminatoria" : t.tipo === "grupos" ? "Grupos" : t.tipo === "doble_liga" ? "Doble liga" : "Liga"}</span>
          {t.premios && !t.cancelado_en && (
            <span className={`${chip} inline-flex items-center gap-1 bg-[#EFE5D6] text-suave`}><Copa className="h-3.5 w-3.5" />Premios</span>
          )}
          {t.cancelado_en ? (
            <span className={`${chip} bg-aviso text-arcilla-oscura`}>Cancelado</span>
          ) : (
            <span className={`${chip} ${enPreparacion ? "bg-aviso text-arcilla-oscura" : terminado && !campeon ? "bg-[#EFE5D6] text-suave" : "bg-lima text-bosque"}`}>
              {campeon ? "Campeón" : estado}
            </span>
          )}
        </span>

        {pendientesDe.get(t.id) && (
          <span className="self-start rounded-full bg-arcilla px-2.5 py-1 text-xs font-semibold text-white">
            {pendientesDe.get(t.id)} {pendientesDe.get(t.id) === 1 ? "solicitud nueva" : "solicitudes nuevas"}
          </span>
        )}

        {!t.cancelado_en && (
          <>
            {enPreparacion && (
              <span className="text-[13px] text-suave">
                {organizo
                  ? `${n} ${n === 1 ? "jugador apuntado" : "jugadores apuntados"} · falta generar el ${eliminatoria ? "cuadro" : "calendario"}`
                  : `El organizador lo está preparando · ${n} ${n === 1 ? "jugador" : "jugadores"}`}
              </span>
            )}
            {!enPreparacion && !terminado && (
              <>
                {proximo && <BloqueProximo p={proximo} />}
                {!eliminatoria ? (
                  <span className="flex flex-col gap-[5px]">
                    <span className="h-2 overflow-hidden rounded-full bg-[#EFE5D6]">
                      <span className="block h-full rounded-full bg-bosque" style={{ width: `${Math.round((100 * jugados) / suyos.length)}%` }} />
                    </span>
                    <span className="text-xs text-suave">{jugados} de {suyos.length} partidos jugados</span>
                  </span>
                ) : (
                  !proximo && <span className="text-[13px] text-suave">{jugados} {jugados === 1 ? "partido jugado" : "partidos jugados"}</span>
                )}
              </>
            )}
            {terminado && (
              <span className="text-[13px] text-suave">
                {campeon ? `¡Ganaste el torneo!${t.premios?.[0]?.puesto === 1 ? ` Premio: ${t.premios[0].premio}` : ""}` : miFila ? `Quedaste ${miFila.posicion}.º de ${n}` : "Torneo terminado"}
              </span>
            )}
          </>
        )}
      </Link>
    );
  }

  const activosLista = torneos.filter((t) => !t.cancelado_en);
  const cancelados = torneos.filter((t) => t.cancelado_en);
  const organizo = activosLista.filter((t) => t.creado_por === userId);
  const juego = activosLista.filter((t) => t.creado_por !== userId);
  const bloqueBorradores =
    borradores.length > 0 ? (
      <section className="mt-4 flex flex-col gap-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-suave">Borradores</h2>
        <p className="text-[13px] leading-snug text-suave">
          Torneos que aún no has pagado. Cuando los actives podrás generar el calendario e invitar a los jugadores.
        </p>
        <div className="flex flex-col gap-2.5 lg:grid lg:grid-cols-3">
        {borradores.map((t) => {
          const n = participantes.filter((p) => p.torneo_id === t.id).length;
          return (
            <Link key={t.id} href={`/torneos/${t.id}`} className="flex flex-col gap-1 rounded-[14px] border border-dashed border-campo bg-white p-4 hover:bg-white/60">
              <span className="flex items-start justify-between gap-2.5">
                <span className="text-[17px] font-semibold">{t.nombre}</span>
                <span className={`${chip} whitespace-nowrap bg-aviso text-arcilla-oscura`}>
                  {pendientesDe.get(t.id) ? `${pendientesDe.get(t.id)} solicitudes` : t.publico ? "Público · sin pagar" : "Sin pagar"}
                </span>
              </span>
              <span className="text-[13px] text-suave">
                {reglas(t.deporte).nombre} · {n} {n === 1 ? "jugador apuntado" : "jugadores apuntados"}
                {t.borrador_expira && ` · se borra el ${new Date(t.borrador_expira).toLocaleDateString("es-ES", { day: "numeric", month: "long" })}`}
              </span>
            </Link>
          );
        })}
        </div>
      </section>
    ) : null;
  const etiqueta = "mb-[-4px] mt-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-suave";

  if (torneos.length === 0) {
    return (
      <main className="mx-auto flex max-w-2xl lg:max-w-6xl flex-col gap-3.5 p-6">
        <div className="flex flex-col gap-1">
          <h1 className="titulo-1 !text-[40px]">Mis torneos</h1>
          <p className="text-sm text-suave">Todavía no tienes ninguno</p>
        </div>
        <div className="flex flex-col items-center gap-2.5 rounded-[14px] border-2 border-dashed border-campo bg-white px-[18px] py-6 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-lima font-display text-[34px] font-bold text-bosque" aria-hidden>+</span>
          <span className="text-[17px] font-semibold">Crea tu primer torneo</span>
          <span className="text-sm leading-normal text-suave">
            Liga o eliminatoria: invitas a los jugadores, generas el calendario y cada uno apunta sus resultados.
          </span>
          <Link href="/torneos/nuevo" className="btn-primario mt-1.5 self-stretch">Crear torneo</Link>
        </div>
        <p className="text-sm leading-normal text-suave">
          ¿Te han invitado a uno? Entra con el mismo correo al que te llegó el aviso y aparecerá aquí.
        </p>
        {bloqueBorradores}
      </main>
    );
  }

  const nT = activosLista.length;
  return (
    <main className="mx-auto flex max-w-2xl lg:max-w-6xl flex-col gap-3.5 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="titulo-1 !text-[40px]">Mis torneos</h1>
        <p className="text-sm text-suave">
          {nT} {nT === 1 ? "torneo" : "torneos"}
          {mios.length > 0 && ` · ${mios.length} ${mios.length === 1 ? "partido" : "partidos"} por jugar`}
        </p>
      </div>

      {permisos && (
        <Link href="/torneos/nuevo" className="btn-primario flex items-center justify-center gap-2 !py-3.5 lg:self-start lg:!px-10">
          <span className="text-2xl leading-none" aria-hidden>+</span> Crear torneo
        </Link>
      )}
      {permisos?.administrador && (
        <Link href="/admin/organizadores" className="self-start text-sm font-semibold text-bosque underline">
          Gestionar organizadores
        </Link>
      )}

      {proximoGlobal && (
        <div className="flex flex-col gap-2 rounded-[14px] bg-bosque p-4 text-arena lg:p-6">
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-lima">Te toca jugar</span>
          <span className="font-display text-[26px] font-bold uppercase leading-[1.05]">vs {proximoGlobal.rival}</span>
          <span className="text-sm text-[#E8EFD8]">
            {torneoDe(proximoGlobal.partido.torneo_id)?.nombre}
            {proximoGlobal.partido.fecha_limite &&
              ` · ${proximoGlobal.vencido ? "plazo vencido el" : "hasta el"} ${fecha(proximoGlobal.partido.fecha_limite)}`}
          </span>
          <Link href={`/torneos/${proximoGlobal.partido.torneo_id}`} className="mt-1 self-start rounded-[10px] bg-lima px-3.5 py-[9px] text-sm font-semibold text-bosque">
            Apuntar resultado
          </Link>
        </div>
      )}

      {organizo.length > 0 && <h2 className={etiqueta}>Organizo</h2>}
      {organizo.length > 0 && <div className="flex flex-col gap-3.5 lg:grid lg:grid-cols-3 lg:items-start">{organizo.map((t) => renderTarjeta(t))}</div>}
      {juego.length > 0 && <h2 className={etiqueta}>Juego</h2>}
      {juego.length > 0 && <div className="flex flex-col gap-3.5 lg:grid lg:grid-cols-3 lg:items-start">{juego.map((t) => renderTarjeta(t))}</div>}

      {cancelados.length > 0 && (
        <>
          <button type="button" onClick={() => setVerCancelados(!verCancelados)} className="self-start text-sm font-semibold text-suave underline">
            {verCancelados ? "Ocultar cancelados" : `Ver cancelados (${cancelados.length})`}
          </button>
          {verCancelados && <div className="flex flex-col gap-3.5 lg:grid lg:grid-cols-3 lg:items-start">{cancelados.map((t) => renderTarjeta(t))}</div>}
        </>
      )}
      {bloqueBorradores}
    </main>
  );
}
