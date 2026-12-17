import type { Premio } from "@/lib/premios";

// Tipos de datos de la página del torneo (lo que llega de Supabase).
export type Torneo = {
  id: string;
  nombre: string;
  deporte: string;
  creado_por: string;
  fecha_inicio: string | null;
  sets_por_partido: number;
  juegos_por_set: number; // en los deportes a puntos, puntos por set
  cancelado_en: string | null;
  estado: "borrador" | "activo";
  borrador_expira: string | null;
  pagado_en: string | null;
  max_jugadores: number | null;
  organizacion: string | null;
  tipo: "liga" | "eliminatoria" | "grupos" | "doble_liga";
  logo_url: string | null;
  num_grupos: number | null;
  clasifican_por_grupo: number | null;
  modalidad: "individual" | "dobles";
  eliminatoria_sorteo: boolean;
  tercer_puesto: boolean;
  publico: boolean;
  provincia: string | null;
  plazas_max: number | null;
  inscripciones_cerradas_en: string | null;
  premios: Premio[] | null;
};
export type Participante = {
  jugador_id: string;
  jugadores: { nombre: string } | null;
};
// En dobles, cada pareja tiene un titular que aparece en los partidos y en la clasificación.
export type MiembroPareja = {
  jugador_id: string;
  pareja_id: string;
  titular: boolean;
  parejas: { nombre: string } | null;
};
export type CorreoJugador = { jugador_id: string; correo: string; correo_rebotado: boolean; rebote_motivo: string | null };
export type SetPartido = { numero_set: number; juegos_a: number; juegos_b: number };
export type Partido = {
  id: string;
  jugador_a_id: string | null;
  jugador_b_id: string | null;
  fecha_limite: string | null;
  estado: "pendiente" | "jugado";
  ganador_id: string | null;
  ronda: number | null;
  posicion: number | null;
  es_tercer_puesto: boolean;
  grupo: number | null;
  sets_partido: SetPartido[];
};
export type FilaClasificacion = {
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
