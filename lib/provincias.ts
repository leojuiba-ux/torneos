import type { Premio } from "./premios";
// Provincias de España (código INE). Las coordenadas para las distancias están en la base de datos.
export const PROVINCIAS: [codigo: string, nombre: string][] = [
  ["15", "A Coruña"], ["01", "Álava"], ["02", "Albacete"], ["03", "Alicante"], ["04", "Almería"], ["33", "Asturias"], ["05", "Ávila"],
  ["06", "Badajoz"], ["08", "Barcelona"], ["48", "Bizkaia"], ["09", "Burgos"], ["10", "Cáceres"], ["11", "Cádiz"], ["39", "Cantabria"],
  ["12", "Castellón"], ["51", "Ceuta"], ["13", "Ciudad Real"], ["14", "Córdoba"], ["16", "Cuenca"], ["20", "Gipuzkoa"], ["17", "Girona"],
  ["18", "Granada"], ["19", "Guadalajara"], ["21", "Huelva"], ["22", "Huesca"], ["07", "Illes Balears"], ["23", "Jaén"], ["26", "La Rioja"],
  ["35", "Las Palmas"], ["24", "León"], ["25", "Lleida"], ["27", "Lugo"], ["28", "Madrid"], ["29", "Málaga"], ["52", "Melilla"],
  ["30", "Murcia"], ["31", "Navarra"], ["32", "Ourense"], ["34", "Palencia"], ["36", "Pontevedra"], ["37", "Salamanca"],
  ["38", "Santa Cruz de Tenerife"], ["40", "Segovia"], ["41", "Sevilla"], ["42", "Soria"], ["43", "Tarragona"], ["44", "Teruel"],
  ["45", "Toledo"], ["46", "Valencia"], ["47", "Valladolid"], ["49", "Zamora"], ["50", "Zaragoza"],
];

export function nombreProvincia(codigo: string | null | undefined) {
  return PROVINCIAS.find(([c]) => c === codigo)?.[1] ?? "";
}

export type TorneoPublico = {
  id: string; nombre: string; deporte: string; premios: Premio[] | null; organizacion: string | null; organizador: string | null; tipo: "liga" | "eliminatoria" | "grupos" | "doble_liga";
  modalidad: "individual" | "dobles"; logo_url: string | null; provincia: string; municipio: string | null; lugar: string | null;
  fecha_inicio: string | null; sets_por_partido: number; juegos_por_set: number; plazas_max: number | null; inscritos: number;
  km: number | null; abierto: boolean; mi_estado: "dentro" | "pendiente" | "aceptada" | "rechazada" | null; soy_organizador: boolean;
};

export const NOMBRE_TIPO = { liga: "Liga", eliminatoria: "Eliminatoria", grupos: "Grupos + eliminatoria", doble_liga: "Doble liga" } as const;
