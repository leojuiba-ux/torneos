"use client";

// Página de un torneo. Este archivo carga los datos y decide qué secciones se ven;
// cada sección está en su propio archivo de esta misma carpeta:
//   clasificacion.tsx · partido-card.tsx · partidos-eliminatoria.tsx · eliminatoria.tsx (cuadro)
//   jugadores.tsx (+ invitar-form.tsx, generar-calendario.tsx) · pagos.tsx
//   salir-del-torneo.tsx · zona-peligro.tsx · compartir.tsx
//   use-en-directo.ts (actualización automática) · api.ts (llamadas al servidor) · tipos.ts

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import Cargando from "@/app/components/cargando";
import { Cuadro, Posiciones, type PartidoEl } from "./eliminatoria";
import Clasificacion from "./clasificacion";
import PartidoCard from "./partido-card";
import PartidosEliminatoria from "./partidos-eliminatoria";
import Inscripciones from "./inscripciones";
import Jugadores from "./jugadores";
import { AmpliarTorneo, PagarTorneo } from "./pagos";
import FaseGrupos from "./fase-grupos";
import SalirDelTorneo from "./salir-del-torneo";
import ZonaPeligro from "./zona-peligro";
import Compartir from "./compartir";
import PremiosTorneo, { Campeon } from "./premios-torneo";
import { ganadores } from "@/lib/premios";
import { reglas, textoFormato } from "@/lib/deportes";
import { useEnDirecto } from "./use-en-directo";
import type { CorreoJugador, FilaClasificacion, MiembroPareja, Participante, Partido, Torneo } from "./tipos";

// useParams necesita un <Suspense> alrededor en esta versión de Next (cacheComponents activado).
export default function TorneoPage() {
  return (
    <Suspense fallback={<Cargando />}>
      <TorneoContenido />
    </Suspense>
  );
}

function TorneoContenido() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: cargandoUsuario } = useUser();
  const userId = user?.id;

  const [torneo, setTorneo] = useState<Torneo | null>(null);
  const [participantes, setParticipantes] = useState<Participante[]>([]);
  const [partidos, setPartidos] = useState<Partido[]>([]);
  const [tabla, setTabla] = useState<FilaClasificacion[]>([]);
  const [miJugadorId, setMiJugadorId] = useState<string | null>(null);
  const [miembros, setMiembros] = useState<MiembroPareja[]>([]);
  const [correos, setCorreos] = useState<Map<string, CorreoJugador>>(new Map());
  const [estado, setEstado] = useState<"cargando" | "ok" | "no-encontrado" | "error">("cargando");
  // Filas de la clasificación que acaban de cambiar (se resaltan un par de segundos).
  const [recienCambiados, setRecienCambiados] = useState<Set<string>>(new Set());
  const tablaAnterior = useRef<Map<string, string>>(new Map());

  const cargar = useCallback(async () => {
    if (!userId) return;
    const [t, pa, pt, cl, clf, yo, co, pm] = await Promise.all([
      supabase.from("torneos").select("*").eq("id", id).maybeSingle(),
      supabase.from("participantes").select("jugador_id, jugadores(nombre)").eq("torneo_id", id),
      supabase
        .from("partidos")
        .select(
          "id, jugador_a_id, jugador_b_id, fecha_limite, estado, ganador_id, ronda, posicion, es_tercer_puesto, grupo, sets_partido(numero_set, juegos_a, juegos_b)"
        )
        .eq("torneo_id", id)
        .order("fecha_limite", { ascending: true }),
      supabase.from("clasificacion").select("*").eq("torneo_id", id).order("posicion", { ascending: true }),
      // Solo existe tras ejecutar docs/doble-liga.sql; en otros tipos de torneo no se usa.
      supabase.from("clasificacion_final").select("*").eq("torneo_id", id).order("posicion", { ascending: true }),
      supabase.from("jugadores").select("id").eq("user_id", userId).maybeSingle(),
      // Los correos solo los entrega la base de datos al organizador del torneo.
      supabase.rpc("correos_torneo", { p_torneo: id }),
      supabase.from("pareja_miembros").select("jugador_id, pareja_id, titular, parejas(nombre)").eq("torneo_id", id),
    ]);

    if (t.error) {
      // Sin conexión o fallo del servidor: si ya había datos, se dejan; si no, pantalla de error.
      setEstado((e) => (e === "ok" ? e : "error"));
      return;
    }
    if (!t.data) {
      setEstado("no-encontrado");
      return;
    }
    const nuevaTabla = ((t.data.tipo === "doble_liga" ? clf.data : cl.data) ?? []) as FilaClasificacion[];
    const huella = (f: FilaClasificacion) => `${f.posicion}|${f.jugados}|${f.puntos}`;
    if (tablaAnterior.current.size > 0) {
      const cambiados = new Set(nuevaTabla.filter((f) => tablaAnterior.current.get(f.jugador_id) !== huella(f)).map((f) => f.jugador_id));
      if (cambiados.size > 0) {
        setRecienCambiados(cambiados);
        setTimeout(() => setRecienCambiados(new Set()), 2500);
      }
    }
    tablaAnterior.current = new Map(nuevaTabla.map((f) => [f.jugador_id, huella(f)]));

    setTorneo(t.data as Torneo);
    setMiembros((pm.data ?? []) as unknown as MiembroPareja[]);
    setParticipantes((pa.data ?? []) as unknown as Participante[]);
    setPartidos((pt.data ?? []) as unknown as Partido[]);
    setTabla(nuevaTabla);
    setMiJugadorId((yo.data as { id: string } | null)?.id ?? null);
    setCorreos(new Map(((co.data ?? []) as CorreoJugador[]).map((c) => [c.jugador_id, c])));
    setEstado("ok");
  }, [id, userId]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const enDirecto = useEnDirecto(id, estado === "ok", cargar);

  // Al volver de Stripe (?pago=ok) el torneo se activa por aviso del servidor: consultamos unos segundos hasta verlo.
  const parametroPago = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("pago") : null;
  const esperandoPago = parametroPago === "ok";
  const esperandoAmpliacion = parametroPago === "ampliado";
  const sigueBorrador = torneo?.estado === "borrador";
  useEffect(() => {
    if (!esperandoPago || !sigueBorrador) return;
    const t = setInterval(cargar, 3000);
    const parar = setTimeout(() => clearInterval(t), 60000);
    return () => {
      clearInterval(t);
      clearTimeout(parar);
    };
  }, [esperandoPago, sigueBorrador, cargar]);
  useEffect(() => {
    if (!esperandoAmpliacion) return;
    const t = setInterval(cargar, 3000);
    const parar = setTimeout(() => clearInterval(t), 30000);
    return () => {
      clearInterval(t);
      clearTimeout(parar);
    };
  }, [esperandoAmpliacion, cargar]);

  if (cargandoUsuario) return <Cargando />;

  if (!user) {
    return (
      <main className="mx-auto max-w-2xl lg:max-w-6xl p-6">
        <p className="mb-4">Entra para ver este torneo.</p>
        <Link href="/login" className="btn-primario">
          Entrar
        </Link>
      </main>
    );
  }

  if (estado === "cargando") return <Cargando texto="Cargando torneo…" />;

  if (estado === "error") {
    return (
      <main className="mx-auto flex max-w-2xl lg:max-w-6xl flex-col gap-4 p-6">
        <Link href="/" className="enlace-volver">Mis torneos</Link>
        <p className="caja-aviso text-sm">No hemos podido cargar el torneo. Comprueba tu conexión.</p>
        <button type="button" onClick={() => { setEstado("cargando"); cargar(); }} className="btn-primario self-start">
          Volver a intentarlo
        </button>
      </main>
    );
  }

  if (estado === "no-encontrado" || !torneo) {
    return (
      <main className="mx-auto max-w-2xl lg:max-w-6xl p-6">
        <Link href="/" className="enlace-volver">Mis torneos</Link>
        <p className="mt-4">No encontramos este torneo, o no tienes acceso a él.</p>
      </main>
    );
  }

  const esOrganizador = torneo.creado_por === user.id;
  const esDobles = torneo.modalidad === "dobles";
  // Si estoy en una pareja, mi "jugador" en los partidos es el titular de mi pareja.
  const miPareja = miembros.find((m) => m.jugador_id === miJugadorId)?.pareja_id ?? null;
  const miTitular =
    miPareja !== null ? (miembros.find((m) => m.pareja_id === miPareja && m.titular)?.jugador_id ?? null) : miJugadorId;
  const nombres = new Map(participantes.map((p) => [p.jugador_id, p.jugadores?.nombre ?? "—"]));
  for (const m of miembros) if (m.titular && m.parejas?.nombre) nombres.set(m.jugador_id, m.parejas.nombre);
  // En dobles, las posiciones muestran la inicial de cada jugador de la pareja (titular primero).
  const etiquetaPareja = (jugadorId: string): string | null => {
    if (!esDobles) return null;
    const pareja = miembros.find((m) => m.jugador_id === jugadorId)?.pareja_id;
    if (!pareja) return null;
    const ids = miembros.filter((m) => m.pareja_id === pareja).sort((a, b) => Number(b.titular) - Number(a.titular)).map((m) => m.jugador_id);
    const letras = ids.map((id) => (participantes.find((p) => p.jugador_id === id)?.jugadores?.nombre ?? "").trim().charAt(0).toUpperCase());
    return letras.every(Boolean) ? letras.join(" y ") : null;
  };
  const calendarioGenerado = partidos.length > 0;
  const esDobleLiga = torneo.tipo === "doble_liga";
  const esGrupos = torneo.tipo === "grupos" || esDobleLiga;
  const partidosFinal = esGrupos ? partidos.filter((p) => p.grupo === null) : partidos;
  const hayFinal = esGrupos && partidosFinal.length > 0;
  const esEliminatoria = torneo.tipo === "eliminatoria" || (hayFinal && !esDobleLiga);
  const estoyDentro = miJugadorId !== null && participantes.some((p) => p.jugador_id === miJugadorId);
  const yaHaJugado = partidos.some(
    (p) => p.estado === "jugado" && (p.jugador_a_id === miTitular || p.jugador_b_id === miTitular)
  );

  // En grupos, el torneo solo termina cuando se ha jugado la eliminatoria final.
  const podio = torneo.cancelado_en || (esGrupos && !hayFinal) ? null : ganadores(esDobleLiga ? "liga" : torneo.tipo, partidosFinal, tabla);
  const nombresPodio = podio
    ? Object.fromEntries(([1, 2, 3] as const).map((n) => [n, podio[n].map((j) => nombres.get(j) ?? "—").join(" y ")]))
    : undefined;

  return (
    <main className="mx-auto max-w-2xl lg:max-w-6xl p-6">
      <Link href="/" className="enlace-volver">Mis torneos</Link>
      <div className="hero mb-6 mt-3">
        {torneo.logo_url && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={torneo.logo_url} alt={`Logo de ${torneo.nombre}`} className="mb-3 h-16 w-16 rounded-xl bg-white object-contain p-1" />
        )}
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-widest text-lima">
          {[reglas(torneo.deporte).nombre, torneo.organizacion, torneo.tipo === "eliminatoria" ? "Eliminatoria" : esDobleLiga ? "Doble liga" : esGrupos ? "Grupos + eliminatoria" : null, esDobles ? "Dobles" : null]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <p className="mb-1 text-sm text-lima">
          {textoFormato(torneo.deporte, torneo.sets_por_partido, torneo.juegos_por_set)} {esOrganizador && "· Eres el organizador"}
        </p>
        <h1 className="titulo-hero">{torneo.nombre}</h1>
        {torneo.estado === "activo" && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Compartir deporte={torneo.deporte} torneoId={torneo.id} nombre={torneo.nombre} />
            {enDirecto && calendarioGenerado && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-lima">
                <span className="h-2 w-2 animate-pulse rounded-full bg-lima motion-reduce:animate-none" aria-hidden="true" />
                En directo
              </span>
            )}
          </div>
        )}
      </div>
      {torneo.cancelado_en && (
        <p className="mb-6 caja-aviso text-sm">
          Este torneo está cancelado. Se conserva todo, pero no se pueden apuntar resultados ni añadir jugadores.
        </p>
      )}

      {nombresPodio?.[1] && <Campeon nombre={nombresPodio[1]} premio={torneo.premios?.find((p) => p.puesto === 1)?.premio} />}

      {torneo.estado === "borrador" && esOrganizador && (
        <PagarTorneo torneo={torneo} numJugadores={participantes.length} esperandoPago={esperandoPago} />
      )}
      {torneo.publico && esOrganizador && !calendarioGenerado && !torneo.cancelado_en && (
        <Inscripciones torneo={torneo} numJugadores={participantes.length} alCambiar={cargar} />
      )}
      {torneo.estado === "borrador" && !esOrganizador && (
        <p className="mb-6 caja-aviso text-sm">Este torneo todavía no está activo: el organizador aún no lo ha pagado.</p>
      )}

      {esOrganizador && torneo.estado === "activo" && torneo.pagado_en && torneo.max_jugadores !== null && !calendarioGenerado && !torneo.cancelado_en && (
        <AmpliarTorneo torneo={torneo} numJugadores={participantes.length} esperando={esperandoAmpliacion} />
      )}

      {!calendarioGenerado && torneo.estado !== "borrador" && (
        <p className="mb-6 text-sm text-suave">
          {esOrganizador
            ? torneo.tipo !== "liga"
              ? "Invita a los jugadores y genera el cuadro cuando estén todos."
              : "Invita a los jugadores y genera el calendario cuando estén todos."
            : "El organizador aún no ha generado el calendario."}
        </p>
      )}

      <div className={calendarioGenerado ? "lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-8" : ""}>
      <div>
      {calendarioGenerado && esGrupos && (
        <FaseGrupos
          torneo={torneo}
          partidos={partidos}
          nombres={nombres}
          esOrganizador={esOrganizador}
          miJugadorId={miTitular}
          hayFinal={hayFinal}
          alGuardar={cargar}
        />
      )}
      {calendarioGenerado && (!esGrupos || hayFinal) &&
        (esEliminatoria ? (
          <>
            <section className="mb-8">
              <h2 className="titulo-2 mb-2">Cuadro</h2>
              <Cuadro partidos={partidosFinal as PartidoEl[]} nombres={nombres} />
            </section>
            <section className="mb-8">
              <h2 className="titulo-2 mb-2">Posiciones</h2>
              <Posiciones tabla={tabla} partidos={partidosFinal as PartidoEl[]} esYo={(jid) => jid === miTitular} etiqueta={etiquetaPareja} />
            </section>
            <PartidosEliminatoria
              partidos={partidosFinal}
              nombres={nombres}
              torneo={torneo}
              esOrganizador={esOrganizador}
              miJugadorId={miTitular}
              alGuardar={cargar}
            />
          </>
        ) : (
          <>
            <section className="mb-8">
              <h2 className="titulo-2 mb-2">{esDobleLiga ? "Liga final" : "Clasificación"}</h2>
              <Clasificacion unidad={reglas(torneo.deporte).unidad} tabla={tabla} recienCambiados={recienCambiados} />
            </section>
            <section className="mb-8">
              <h2 className="titulo-2 mb-2">Partidos</h2>
              <ul className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start">
                {partidosFinal.map((p) => {
                  const esMio = miTitular !== null && (p.jugador_a_id === miTitular || p.jugador_b_id === miTitular);
                  return (
                    <PartidoCard
                      key={p.id}
                      partido={p}
                      nombres={nombres}
                      torneo={torneo}
                      esMio={esMio}
                      puedeEditar={!torneo.cancelado_en && (esOrganizador || esMio)}
                      alGuardar={cargar}
                    />
                  );
                })}
              </ul>
            </section>
          </>
        ))}
      </div>
      <div>
      <PremiosTorneo torneo={torneo} nombres={nombresPodio} puedeEditar={esOrganizador && !podio && !torneo.cancelado_en} alCambiar={cargar} />
      <Jugadores
        torneo={torneo}
        participantes={participantes}
        miembros={miembros}
        correos={correos}
        esOrganizador={esOrganizador}
        calendarioGenerado={calendarioGenerado}
        alCambiar={cargar}
      />

      {estoyDentro && !torneo.cancelado_en && (
        <SalirDelTorneo torneoId={torneo.id} yaHaJugado={yaHaJugado} cuadroHecho={(esEliminatoria || esGrupos) && calendarioGenerado} />
      )}

      {esOrganizador && torneo.estado === "activo" && <ZonaPeligro torneo={torneo} alCambiar={cargar} />}
      </div>
      </div>
    </main>
  );
}
