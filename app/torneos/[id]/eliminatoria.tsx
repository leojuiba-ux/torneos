import Link from "next/link";

// Tipos mínimos que necesita la vista de eliminatoria (la página del torneo tiene los suyos más completos).
export type SetEl = { numero_set: number; juegos_a: number; juegos_b: number };
export type PartidoEl = {
  id: string;
  jugador_a_id: string | null;
  jugador_b_id: string | null;
  fecha_limite: string | null;
  estado: "pendiente" | "jugado";
  ganador_id: string | null;
  ronda: number | null;
  posicion: number | null;
  es_tercer_puesto: boolean;
  sets_partido: SetEl[];
};
export type FilaPosicion = { jugador_id: string; nombre: string; posicion: number };

export function totalRondas(partidos: PartidoEl[]) {
  return partidos.reduce((m, p) => (!p.es_tercer_puesto && p.ronda ? Math.max(m, p.ronda) : m), 0);
}

// «Final», «Semifinales», «Cuartos de final», «Octavos de final» o «Ronda N».
export function nombreRonda(ronda: number, total: number) {
  const d = total - ronda;
  if (d === 0) return "Final";
  if (d === 1) return "Semifinales";
  if (d === 2) return "Cuartos de final";
  if (d === 3) return "Octavos de final";
  return `Ronda ${ronda}`;
}

// «la final», «semifinales», «cuartos»… para frases como «En semifinales».
export function lugarRonda(ronda: number, total: number) {
  const d = total - ronda;
  return d === 0 ? "la final" : d === 1 ? "semifinales" : d === 2 ? "cuartos" : d === 3 ? "octavos" : `la ronda ${ronda}`;
}

function cuandoAcaben(ronda: number, total: number) {
  const prev = ronda - 1;
  const d = total - prev;
  if (d === 1) return "las semifinales";
  if (d === 2) return "los cuartos de final";
  if (d === 3) return "los octavos de final";
  return `la ronda ${prev}`;
}

export function fechaCorta(fecha: string) {
  return new Date(`${fecha}T00:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

function FilaJugador({
  id,
  nombre,
  juegos,
  gana,
}: {
  id: string | null;
  nombre: string | undefined;
  juegos: number[];
  gana: boolean;
}) {
  return (
    <div className={`flex items-center justify-between gap-3 px-3 py-2 ${gana ? "bg-[#F4FBD3]" : ""}`}>
      {id ? (
        <Link href={`/jugador/${id}`} className={`truncate hover:underline ${gana ? "font-bold" : ""}`}>
          {nombre ?? "—"}
        </Link>
      ) : (
        <span className="truncate italic text-suave">Por determinar</span>
      )}
      <span className={`shrink-0 tabular-nums ${gana ? "font-bold text-bosque" : "text-suave"}`}>
        {juegos.join("  ")}
      </span>
    </div>
  );
}

function Duelo({ p, nombres }: { p: PartidoEl; nombres: Map<string, string> }) {
  const sets = [...p.sets_partido].sort((x, y) => x.numero_set - y.numero_set);
  const jugado = p.estado === "jugado";
  const hoy = new Date().toISOString().slice(0, 10);
  const vencido = !jugado && p.fecha_limite !== null && p.fecha_limite < hoy && p.jugador_a_id && p.jugador_b_id;
  return (
    <li className="overflow-hidden rounded-[10px] border bg-white/50 text-sm">
      <FilaJugador
        id={p.jugador_a_id}
        nombre={p.jugador_a_id ? nombres.get(p.jugador_a_id) : undefined}
        juegos={jugado ? sets.map((s) => s.juegos_a) : []}
        gana={jugado && p.ganador_id === p.jugador_a_id}
      />
      <div className="border-t" />
      <FilaJugador
        id={p.jugador_b_id}
        nombre={p.jugador_b_id ? nombres.get(p.jugador_b_id) : undefined}
        juegos={jugado ? sets.map((s) => s.juegos_b) : []}
        gana={jugado && p.ganador_id === p.jugador_b_id}
      />
      {!jugado && p.fecha_limite && (
        <p className={`border-t px-3 py-1.5 text-xs ${vencido ? "bg-aviso font-semibold text-arcilla-oscura" : "text-suave"}`}>
          {vencido ? "Plazo vencido: " : "Hasta el "}
          {fechaCorta(p.fecha_limite)}
        </p>
      )}
    </li>
  );
}

// El cuadro: una tarjeta por ronda, con un recuadro por enfrentamiento.
export function Cuadro({ partidos, nombres }: { partidos: PartidoEl[]; nombres: Map<string, string> }) {
  const total = totalRondas(partidos);
  const rondas = Array.from({ length: total }, (_, i) => i + 1);
  const tercer = partidos.find((p) => p.es_tercer_puesto);
  return (
    <div className="tarjeta flex flex-col gap-5">
      {rondas.map((r) => {
        const duelos = partidos
          .filter((p) => !p.es_tercer_puesto && p.ronda === r)
          .sort((a, b) => (a.posicion ?? 0) - (b.posicion ?? 0));
        if (duelos.length === 0) return null;
        return (
          <div key={r}>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-suave">{nombreRonda(r, total)}</h3>
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {duelos.map((p) => (
                <Duelo key={p.id} p={p} nombres={nombres} />
              ))}
            </ul>
          </div>
        );
      })}
      {tercer && (
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-suave">Tercer puesto</h3>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            <Duelo p={tercer} nombres={nombres} />
          </ul>
        </div>
      )}
    </div>
  );
}

// Dónde está cada jugador en el cuadro, en palabras.
function estadoDe(jugadorId: string, partidos: PartidoEl[], total: number): { texto: string; destacado: boolean } {
  const tp = partidos.find((p) => p.es_tercer_puesto);
  if (tp && tp.estado === "jugado") {
    if (tp.ganador_id === jugadorId) return { texto: "Tercer puesto", destacado: false };
    if (tp.jugador_a_id === jugadorId || tp.jugador_b_id === jugadorId) return { texto: "Cuarto puesto", destacado: false };
  }
  const suyos = partidos
    .filter((p) => !p.es_tercer_puesto && (p.jugador_a_id === jugadorId || p.jugador_b_id === jugadorId))
    .sort((a, b) => (b.ronda ?? 0) - (a.ronda ?? 0));
  const ultimo = suyos[0];
  if (!ultimo) return { texto: "Sin partido", destacado: false };
  const r = ultimo.ronda ?? 0;
  const d = total - r;
  if (ultimo.estado === "pendiente") {
    const lugar = d === 0 ? "la final" : d === 1 ? "semifinales" : d === 2 ? "cuartos" : d === 3 ? "octavos" : `la ronda ${r}`;
    return { texto: `En ${lugar}`, destacado: false };
  }
  if (ultimo.ganador_id === jugadorId) return d === 0 ? { texto: "Campeón", destacado: true } : { texto: "Clasificado", destacado: false };
  if (d === 0) return { texto: "Finalista", destacado: false };
  if (d === 1) return { texto: "Semifinalista", destacado: false };
  const lugar = d === 2 ? "cuartos" : d === 3 ? "octavos" : `la ronda ${r}`;
  return { texto: `Eliminado en ${lugar}`, destacado: false };
}

export function Posiciones({
  tabla,
  partidos,
  esYo,
  etiqueta,
}: {
  tabla: FilaPosicion[];
  partidos: PartidoEl[];
  esYo: (id: string) => boolean;
  etiqueta?: (jugadorId: string) => string | null;
}) {
  const total = totalRondas(partidos);
  return (
    <div className="tarjeta py-1">
      {tabla.map((f) => {
        const e = estadoDe(f.jugador_id, partidos, total);
        return (
          <div key={f.jugador_id} className="flex items-center justify-between gap-3 border-b py-2.5 last:border-0">
            <span className="flex min-w-0 items-center gap-3">
              <span className={`w-5 text-sm font-bold ${f.posicion === 1 && e.destacado ? "text-arcilla" : "text-suave"}`}>
                {f.posicion}
              </span>
              <Link href={`/jugador/${f.jugador_id}`} className="truncate font-semibold hover:underline">
                {etiqueta?.(f.jugador_id) ?? f.nombre}
                {esYo(f.jugador_id) && <span className="font-normal text-suave"> (tú)</span>}
              </Link>
            </span>
            <span className={`pildora shrink-0 text-xs font-semibold ${e.destacado ? "bg-lima text-bosque" : "bg-borde text-suave"}`}>
              {e.texto}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// Tarjeta de un partido cuyos jugadores aún no se conocen.
export function PartidoEnEspera({ p, nombres, total }: { p: PartidoEl; nombres: Map<string, string>; total: number }) {
  return (
    <li className="rounded-[14px] border bg-[#FBF1E3] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">
          {p.jugador_a_id ? nombres.get(p.jugador_a_id) : <span className="font-normal italic text-suave">Por determinar</span>}
          <span className="text-suave"> vs </span>
          {p.jugador_b_id ? nombres.get(p.jugador_b_id) : <span className="font-normal italic text-suave">Por determinar</span>}
        </p>
        {p.fecha_limite && <p className="text-sm text-suave">Hasta el {fechaCorta(p.fecha_limite)}</p>}
      </div>
      <p className="mt-1.5 text-[13px] text-suave">Se jugará cuando acaben {cuandoAcaben(p.ronda ?? 2, total)}.</p>
    </li>
  );
}
