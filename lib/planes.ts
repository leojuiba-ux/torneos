// Planes anuales de Rondia. El precio que se cobra sale de aquí, nunca del navegador.
export type PlanSlug = "suplente" | "titular" | "crack";

export type Plan = {
  slug: PlanSlug;
  nombre: string;
  lema: string;
  torneos: number;
  jugadores: number; // bolsa de jugadores: torneos × jugadores por torneo (20, 22 o 25)
  precioCents: number;
  ahorro: number; // % frente a pagar cada torneo suelto (10 €)
  destacado?: boolean;
};

export const PLANES: Plan[] = [
  { slug: "suplente", nombre: "Suplente", lema: "Empiezas en el banquillo", torneos: 15, jugadores: 300, precioCents: 14200, ahorro: 5 },
  { slug: "titular", nombre: "Titular", lema: "El de todas las jornadas", torneos: 30, jugadores: 660, precioCents: 27000, ahorro: 10, destacado: true },
  { slug: "crack", nombre: "Crack", lema: "Para quien organiza sin parar", torneos: 60, jugadores: 1500, precioCents: 51000, ahorro: 15 },
];

export const WILD_CARD = { nombre: "Wild Card", lema: "Invitación especial fuera del cuadro", correo: "info@gorondia.com" };

// Nombre de cualquier plan, incluido el Wild Card (plan de club a medida).
export function nombrePlan(slug: string | null | undefined) {
  return slug === "wild_card" ? WILD_CARD.nombre : planPorSlug(slug)?.nombre ?? WILD_CARD.nombre;
}

export function planPorSlug(slug: string | null | undefined) {
  return PLANES.find((p) => p.slug === slug);
}

export function euros(cents: number) {
  return (cents / 100).toLocaleString("es-ES", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }) + " €";
}

export function precioPorTorneo(p: Plan) {
  return euros(Math.round(p.precioCents / p.torneos));
}
