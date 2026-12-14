// Deportes de raqueta o pala disponibles y cómo se puntúa cada uno.
// «sets_por_partido» y «juegos_por_set» de la base de datos valen para todos: en los deportes
// a puntos, «juegos_por_set» son los puntos de cada set. La base de datos repite estas reglas
// en guardar_resultado (docs/deportes.sql): si cambias algo aquí, cámbialo también allí.

export type Deporte = "tenis" | "padel" | "tenis_playa" | "tenis_mesa" | "pickleball" | "squash" | "frontenis" | "badminton";

type Reglas = {
  nombre: string;
  unidad: "juegos" | "puntos";
  sets: number[]; // opciones de «al mejor de»
  setsDefecto: number;
  meta: number; // juegos o puntos por set, por defecto
  min: number;
  max: number;
  ventaja: boolean; // hay que ganar el set por 2
};

const DE_JUEGOS = { unidad: "juegos", sets: [1, 3, 5], setsDefecto: 3, meta: 6, min: 1, max: 10, ventaja: true } as const;
const DE_PUNTOS = { unidad: "puntos", sets: [1, 3, 5], setsDefecto: 3, meta: 11, min: 5, max: 30, ventaja: true } as const;

export const DEPORTES: Record<Deporte, Reglas> = {
  tenis: { ...DE_JUEGOS, sets: [1, 3, 5], nombre: "Tenis" },
  padel: { ...DE_JUEGOS, sets: [1, 3, 5], nombre: "Pádel" },
  tenis_playa: { ...DE_JUEGOS, sets: [1, 3, 5], nombre: "Tenis playa" },
  tenis_mesa: { ...DE_PUNTOS, sets: [1, 3, 5, 7], setsDefecto: 5, nombre: "Tenis de mesa" },
  pickleball: { ...DE_PUNTOS, sets: [1, 3, 5], nombre: "Pickleball" },
  squash: { ...DE_PUNTOS, sets: [1, 3, 5], setsDefecto: 5, nombre: "Squash" },
  frontenis: { ...DE_PUNTOS, sets: [1, 3, 5], setsDefecto: 1, meta: 30, ventaja: false, nombre: "Frontenis" },
  badminton: { ...DE_PUNTOS, sets: [1, 3, 5], meta: 21, nombre: "Bádminton" },
};

export const LISTA_DEPORTES = Object.entries(DEPORTES) as [Deporte, Reglas][];

export function reglas(deporte: string | null | undefined): Reglas {
  return DEPORTES[deporte as Deporte] ?? DEPORTES.tenis;
}

// Bádminton tiene tope: a 21 puntos se gana como mucho 30-29, y a 15, 21-20.
function tope(deporte: string | null | undefined, meta: number) {
  if (deporte !== "badminton") return null;
  return meta === 21 ? 30 : meta === 15 ? 21 : null;
}

// Máximo que se puede escribir en una casilla del marcador.
export function maximoMarcador(deporte: string | null | undefined, meta: number) {
  const r = reglas(deporte);
  if (r.unidad === "juegos") return meta + 1;
  if (!r.ventaja) return meta;
  return tope(deporte, meta) ?? 99;
}

export function setValido(deporte: string | null | undefined, meta: number, a: number, b: number) {
  const r = reglas(deporte);
  const g = Math.max(a, b);
  const p = Math.min(a, b);
  if (g === p || p < 0) return false;
  if (r.unidad === "juegos") return (g === meta && p <= Math.max(meta - 2, 0)) || (g === meta + 1 && (p === meta - 1 || p === meta));
  if (!r.ventaja) return g === meta;
  const t = tope(deporte, meta);
  if (t !== null && g > t) return false;
  if (t !== null && g === t) return p === t - 1 || p === t - 2;
  return (g === meta && p <= meta - 2) || (g > meta && g - p === 2);
}

export function ayudaResultado(deporte: string | null | undefined, meta: number) {
  const r = reglas(deporte);
  if (r.unidad === "juegos")
    return `Con sets a ${meta} juegos, gana quien llega a ${meta} con 2 de ventaja (${meta}-${Math.max(meta - 2, 0)} o menos), o ${meta + 1}-${meta - 1} / ${meta + 1}-${meta}.`;
  if (!r.ventaja) return `Gana el set quien llega a ${meta} puntos.`;
  const t = tope(deporte, meta);
  return `Gana el set quien llega a ${meta} puntos con 2 de ventaja${t ? ` (como máximo, ${t}-${t - 1})` : ""}.`;
}

export function textoFormato(deporte: string | null | undefined, sets: number, meta: number) {
  return `Al mejor de ${sets} ${sets === 1 ? "set" : "sets"} · sets a ${meta} ${reglas(deporte).unidad}`;
}
