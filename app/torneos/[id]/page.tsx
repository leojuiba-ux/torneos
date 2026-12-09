"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import { Cuadro, Posiciones, PartidoEnEspera, nombreRonda, totalRondas, type PartidoEl } from "./eliminatoria";

type Torneo = {
  id: string;
  nombre: string;
  deporte: string;
  creado_por: string;
  fecha_inicio: string | null;
  sets_por_partido: number;
  juegos_por_set: number;
  cancelado_en: string | null;
  estado: "borrador" | "activo";
  borrador_expira: string | null;
  pagado_en: string | null;
  max_jugadores: number | null;
  organizacion: string | null;
  tipo: "liga" | "eliminatoria";
  modalidad: "individual" | "dobles";
  eliminatoria_sorteo: boolean;
  tercer_puesto: boolean;
};
type Participante = {
  jugador_id: string;
  jugadores: { nombre: string } | null;
};
// En dobles, cada pareja tiene un titular que aparece en los partidos y en la clasificación.
type MiembroPareja = {
  jugador_id: string;
  pareja_id: string;
  titular: boolean;
  parejas: { nombre: string } | null;
};
type CorreoJugador = { jugador_id: string; correo: string; correo_rebotado: boolean; rebote_motivo: string | null };
type SetPartido = { numero_set: number; juegos_a: number; juegos_b: number };
type Partido = {
  id: string;
  jugador_a_id: string | null;
  jugador_b_id: string | null;
  fecha_limite: string | null;
  estado: "pendiente" | "jugado";
  ganador_id: string | null;
  ronda: number | null;
  posicion: number | null;
  es_tercer_puesto: boolean;
  sets_partido: SetPartido[];
};
type FilaClasificacion = {
  jugador_id: string;
  nombre: string;
  jugados: number;
  ganados: number;
  perdidos: number;
  puntos: number;
  dif_sets: number;
  dif_juegos: number;
  posicion: number;
  nombre_pareja: string | null;
};

// useParams necesita un <Suspense> alrededor en esta versión de Next (cacheComponents activado).
export default function TorneoPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-2xl p-6">Cargando…</main>}>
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
  const [estado, setEstado] = useState<"cargando" | "ok" | "no-encontrado">("cargando");

  const cargar = useCallback(async () => {
    if (!userId) return;
    const [t, pa, pt, cl, yo, co, pm] = await Promise.all([
      supabase.from("torneos").select("*").eq("id", id).maybeSingle(),
      supabase
        .from("participantes")
        .select("jugador_id, jugadores(nombre)")
        .eq("torneo_id", id),
      supabase
        .from("partidos")
        .select(
          "id, jugador_a_id, jugador_b_id, fecha_limite, estado, ganador_id, ronda, posicion, es_tercer_puesto, sets_partido(numero_set, juegos_a, juegos_b)"
        )
        .eq("torneo_id", id)
        .order("fecha_limite", { ascending: true }),
      supabase
        .from("clasificacion")
        .select("*")
        .eq("torneo_id", id)
        .order("posicion", { ascending: true }),
      supabase.from("jugadores").select("id").eq("user_id", userId).maybeSingle(),
      // Los correos solo los entrega la base de datos al organizador del torneo.
      supabase.rpc("correos_torneo", { p_torneo: id }),
      supabase
        .from("pareja_miembros")
        .select("jugador_id, pareja_id, titular, parejas(nombre)")
        .eq("torneo_id", id),
    ]);

    if (!t.data) {
      setEstado("no-encontrado");
      return;
    }
    setTorneo(t.data as Torneo);
    setMiembros((pm.data ?? []) as unknown as MiembroPareja[]);
    setParticipantes((pa.data ?? []) as unknown as Participante[]);
    setPartidos((pt.data ?? []) as unknown as Partido[]);
    setTabla((cl.data ?? []) as FilaClasificacion[]);
    setMiJugadorId((yo.data as { id: string } | null)?.id ?? null);
    setCorreos(new Map(((co.data ?? []) as CorreoJugador[]).map((c) => [c.jugador_id, c])));
    setEstado("ok");
  }, [id, userId]);

  useEffect(() => {
    cargar();
  }, [cargar]);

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

  async function quitarJugador(jugadorId: string, nombre: string) {
    if (!confirm(`¿Quitar a ${nombre} del torneo?`)) return;
    const { error } = await supabase.from("participantes").delete().eq("torneo_id", id).eq("jugador_id", jugadorId);
    if (error) {
      alert(error.message);
      return;
    }
    cargar();
  }

  if (cargandoUsuario) return <main className="mx-auto max-w-2xl p-6">Cargando…</main>;

  if (!user) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <p className="mb-4">Entra para ver este torneo.</p>
        <Link href="/login" className="btn-primario">
          Entrar
        </Link>
      </main>
    );
  }

  if (estado === "cargando") return <main className="mx-auto max-w-2xl p-6">Cargando…</main>;

  if (estado === "no-encontrado" || !torneo) {
    return (
      <main className="mx-auto max-w-2xl p-6">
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
  const esEliminatoria = torneo.tipo === "eliminatoria";
  const estoyDentro = miJugadorId !== null && participantes.some((p) => p.jugador_id === miJugadorId);
  const yaHaJugado = partidos.some(
    (p) => p.estado === "jugado" && (p.jugador_a_id === miTitular || p.jugador_b_id === miTitular)
  );

  return (
    <main className="mx-auto max-w-2xl p-6">
      <Link href="/" className="enlace-volver">Mis torneos</Link>
      <div className="hero mb-6 mt-3">
        {(torneo.organizacion || esEliminatoria || esDobles) && (
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-widest text-lima">
            {[torneo.organizacion, esEliminatoria ? "Eliminatoria" : null, esDobles ? "Dobles" : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}
        <p className="mb-1 text-sm text-lima">
          Al mejor de {torneo.sets_por_partido} {torneo.sets_por_partido === 1 ? "set" : "sets"} · sets a{" "}
          {torneo.juegos_por_set} juegos {esOrganizador && "· Eres el organizador"}
        </p>
        <h1 className="titulo-hero">{torneo.nombre}</h1>
      </div>
      {torneo.cancelado_en && (
        <p className="mb-6 caja-aviso text-sm">
          Este torneo está cancelado. Se conserva todo, pero no se pueden apuntar resultados ni añadir jugadores.
        </p>
      )}

      {torneo.estado === "borrador" && esOrganizador && (
        <PagarTorneo torneo={torneo} numJugadores={participantes.length} esperandoPago={esperandoPago} />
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
            ? esEliminatoria
              ? "Invita a los jugadores y genera el cuadro cuando estén todos."
              : "Invita a los jugadores y genera el calendario cuando estén todos."
            : "El organizador aún no ha generado el calendario."}
        </p>
      )}

      {calendarioGenerado && (
        <>
          {esEliminatoria ? (
            <>
              {/* CUADRO */}
              <section className="mb-8">
                <h2 className="titulo-2 mb-2">Cuadro</h2>
                <Cuadro partidos={partidos as PartidoEl[]} nombres={nombres} />
              </section>
              <section className="mb-8">
                <h2 className="titulo-2 mb-2">Posiciones</h2>
                <Posiciones
                  tabla={tabla}
                  partidos={partidos as PartidoEl[]}
                  esYo={(jid) => jid === miTitular}
                  etiqueta={etiquetaPareja}
                />
              </section>
              {/* PARTIDOS POR RONDA */}
              <PartidosEliminatoria
                partidos={partidos}
                nombres={nombres}
                torneo={torneo}
                esOrganizador={esOrganizador}
                miJugadorId={miTitular}
                alGuardar={cargar}
              />
            </>
          ) : (
            <>
          {/* CLASIFICACIÓN */}
          <section className="mb-8">
            <h2 className="titulo-2 mb-2">Clasificación</h2>
            <div className="tarjeta overflow-x-auto py-2">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="py-2 pr-3 text-xs font-normal text-suave">#</th>
                    <th className="py-2 pr-3 text-xs font-normal text-suave">Jugador</th>
                    <th className="py-2 pr-3 text-xs font-normal text-suave" title="Partidos jugados">PJ</th>
                    <th className="py-2 pr-3 text-xs font-normal text-suave" title="Ganados">G</th>
                    <th className="py-2 pr-3 text-xs font-normal text-suave" title="Perdidos">P</th>
                    <th className="py-2 pr-3 text-xs font-normal text-suave">Pts</th>
                    <th className="py-2 pr-3 text-xs font-normal text-suave" title="Diferencia de sets">Sets</th>
                    <th className="py-2 text-xs font-normal text-suave" title="Diferencia de juegos">Juegos</th>
                  </tr>
                </thead>
                <tbody>
                  {tabla.map((f) => (
                    <tr key={f.jugador_id} className="border-b last:border-0">
                      <td className={`py-2.5 pr-3 font-bold ${f.posicion === 1 ? "text-arcilla" : ""}`}>{f.posicion}</td>
                      <td className="py-2.5 pr-3 font-semibold">
                        <Link href={`/jugador/${f.jugador_id}`} className="hover:underline">{f.nombre_pareja ?? f.nombre}</Link>
                      </td>
                      <td className="py-2.5 pr-3">{f.jugados}</td>
                      <td className="py-2.5 pr-3">{f.ganados}</td>
                      <td className="py-2.5 pr-3">{f.perdidos}</td>
                      <td className="py-2.5 pr-3 font-bold">{f.puntos}</td>
                      <td className="py-2.5 pr-3">{f.dif_sets > 0 ? `+${f.dif_sets}` : f.dif_sets}</td>
                      <td className="py-2.5">{f.dif_juegos > 0 ? `+${f.dif_juegos}` : f.dif_juegos}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* PARTIDOS */}
          <section className="mb-8">
            <h2 className="titulo-2 mb-2">Partidos</h2>
            <ul className="flex flex-col gap-3">
              {partidos.map((p) => (
                <PartidoCard
                  key={p.id}
                  partido={p}
                  nombres={nombres}
                  torneo={torneo}
                  puedeEditar={!torneo.cancelado_en && (esOrganizador || p.jugador_a_id === miTitular || p.jugador_b_id === miTitular)}
                  alGuardar={cargar}
                />
              ))}
            </ul>
          </section>
            </>
          )}
        </>
      )}

      {/* JUGADORES */}
      <section className="mb-8">
        <h2 className="titulo-2 mb-2">Jugadores ({participantes.length})</h2>
        {participantes.length > 0 && (
          <div className="tarjeta mb-4 py-1 text-sm">
            {participantes.map((p) => (
              <div key={p.jugador_id} className="border-b py-3 last:border-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">
                    <Link href={`/jugador/${p.jugador_id}`} className="hover:underline">{p.jugadores?.nombre}</Link>
                  </p>
                  {esOrganizador && !calendarioGenerado && !torneo.cancelado_en && (
                    <button type="button" onClick={() => quitarJugador(p.jugador_id, p.jugadores?.nombre ?? "este jugador")} className="btn-nav">
                      Quitar
                    </button>
                  )}
                </div>
                {esDobles && miembros.find((m) => m.jugador_id === p.jugador_id)?.parejas?.nombre && (
                  <p className="text-xs text-suave">
                    Pareja: {miembros.find((m) => m.jugador_id === p.jugador_id)?.parejas?.nombre}
                  </p>
                )}
                {esOrganizador && p.jugadores && correos.get(p.jugador_id) && (
                  <p className="text-suave">
                    {correos.get(p.jugador_id)!.correo}
                    {!calendarioGenerado && !torneo.cancelado_en && torneo.estado !== "borrador" && (
                      <BotonReenviar torneoId={torneo.id} nombre={p.jugadores.nombre} correo={correos.get(p.jugador_id)!.correo} />
                    )}
                    {correos.get(p.jugador_id)!.correo_rebotado && (
                      <span className="block font-semibold text-arcilla-oscura" title={correos.get(p.jugador_id)!.rebote_motivo ?? ""}>
                        ⚠ Este correo no existe o no recibe mensajes. Revísalo.
                      </span>
                    )}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {esOrganizador && !calendarioGenerado && !torneo.cancelado_en && (
          <div className="flex flex-col gap-4">
            <InvitarForm torneoId={torneo.id} yaDentro={new Set(participantes.map((p) => p.jugador_id))} alTerminar={cargar} />
            {participantes.length >= 2 && torneo.estado !== "borrador" && (
              <GenerarCalendario torneo={torneo} numJugadores={participantes.length} alTerminar={cargar} />
            )}
          </div>
        )}
      </section>

      {estoyDentro && !torneo.cancelado_en && (
        <SalirDelTorneo torneoId={torneo.id} yaHaJugado={yaHaJugado} cuadroHecho={esEliminatoria && calendarioGenerado} />
      )}

      {esOrganizador && torneo.estado === "activo" && <ZonaPeligro torneo={torneo} alCambiar={cargar} />}
    </main>
  );
}

function SalirDelTorneo({ torneoId, yaHaJugado, cuadroHecho }: { torneoId: string; yaHaJugado: boolean; cuadroHecho: boolean }) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  async function salir() {
    if (
      !confirm(
        "Vas a SALIR de este torneo.\n\nSe borrarán tus partidos pendientes y tus rivales dejarán de tenerlos. Para volver a entrar, el organizador tendrá que invitarte otra vez.\n\n¿Continuar?"
      )
    )
      return;
    setOcupado(true);
    setError("");
    const { error } = await supabase.rpc("salir_del_torneo", { p_torneo: torneoId });
    if (error) {
      setOcupado(false);
      setError(error.message);
      return;
    }
    router.push("/");
  }

  return (
    <section className="tarjeta mb-8 flex flex-col gap-2.5">
      <h3 className="titulo-3">Salir del torneo</h3>
      {cuadroHecho ? (
        <p className="text-sm leading-relaxed text-suave">
          En una eliminatoria el cuadro ya está hecho y no se puede salir. Si hay algún problema, habla con el
          organizador.
        </p>
      ) : yaHaJugado ? (
        <p className="text-sm leading-relaxed text-suave">
          Ya has jugado un partido, así que no puedes salir del torneo. Si hay algún problema, habla con el
          organizador.
        </p>
      ) : (
        <>
          <p className="text-sm leading-relaxed text-suave">
            Puedes salir mientras no hayas jugado ningún partido. Se borrarán tus partidos pendientes y tus
            rivales dejarán de tenerlos. Si cambias de idea, el organizador tendrá que volver a invitarte.
          </p>
          <button onClick={salir} disabled={ocupado} className="btn-secundario self-start">
            {ocupado ? "Saliendo…" : "Salir del torneo"}
          </button>
        </>
      )}
      {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
    </section>
  );
}

function ZonaPeligro({ torneo, alCambiar }: { torneo: Torneo; alCambiar: () => void }) {
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [escrito, setEscrito] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const cancelado = torneo.cancelado_en !== null;

  const [pidiendo, setPidiendo] = useState<"no" | "pedido">("no");
  const [codigo, setCodigo] = useState("");

  async function llamar(cuerpo: object) {
    const { data } = await supabase.auth.getSession();
    const res = await fetch("/api/torneos/cancelar", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
      body: JSON.stringify({ torneoId: torneo.id, ...cuerpo }),
    });
    return (await res.json().catch(() => ({ error: "Respuesta no válida del servidor." }))) as { error?: string };
  }

  async function pedirCodigo() {
    setOcupado(true);
    setError("");
    const r = await llamar({ accion: "pedir" });
    setOcupado(false);
    if (r.error) return setError(r.error);
    setPidiendo("pedido");
  }

  async function confirmarCancelacion() {
    setOcupado(true);
    setError("");
    const r = await llamar({ accion: "confirmar", codigo: codigo.trim() });
    setOcupado(false);
    if (r.error) return setError(r.error);
    setPidiendo("no");
    setCodigo("");
    alCambiar();
  }

  async function reactivar() {
    if (!confirm("Vas a REACTIVAR este torneo. Se podrán volver a apuntar resultados.\n\n¿Continuar?")) return;
    setOcupado(true);
    setError("");
    const { error } = await supabase.from("torneos").update({ cancelado_en: null }).eq("id", torneo.id);
    setOcupado(false);
    if (error) return setError(error.message);
    alCambiar();
  }

  async function borrar() {
    setOcupado(true);
    setError("");
    const { error } = await supabase.from("torneos").delete().eq("id", torneo.id);
    if (error) {
      setOcupado(false);
      setError(error.message);
      return;
    }
    router.push("/");
  }

  return (
    <section className="mb-8 zona-peligro">
      <div className="mb-4">
        <h3 className="titulo-3 mb-1 text-arcilla-oscura">{cancelado ? "Reactivar torneo" : "Cancelar torneo"}</h3>
        <p className="mb-2 text-sm text-suave">
          {cancelado
            ? "El torneo vuelve a estar activo y se pueden apuntar resultados otra vez."
            : "El torneo queda congelado: se conservan jugadores, partidos y resultados, pero no se podrán apuntar más resultados ni añadir jugadores. Es reversible: puedes reactivarlo cuando quieras."}
        </p>
        {cancelado ? (
          <button onClick={reactivar} disabled={ocupado} className="btn-secundario">
            Reactivar torneo
          </button>
        ) : pidiendo === "no" ? (
          <button onClick={pedirCodigo} disabled={ocupado} className="btn-secundario">
            {ocupado ? "Enviando código…" : "Cancelar torneo…"}
          </button>
        ) : (
          <div className="flex flex-col gap-2">
            <label className="etiqueta">
              Te hemos enviado un código de 6 cifras a tu correo. Escríbelo para confirmar:
              <input
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                className="campo mt-1 w-full"
              />
            </label>
            <div className="flex gap-2">
              <button onClick={confirmarCancelacion} disabled={ocupado || codigo.length !== 6} className="btn-primario">
                {ocupado ? "Comprobando…" : "Cancelar el torneo"}
              </button>
              <button onClick={() => { setPidiendo("no"); setCodigo(""); setError(""); }} className="btn-secundario">
                Volver
              </button>
            </div>
          </div>
        )}
      </div>

      {torneo.pagado_en ? (
        <p className="text-sm text-suave">
          Los torneos pagados no se pueden borrar: si ya no los necesitas, cancélalos. Para cualquier otra cosa, escribe a info@gorondia.com.
        </p>
      ) : (
      <div>
        <h3 className="titulo-3 mb-1 text-arcilla-oscura">Borrar torneo para siempre</h3>
        <p className="mb-2 text-sm text-suave">
          Se eliminan el torneo, sus jugadores inscritos, todos los partidos y todos los resultados.{" "}
          <strong>No se puede deshacer.</strong> Si solo quieres dejar de usarlo, es mejor cancelarlo.
        </p>
        {!confirmando ? (
          <button
            onClick={() => setConfirmando(true)}
            className="btn-primario"
          >
            Borrar torneo…
          </button>
        ) : (
          <div className="flex flex-col gap-2">
            <label className="etiqueta">
              Para confirmar, escribe el nombre del torneo: <strong>{torneo.nombre}</strong>
              <input
                value={escrito}
                onChange={(e) => setEscrito(e.target.value)}
                className="campo mt-1 w-full"
                autoComplete="off"
              />
            </label>
            <div className="flex gap-2">
              <button
                onClick={borrar}
                disabled={ocupado || escrito.trim() !== torneo.nombre.trim()}
                className="btn-primario"
              >
                {ocupado ? "Borrando…" : "Borrar definitivamente"}
              </button>
              <button
                onClick={() => {
                  setConfirmando(false);
                  setEscrito("");
                }}
                className="btn-secundario"
              >
                No borrar
              </button>
            </div>
          </div>
        )}
      </div>
      )}
      {error && <p className="mt-3 text-sm text-arcilla-oscura">{error}</p>}
    </section>
  );
}

function AmpliarTorneo({ torneo, numJugadores, esperando }: { torneo: Torneo; numJugadores: number; esperando: boolean }) {
  const max = torneo.max_jugadores as number;
  const opciones = [1, 2, 3, 4].map((k) => max + 10 * k).filter((t) => t <= 100);
  const [tope, setTope] = useState(opciones[0] ?? max);
  const [abierto, setAbierto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  async function pagar() {
    setOcupado(true);
    setError("");
    const { data } = await supabase.auth.getSession();
    const res = await fetch("/api/pagos/ampliar", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
      body: JSON.stringify({ torneoId: torneo.id, tope }),
    });
    const r = (await res.json().catch(() => ({ error: "Respuesta no válida del servidor." }))) as { url?: string; error?: string };
    if (!r.url) {
      setOcupado(false);
      setError(r.error ?? "No se pudo iniciar el pago.");
      return;
    }
    window.location.href = r.url;
  }

  if (opciones.length === 0) return null;
  return (
    <section className="mb-6 tarjeta">
      <p className="text-sm">
        Tu pago cubre hasta <strong>{max}</strong> jugadores · apuntados: <strong>{numJugadores}</strong>
      </p>
      {esperando && <p className="mt-2 caja-aviso text-sm">Estamos confirmando tu pago… el nuevo límite aparecerá en unos segundos.</p>}
      {!abierto ? (
        <button type="button" onClick={() => setAbierto(true)} className="btn-secundario mt-2">
          Ampliar jugadores
        </button>
      ) : (
        <div className="mt-3 flex flex-col gap-2">
          <label className="etiqueta">
            Ampliar hasta
            <select value={tope} onChange={(e) => setTope(Number(e.target.value))} className="campo">
              {opciones.map((t) => (
                <option key={t} value={t}>
                  {t} jugadores · +{precioEuros(t) - precioEuros(max)} €
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-2">
            <button type="button" onClick={pagar} disabled={ocupado} className="btn-primario">
              {ocupado ? "Abriendo el pago…" : "Pagar la diferencia"}
            </button>
            <button type="button" onClick={() => setAbierto(false)} className="btn-secundario">
              Cancelar
            </button>
          </div>
          {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
        </div>
      )}
    </section>
  );
}

// El precio mostrado es orientativo: el que se cobra lo calcula el servidor con los jugadores apuntados.
function precioEuros(n: number) {
  return n <= 16 ? 10 : 10 + 5 * Math.ceil((n - 16) / 10);
}

function PagarTorneo({ torneo, numJugadores, esperandoPago }: { torneo: Torneo; numJugadores: number; esperandoPago: boolean }) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [descartando, setDescartando] = useState(false);

  async function pagar() {
    setOcupado(true);
    setError("");
    const { data } = await supabase.auth.getSession();
    const res = await fetch("/api/pagos/crear-sesion", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
      body: JSON.stringify({ torneoId: torneo.id }),
    });
    const r = (await res.json().catch(() => ({ error: "Respuesta no válida del servidor." }))) as { url?: string; error?: string };
    if (!r.url) {
      setOcupado(false);
      setError(r.error ?? "No se pudo iniciar el pago.");
      return;
    }
    window.location.href = r.url;
  }

  async function descartar() {
    if (!confirm("Se borrará este torneo y los jugadores que hayas añadido. ¿Continuar?")) return;
    setDescartando(true);
    const { error } = await supabase.from("torneos").delete().eq("id", torneo.id);
    if (error) {
      setDescartando(false);
      setError(error.message);
      return;
    }
    router.push("/");
  }

  const caduca = torneo.borrador_expira
    ? new Date(torneo.borrador_expira).toLocaleString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })
    : null;

  if (esperandoPago) {
    return <p className="mb-6 caja-aviso text-sm">Estamos confirmando tu pago… En unos segundos el torneo se activará solo.</p>;
  }
  return (
    <section className="mb-6 tarjeta">
      <h2 className="titulo-2 mb-1">Torneo sin activar</h2>
      <p className="mb-3 text-sm leading-relaxed text-suave">
        Configura el torneo y añade a tus jugadores. Cuando estés listo, págalo para activarlo: entonces podrás generar el
        calendario y se enviarán las invitaciones. {caduca && <>Si no lo pagas, se borrará el {caduca}.</>}
      </p>
      <p className="mb-3 text-sm">
        Jugadores apuntados: <strong>{numJugadores}</strong>
        {numJugadores >= 2 && (
          <>
            {" · "}Precio: <strong>{precioEuros(numJugadores)} €</strong>
          </>
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        <button onClick={pagar} disabled={ocupado || numJugadores < 2} className="btn-primario">
          {ocupado ? "Abriendo el pago…" : "Pagar y activar el torneo"}
        </button>
        <button onClick={descartar} disabled={descartando} className="btn-secundario">
          Descartar borrador
        </button>
      </div>
      {numJugadores < 2 && <p className="mt-2 text-xs text-suave">Añade al menos 2 jugadores para poder pagar.</p>}
      <p className="mt-3 text-xs text-suave">
        10 € hasta 16 jugadores · 15 € hasta 26 · 20 € hasta 36 · +5 € por cada 10 más. ¿Organizas muchos torneos? Pide ser
        organizador en info@gorondia.com.
      </p>
      {error && <p className="mt-2 text-sm text-arcilla-oscura">{error}</p>}
    </section>
  );
}

async function invitar(torneoId: string, nombre: string, correo: string, reenviar: boolean, jugadorId?: string) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch("/api/invitar", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.session?.access_token ?? ""}`,
    },
    body: JSON.stringify(jugadorId ? { torneoId, jugadorId } : { torneoId, nombre, correo, reenviar }),
  });
  return (await res.json().catch(() => ({ error: "Respuesta no válida del servidor." }))) as {
    error?: string;
    aviso?: string;
    enviado?: boolean;
  };
}

function BotonReenviar({ torneoId, nombre, correo }: { torneoId: string; nombre: string; correo: string }) {
  const [estado, setEstado] = useState<"" | "enviando" | "ok" | string>("");
  async function reenviar() {
    setEstado("enviando");
    const r = await invitar(torneoId, nombre, correo, true);
    setEstado(r.error ? `Error: ${r.error}` : r.enviado ? "ok" : `Error: ${r.aviso ?? "no enviado"}`);
  }
  return (
    <>
      {" · "}
      <button onClick={reenviar} disabled={estado === "enviando"} className="font-semibold text-bosque">
        {estado === "enviando" ? "Enviando…" : estado === "ok" ? "Enviado ✓" : "Reenviar correo"}
      </button>
      {estado.startsWith("Error") && <span className="text-arcilla-oscura"> {estado}</span>}
    </>
  );
}

type Favorito = { id: string; nombre: string; alias: string | null };

function sinTildes(t: string) {
  return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

// Nombre con la parte escrita resaltada (como en el diseño: en color arcilla).
function Resaltado({ texto, buscado }: { texto: string; buscado: string }) {
  const i = sinTildes(texto).indexOf(sinTildes(buscado.trim()));
  if (i < 0 || !buscado.trim()) return <>{texto}</>;
  const f = i + buscado.trim().length;
  return (
    <>
      {texto.slice(0, i)}
      <span className="text-arcilla">{texto.slice(i, f)}</span>
      {texto.slice(f)}
    </>
  );
}

function InvitarForm({
  torneoId,
  yaDentro,
  alTerminar,
}: {
  torneoId: string;
  yaDentro: Set<string>;
  alTerminar: () => void;
}) {
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [favoritos, setFavoritos] = useState<Favorito[]>([]);
  const [elegido, setElegido] = useState<Favorito | null>(null);
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    supabase.rpc("mis_favoritos").then(({ data }) => setFavoritos((data ?? []) as Favorito[]));
  }, []);

  const q = sinTildes(nombre.trim());
  const sugerencias =
    q.length === 0
      ? []
      : favoritos
          .filter((f) => !yaDentro.has(f.id) && (sinTildes(f.nombre).includes(q) || sinTildes(f.alias ?? "").includes(q)))
          .slice(0, 5);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError("");
    setAviso("");
    const r = elegido
      ? await invitar(torneoId, elegido.nombre, "", false, elegido.id)
      : await invitar(torneoId, nombre, correo, false);
    setEnviando(false);
    if (r.error) {
      setError(r.error);
      return;
    }
    setAviso(
      r.enviado
        ? elegido
          ? `Añadido. Hemos avisado a ${elegido.nombre} por correo.`
          : `Añadido. Hemos enviado un correo a ${correo}.`
        : r.aviso ?? "Añadido."
    );
    setNombre("");
    setCorreo("");
    setElegido(null);
    alTerminar();
    // El favorito recién añadido ya no se sugiere: se filtra solo con yaDentro.
  }

  return (
    <form onSubmit={enviar} className="tarjeta flex flex-col gap-3">
      <h3 className="titulo-3">Añadir jugador</h3>

      {elegido ? (
        <div className="flex items-center justify-between gap-3 rounded-[10px] bg-lima px-3.5 py-2.5 text-bosque">
          <span className="min-w-0 truncate font-semibold">
            ★ {elegido.nombre}
            {elegido.alias && <span className="font-normal"> @{elegido.alias}</span>}
          </span>
          <button
            type="button"
            onClick={() => {
              setElegido(null);
              setNombre("");
            }}
            className="shrink-0 text-sm font-semibold underline"
          >
            Cambiar
          </button>
        </div>
      ) : (
        <div className="relative">
          <input
            required
            maxLength={60}
            pattern=".*\S.*"
            title="Escribe un nombre"
            autoComplete="off"
            aria-label="Nombre del jugador"
            aria-autocomplete="list"
            aria-expanded={abierto && sugerencias.length > 0}
            value={nombre}
            onChange={(e) => {
              setNombre(e.target.value);
              setAbierto(true);
            }}
            onFocus={() => setAbierto(true)}
            onBlur={() => setAbierto(false)}
            onKeyDown={(e) => e.key === "Escape" && setAbierto(false)}
            placeholder="Nombre"
            className="campo w-full"
          />
          {abierto && sugerencias.length > 0 && (
            <ul
              role="listbox"
              aria-label="Tus favoritos"
              className="absolute left-0 right-0 z-10 mt-1 overflow-hidden rounded-[10px] border border-campo bg-white shadow-md"
            >
              <li className="bg-arena px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-suave">
                Tus favoritos
              </li>
              {sugerencias.map((f) => (
                <li key={f.id} role="option" aria-selected={false}>
                  <button
                    type="button"
                    // mouseDown (y no click) para elegir antes de que el campo pierda el foco
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setElegido(f);
                      setAbierto(false);
                    }}
                    className="flex w-full items-center gap-2.5 border-t px-3.5 py-2.5 text-left hover:bg-[#F4FBD3]"
                  >
                    <span className="text-arcilla" aria-hidden>★</span>
                    <span className="font-semibold">
                      <Resaltado texto={f.nombre} buscado={nombre} />
                    </span>
                    {f.alias && <span className="text-sm text-suave">@{f.alias}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!elegido && (
        <input
          required
          type="email"
          maxLength={254}
          autoComplete="off"
          aria-label="Correo del jugador"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          placeholder="correo@ejemplo.com"
          className="campo"
        />
      )}
      <button disabled={enviando} className="btn-primario">
        {enviando ? "Añadiendo…" : "Añadir"}
      </button>
      {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
      {aviso && <p className="text-sm text-bosque">{aviso}</p>}
      <p className="text-xs text-suave">
        {elegido
          ? "Tiene cuenta en Rondia: no hace falta su correo. Le llegará un aviso."
          : "Le llegará un correo avisándole. Para entrar, debe usar este mismo correo en la pantalla de entrar."}
      </p>
    </form>
  );
}

function GenerarCalendario({
  torneo,
  numJugadores,
  alTerminar,
}: {
  torneo: Torneo;
  numJugadores: number;
  alTerminar: () => void;
}) {
  const torneoId = torneo.id;
  const eliminatoria = torneo.tipo === "eliminatoria";
  const [primerPlazo, setPrimerPlazo] = useState("");
  const [dias, setDias] = useState("7");
  const [error, setError] = useState("");
  const [generando, setGenerando] = useState(false);

  async function generar(e: React.FormEvent) {
    e.preventDefault();
    if (
      !confirm(
        eliminatoria
          ? "Al generar el cuadro ya no podrás añadir más jugadores ni cambiar los emparejamientos. ¿Continuar?"
          : "Al generar el calendario ya no podrás añadir más jugadores. ¿Continuar?"
      )
    )
      return;
    setGenerando(true);
    setError("");
    const { error } = await supabase.rpc("generar_calendario", {
      p_torneo: torneoId,
      p_primer_plazo: primerPlazo || null,
      p_dias_por_ronda: Number(dias),
    });
    setGenerando(false);
    if (error) {
      setError(error.message);
      return;
    }
    alTerminar();
  }

  return (
    <form onSubmit={generar} className="tarjeta flex flex-col gap-3">
      <h3 className="titulo-3">{eliminatoria ? "Generar cuadro" : "Generar calendario"}</h3>
      {eliminatoria && (
        <p className="text-sm leading-relaxed text-suave">
          {torneo.eliminatoria_sorteo
            ? "Los emparejamientos se sortearán al azar."
            : "Los emparejamientos seguirán el orden en que añadiste a los jugadores: el primero se mide con el último."}{" "}
          Si no sois 4, 8, 16… jugadores, los primeros pasan directamente a la siguiente ronda.
          {torneo.tercer_puesto && numJugadores < 4 && " El partido por el tercer puesto necesita al menos 4 jugadores."}
        </p>
      )}
      <label className="etiqueta">
        Fecha límite de la primera ronda (opcional)
        <input
          type="date"
          value={primerPlazo}
          onChange={(e) => setPrimerPlazo(e.target.value)}
          className="campo"
        />
      </label>
      <label className="etiqueta">
        Días entre rondas
        <input
          type="number"
          min={1}
          required
          value={dias}
          onChange={(e) => setDias(e.target.value)}
          className="campo"
        />
      </label>
      {torneo.modalidad === "dobles" && (
        <p className="text-sm leading-relaxed text-suave">
          Las parejas se sortean al azar al generar. Hace falta un número par de jugadores, con un mínimo de 4.
          {numJugadores % 2 === 1 && (
            <span className="block font-semibold text-arcilla-oscura">
              Ahora sois {numJugadores}. Añade a una persona más antes de generar.
            </span>
          )}
        </p>
      )}
      <button
        disabled={generando || (torneo.modalidad === "dobles" && (numJugadores < 4 || numJugadores % 2 === 1))}
        className="btn-verde"
      >
        {generando ? "Generando…" : eliminatoria ? "Generar cuadro" : "Generar partidos"}
      </button>
      {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
    </form>
  );
}

// Partidos de una eliminatoria, agrupados por ronda: primero los que faltan, luego los jugados.
function PartidosEliminatoria({
  partidos,
  nombres,
  torneo,
  esOrganizador,
  miJugadorId,
  alGuardar,
}: {
  partidos: Partido[];
  nombres: Map<string, string>;
  torneo: Torneo;
  esOrganizador: boolean;
  miJugadorId: string | null;
  alGuardar: () => void;
}) {
  const total = totalRondas(partidos as PartidoEl[]);
  const grupos: { clave: string; titulo: string; lista: Partido[] }[] = [];
  for (let r = 1; r <= total; r++) {
    grupos.push({
      clave: `r${r}`,
      titulo: nombreRonda(r, total),
      lista: partidos.filter((p) => !p.es_tercer_puesto && p.ronda === r).sort((a, b) => (a.posicion ?? 0) - (b.posicion ?? 0)),
    });
  }
  const tercero = partidos.filter((p) => p.es_tercer_puesto);
  if (tercero.length) grupos.push({ clave: "tp", titulo: "Tercer puesto", lista: tercero });

  const tarjeta = (p: Partido) => {
    const completo = p.jugador_a_id !== null && p.jugador_b_id !== null;
    if (!completo) return <PartidoEnEspera key={p.id} p={p as PartidoEl} nombres={nombres} total={total} />;
    return (
      <PartidoCard
        key={p.id}
        partido={p}
        nombres={nombres}
        torneo={torneo}
        puedeEditar={!torneo.cancelado_en && (esOrganizador || p.jugador_a_id === miJugadorId || p.jugador_b_id === miJugadorId)}
        alGuardar={alGuardar}
      />
    );
  };

  return (
    <section className="mb-8">
      <h2 className="titulo-2 mb-2">Partidos</h2>
      <div className="flex flex-col gap-5">
        {grupos.map((g) => {
          const pendientes = g.lista.filter((p) => p.estado === "pendiente");
          const jugados = g.lista.filter((p) => p.estado === "jugado");
          if (g.lista.length === 0) return null;
          return (
            <div key={g.clave}>
              {pendientes.length > 0 && (
                <>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-suave">{g.titulo}</h3>
                  <ul className="flex flex-col gap-3">{pendientes.map(tarjeta)}</ul>
                </>
              )}
              {jugados.length > 0 && (
                <>
                  <h3 className={`mb-2 text-xs font-semibold uppercase tracking-widest text-suave ${pendientes.length ? "mt-4" : ""}`}>
                    {g.titulo} · jugados
                  </h3>
                  <ul className="flex flex-col gap-3">{jugados.map(tarjeta)}</ul>
                </>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

async function avisarResultado(partidoId: string) {
  try {
    const { data } = await supabase.auth.getSession();
    await fetch("/api/avisar-resultado", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
      body: JSON.stringify({ partidoId }),
    });
  } catch {
    /* el aviso es un extra: nunca debe estropear el guardado del resultado */
  }
}

function formatearFecha(fecha: string) {
  return new Date(`${fecha}T00:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

function PartidoCard({
  partido,
  nombres,
  torneo,
  puedeEditar,
  alGuardar,
}: {
  partido: Partido;
  nombres: Map<string, string>;
  torneo: Torneo;
  puedeEditar: boolean;
  alGuardar: () => void;
}) {
  const nombreA = (partido.jugador_a_id && nombres.get(partido.jugador_a_id)) || "—";
  const nombreB = (partido.jugador_b_id && nombres.get(partido.jugador_b_id)) || "—";
  const setsOrdenados = [...partido.sets_partido].sort((x, y) => x.numero_set - y.numero_set);

  const [abierto, setAbierto] = useState(false);
  const [filas, setFilas] = useState<{ a: string; b: string }[]>(() =>
    Array.from({ length: torneo.sets_por_partido }, (_, i) => ({
      a: setsOrdenados[i] ? String(setsOrdenados[i].juegos_a) : "",
      b: setsOrdenados[i] ? String(setsOrdenados[i].juegos_b) : "",
    }))
  );
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  // Máximo de juegos en un set: a 6 juegos se puede llegar a 7 (7-5 o 7-6).
  const maxJuegos = torneo.juegos_por_set + 1;

  // ¿En qué set se decide el partido? (null = todavía no está decidido)
  // Ejemplo al mejor de 3: quien gana 2 sets gana el partido y el set 3 ya no se juega.
  const necesarios = Math.floor(torneo.sets_por_partido / 2) + 1;
  let decididoEn: number | null = null;
  {
    let setsA = 0;
    let setsB = 0;
    for (let i = 0; i < filas.length; i++) {
      if (filas[i].a === "" || filas[i].b === "") continue;
      const ga = Number(filas[i].a);
      const gb = Number(filas[i].b);
      if (ga > gb) setsA++;
      else if (gb > ga) setsB++;
      if (setsA >= necesarios || setsB >= necesarios) {
        decididoEn = i;
        break;
      }
    }
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    // Comprobamos aquí cada set antes de enviar, para dar un mensaje claro.
    const n = torneo.juegos_por_set;
    for (let i = 0; i < filas.length; i++) {
      if ((decididoEn !== null && i > decididoEn) || filas[i].a === "" || filas[i].b === "") continue;
      const g = Math.max(Number(filas[i].a), Number(filas[i].b));
      const p = Math.min(Number(filas[i].a), Number(filas[i].b));
      const ok = (g === n && p <= Math.max(n - 2, 0)) || (g === n + 1 && (p === n - 1 || p === n));
      if (!ok) {
        setError(
          `Set ${i + 1}: resultado imposible. Con sets a ${n} juegos, gana quien llega a ${n} con 2 de ventaja (${n}-${Math.max(n - 2, 0)} o menos), o ${n + 1}-${n - 1} / ${n + 1}-${n}.`
        );
        return;
      }
    }
    setGuardando(true);
    setError("");
    // Solo se envían los sets hasta que el partido se decide; lo que haya después se ignora.
    const sets = filas
      .filter((f, i) => (decididoEn === null || i <= decididoEn) && f.a !== "" && f.b !== "")
      .map((f) => ({ a: Number(f.a), b: Number(f.b) }));
    const { error } = await supabase.rpc("guardar_resultado", {
      p_partido: partido.id,
      p_sets: sets,
    });
    setGuardando(false);
    if (error) {
      setError(error.message);
      return;
    }
    setAbierto(false);
    alGuardar();
    avisarResultado(partido.id); // el rival recibe un correo (si no lo ha desactivado); si falla, no pasa nada
  }

  const hoy = new Date().toISOString().slice(0, 10);
  const vencido = partido.estado === "pendiente" && partido.fecha_limite !== null && partido.fecha_limite < hoy;

  return (
    <li className={`tarjeta ${abierto ? "border-2 border-bosque" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">
          <Link href={`/jugador/${partido.jugador_a_id}`} className={`hover:underline ${partido.ganador_id === partido.jugador_a_id ? "underline" : ""}`}>{nombreA}</Link>
          <span className="text-suave"> vs </span>
          <Link href={`/jugador/${partido.jugador_b_id}`} className={`hover:underline ${partido.ganador_id === partido.jugador_b_id ? "underline" : ""}`}>{nombreB}</Link>
        </p>
        {partido.estado === "jugado" ? (
          <p className="font-display text-xl font-bold text-bosque">
            {setsOrdenados.map((s) => `${s.juegos_a}-${s.juegos_b}`).join("  ")}
          </p>
        ) : partido.fecha_limite ? (
          <p className={vencido ? "pildora bg-aviso text-arcilla-oscura" : "text-sm text-suave"}>
            {vencido ? "Plazo vencido: " : "Hasta el "}
            {formatearFecha(partido.fecha_limite)}
          </p>
        ) : (
          <p className="text-sm text-suave">Pendiente</p>
        )}
      </div>

      {puedeEditar && !abierto && (
        <button onClick={() => setAbierto(true)} className="enlace-volver mt-2">
          {partido.estado === "jugado" ? "Corregir resultado" : "Apuntar resultado"}
        </button>
      )}

      {abierto && (
        <form onSubmit={guardar} className="mt-3 flex flex-col gap-3">
          <p className="text-xs text-suave">
            Escribe solo los sets que se han jugado. Cuando alguien gana el partido, los sets que sobran se
            bloquean.
          </p>
          {filas.map((f, i) => {
            const bloqueado = decididoEn !== null && i > decididoEn;
            return (
            <div key={i} className={`flex items-center gap-2 text-sm ${bloqueado ? "opacity-40" : ""}`}>
              <span className="w-12 font-semibold">Set {i + 1}</span>
              <input
                type="number"
                min={0}
                max={maxJuegos}
                aria-label={`Juegos de ${nombreA} en el set ${i + 1}`}
                value={f.a}
                disabled={bloqueado}
                onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))}
                className="campo w-20 p-2"
              />
              <span>{nombreA}</span>
              <span>–</span>
              <input
                type="number"
                min={0}
                max={maxJuegos}
                aria-label={`Juegos de ${nombreB} en el set ${i + 1}`}
                value={f.b}
                disabled={bloqueado}
                onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, b: e.target.value } : x)))}
                className="campo w-20 p-2"
              />
              <span>{nombreB}</span>
              {bloqueado && <span className="text-xs">No hace falta</span>}
            </div>
            );
          })}
          <div className="flex gap-2">
            <button disabled={guardando} className="btn-primario">
              {guardando ? "Guardando…" : "Guardar"}
            </button>
            <button type="button" onClick={() => setAbierto(false)} className="btn-secundario">
              Cancelar
            </button>
          </div>
          {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
        </form>
      )}
    </li>
  );
}
