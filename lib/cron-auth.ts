import { createHash, timingSafeEqual } from "node:crypto";

// Comprueba «Authorization: Bearer CRON_SECRET» sin filtrar información por el tiempo de respuesta.
export function cronAutorizado(request: Request) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto) return false;
  const h = (t: string) => createHash("sha256").update(t).digest();
  return timingSafeEqual(h(request.headers.get("authorization") ?? ""), h(`Bearer ${secreto}`));
}
