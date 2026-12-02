// Elección de cookies del visitante. Se guarda en una cookie propia (necesaria para recordar la elección).
export type Consentimiento = { analitica: boolean; version: number; fecha: string };

export const NOMBRE_COOKIE = "rondia_consent";
export const EVENTO_CONSENTIMIENTO = "rondia-consentimiento";
const SEIS_MESES = 60 * 60 * 24 * 180;

export function leerConsentimiento(): Consentimiento | null {
  try {
    const trozo = document.cookie.split("; ").find((c) => c.startsWith(`${NOMBRE_COOKIE}=`));
    if (!trozo) return null;
    const c = JSON.parse(decodeURIComponent(trozo.slice(NOMBRE_COOKIE.length + 1))) as Consentimiento;
    return typeof c.analitica === "boolean" ? c : null;
  } catch {
    return null;
  }
}

export function guardarConsentimiento(analitica: boolean) {
  const c: Consentimiento = { analitica, version: 1, fecha: new Date().toISOString() };
  const seguro = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${NOMBRE_COOKIE}=${encodeURIComponent(JSON.stringify(c))}; Max-Age=${SEIS_MESES}; Path=/; SameSite=Lax${seguro}`;
  if (!analitica) borrarCookiesAnaliticas();
  window.dispatchEvent(new CustomEvent(EVENTO_CONSENTIMIENTO, { detail: c }));
}

// Si retiras el permiso, se borran las cookies de analítica que ya hubiera.
export function borrarCookiesAnaliticas() {
  const host = window.location.hostname;
  const dominios = [host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
  for (const nombre of document.cookie.split("; ").map((c) => c.split("=")[0])) {
    if (nombre === "_ga" || nombre.startsWith("_ga_") || nombre === "_gid" || nombre.startsWith("_gat")) {
      for (const d of dominios) document.cookie = `${nombre}=; Max-Age=0; Path=/; Domain=${d}`;
      document.cookie = `${nombre}=; Max-Age=0; Path=/`;
    }
  }
}
