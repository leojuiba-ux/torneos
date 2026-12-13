// Forma de lo que devuelven las funciones ver_perfil / ver_mi_perfil de la base de datos.
export type Resumen = {
  partidos: number;
  ganados: number;
  perdidos: number;
  porcentaje: number | null;
  sets_ganados: number;
  sets_perdidos: number;
  juegos_ganados: number;
  juegos_perdidos: number;
};

export type PerfilTorneo = {
  nombre: string;
  organizacion: string | null;
  posicion: number;
  ganados: number;
  jugados: number;
  finalizado: boolean;
  campeon: boolean;
};

export type PerfilPartido = {
  torneo: string;
  rival: string;
  gane: boolean;
  marcador: string;
  fecha: string | null;
};

export type CaraACara = { rival: string; ganados: number; perdidos: number };

export type Perfil = {
  disponible: boolean;
  es_yo?: boolean;
  id?: string;
  nombre?: string;
  alias?: string | null;
  foto_url?: string | null;
  miembro_desde?: string;
  politica_aceptada?: boolean;
  resumen?: Resumen;
  torneos?: PerfilTorneo[];
  historial?: PerfilPartido[];
  cara_a_cara?: CaraACara[];
  bloques_ocultos?: string[];
};

export const VERSION_POLITICA = "2026-12";

export type Nivel = "yo" | "companeros" | "publico";
export const NIVELES: { valor: Nivel; texto: string }[] = [
  { valor: "yo", texto: "Solo yo" },
  { valor: "companeros", texto: "Mis compañeros" },
  { valor: "publico", texto: "Cualquiera" },
];
export type Privacidad = {
  perfil: Nivel;
  resumen: Nivel;
  torneos: Nivel;
  historial: Nivel;
  cara_a_cara: Nivel;
  ubicacion: Nivel;
};
