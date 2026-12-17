// Premios opcionales de un torneo. La base de datos repite estos límites (docs/premios.sql).
export type Premio = { puesto: 1 | 2 | 3 | null; titulo: string | null; premio: string };

export const NOMBRE_PUESTO = { 1: "Campeón", 2: "Subcampeón", 3: "Tercer puesto" } as const;
export const MAX_ESPECIALES = 3;

export const tituloPremio = (p: Premio) => (p.puesto ? NOMBRE_PUESTO[p.puesto] : p.titulo ?? "");

// Quita lo vacío antes de guardar. Sin premios → null.
export function limpiarPremios(lista: Premio[], conTercero: boolean): Premio[] | null {
  const limpios = lista
    .map((p) => ({ puesto: p.puesto, titulo: p.puesto ? null : p.titulo?.trim() || null, premio: p.premio.trim() }))
    .filter((p) => p.premio && (p.puesto ? conTercero || p.puesto !== 3 : p.titulo));
  return limpios.length ? limpios.sort((a, b) => (a.puesto ?? 4) - (b.puesto ?? 4)) : null;
}

type PartidoPremio = {
  estado: "pendiente" | "jugado"; ganador_id: string | null; jugador_a_id: string | null; jugador_b_id: string | null;
  ronda: number | null; es_tercer_puesto: boolean;
};

// Quién ha quedado 1.º, 2.º y 3.º. Null mientras el torneo no haya terminado.
export function ganadores(
  tipo: "liga" | "eliminatoria" | "grupos" | "doble_liga",
  partidos: PartidoPremio[],
  tabla: { jugador_id: string; posicion: number }[]
): Record<1 | 2 | 3, string[]> | null {
  if (!partidos.length || partidos.some((p) => p.estado !== "jugado")) return null;
  if (tipo === "liga") {
    const en = (n: number) => tabla.filter((f) => f.posicion === n).map((f) => f.jugador_id);
    return { 1: en(1), 2: en(2), 3: en(3) };
  }
  const cuadro = partidos.filter((p) => p.ronda && !p.es_tercer_puesto);
  const final = cuadro.reduce<PartidoPremio | null>((m, p) => (!m || p.ronda! > m.ronda! ? p : m), null);
  if (!final?.ganador_id) return null;
  const otro = final.ganador_id === final.jugador_a_id ? final.jugador_b_id : final.jugador_a_id;
  const tercero = partidos.find((p) => p.es_tercer_puesto)?.ganador_id;
  return { 1: [final.ganador_id], 2: otro ? [otro] : [], 3: tercero ? [tercero] : [] };
}
