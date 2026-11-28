import { resolveMx, resolve4 } from "node:dns/promises";

// Errores de escritura típicos en dominios muy comunes.
const DOMINIOS_CORREGIDOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmail.es": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "gnail.com": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "outlok.com": "outlook.com",
  "outlook.con": "outlook.com",
  "yaho.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "yahoo.co": "yahoo.com",
  "iclod.com": "icloud.com",
  "icloud.con": "icloud.com",
};

const FORMATO = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;

export type ResultadoCorreo = { ok: true; correo: string } | { ok: false; error: string };

export async function validarCorreo(entrada: string): Promise<ResultadoCorreo> {
  const correo = entrada.trim().toLowerCase();

  if (!FORMATO.test(correo) || correo.length > 254 || correo.includes("..")) {
    return { ok: false, error: "El correo no tiene un formato válido." };
  }

  const dominio = correo.split("@")[1];
  const sugerido = DOMINIOS_CORREGIDOS[dominio];
  if (sugerido) {
    return {
      ok: false,
      error: `¿Quisiste decir ${correo.split("@")[0]}@${sugerido}? Revisa el correo.`,
    };
  }

  // El dominio debe poder recibir correo (registro MX, o en su defecto una dirección).
  try {
    const mx = await resolveMx(dominio);
    if (mx.length > 0) return { ok: true, correo };
  } catch (e) {
    const codigo = (e as { code?: string }).code;
    if (codigo !== "ENODATA" && codigo !== "ENOTFOUND") {
      // Fallo de red del servidor: no bloqueamos al organizador por eso.
      return { ok: true, correo };
    }
  }
  try {
    const a = await resolve4(dominio);
    if (a.length > 0) return { ok: true, correo };
  } catch {
    // sigue abajo
  }
  return { ok: false, error: `El dominio «${dominio}» no existe o no puede recibir correos. Revisa el correo.` };
}
