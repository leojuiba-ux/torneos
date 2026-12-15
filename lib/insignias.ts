// Catálogo de insignias. La base de datos (calcular_insignias) decide quién las tiene; aquí solo están los textos.
export type Insignia = { slug: string; nombre: string; icono: string; texto: string; grupo: "plan" | "juego" | "organizar" | "cuenta" };

export const INSIGNIAS: Insignia[] = [
  // Planes (se conservan aunque el plan caduque)
  { slug: "suplente", nombre: "Suplente", icono: "🪑", texto: "Has contratado el plan Suplente.", grupo: "plan" },
  { slug: "titular", nombre: "Titular", icono: "🎽", texto: "Has contratado el plan Titular.", grupo: "plan" },
  { slug: "crack", nombre: "Crack", icono: "⭐", texto: "Has contratado el plan Crack.", grupo: "plan" },
  { slug: "wild_card", nombre: "Wild Card", icono: "🃏", texto: "Tienes un plan Wild Card a medida.", grupo: "plan" },
  // Jugar
  { slug: "debut", nombre: "Debut", icono: "🎾", texto: "Juega tu primer partido.", grupo: "juego" },
  { slug: "rompehielos", nombre: "Rompehielos", icono: "🧊", texto: "Gana tu primer partido.", grupo: "juego" },
  { slug: "cinco_victorias", nombre: "Cogiendo ritmo", icono: "🔥", texto: "Gana 5 partidos.", grupo: "juego" },
  { slug: "veinte_victorias", nombre: "Máquina de ganar", icono: "🤖", texto: "Gana 20 partidos.", grupo: "juego" },
  { slug: "diez_partidos", nombre: "Rata de pista", icono: "🐀", texto: "Juega 10 partidos.", grupo: "juego" },
  { slug: "cincuenta_partidos", nombre: "Vive en la pista", icono: "🏟️", texto: "Juega 50 partidos.", grupo: "juego" },
  { slug: "remontada", nombre: "Remontada épica", icono: "🎢", texto: "Gana un partido después de perder el primer set.", grupo: "juego" },
  { slug: "rosco", nombre: "El rosco", icono: "🍩", texto: "Gana un set por 6-0 (o más) sin que tu rival sume ni un juego.", grupo: "juego" },
  { slug: "sin_despeinarse", nombre: "Sin despeinarse", icono: "💇", texto: "Gana un partido sin perder ningún set.", grupo: "juego" },
  { slug: "campeon", nombre: "Campeón", icono: "🏆", texto: "Gana un torneo.", grupo: "juego" },
  { slug: "vitrina_llena", nombre: "Vitrina llena", icono: "🥇", texto: "Gana 3 torneos.", grupo: "juego" },
  { slug: "de_los_de_siempre", nombre: "De los de siempre", icono: "🤝", texto: "Participa en 5 torneos.", grupo: "juego" },
  { slug: "todoterreno", nombre: "Todoterreno", icono: "🧭", texto: "Juega torneos de 3 deportes distintos.", grupo: "juego" },
  { slug: "viejos_rivales", nombre: "Viejos rivales", icono: "⚔️", texto: "Juega 3 partidos contra la misma persona.", grupo: "juego" },
  // Organizar
  { slug: "silbato", nombre: "Silbato en mano", icono: "📣", texto: "Organiza tu primer torneo.", grupo: "organizar" },
  { slug: "aforo_completo", nombre: "Aforo completo", icono: "🎟️", texto: "Organiza un torneo con 16 jugadores o más.", grupo: "organizar" },
  // Cuenta
  { slug: "pionero", nombre: "Pionero", icono: "🚀", texto: "Estabas en Rondia desde el lanzamiento (antes de marzo de 2027).", grupo: "cuenta" },
  { slug: "cara_conocida", nombre: "Cara conocida", icono: "📸", texto: "Ponte una foto de perfil.", grupo: "cuenta" },
];

export function insigniaPorSlug(slug: string) {
  return INSIGNIAS.find((i) => i.slug === slug);
}

export type InsigniaGanada = { slug: string; obtenida_en: string; visible: boolean };

export const GRUPOS_INSIGNIAS: { id: Insignia["grupo"]; titulo: string }[] = [
  { id: "plan", titulo: "Planes" },
  { id: "juego", titulo: "Jugar" },
  { id: "organizar", titulo: "Organizar" },
  { id: "cuenta", titulo: "Cuenta" },
];
