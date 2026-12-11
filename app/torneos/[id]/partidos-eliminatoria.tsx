"use client";

import { PartidoEnEspera, nombreRonda, totalRondas, type PartidoEl } from "./eliminatoria";
import PartidoCard from "./partido-card";
import type { Partido, Torneo } from "./tipos";

// Partidos de una eliminatoria, agrupados por ronda: primero los que faltan, luego los jugados.
export default function PartidosEliminatoria({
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
    const esMio = miJugadorId !== null && (p.jugador_a_id === miJugadorId || p.jugador_b_id === miJugadorId);
    return (
      <PartidoCard
        key={p.id}
        partido={p}
        nombres={nombres}
        torneo={torneo}
        esMio={esMio}
        puedeEditar={!torneo.cancelado_en && (esOrganizador || esMio)}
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
