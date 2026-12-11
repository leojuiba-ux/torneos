// Envío de notificaciones al móvil (Web Push). Solo servidor: usa la clave privada VAPID y la clave secreta de Supabase.
import webpush from "web-push";
import { sbAdmin } from "./avisos-servidor";

export type Notificacion = {
  titulo: string;
  cuerpo: string;
  url: string; // ruta dentro de Rondia que se abre al tocarla, p. ej. /torneos/…
  etiqueta?: string; // dos avisos con la misma etiqueta se sustituyen en vez de acumularse
};

let listo: boolean | null = null;
function configurar() {
  if (listo !== null) return listo;
  const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privada = process.env.VAPID_PRIVATE_KEY;
  listo = !!(publica && privada);
  if (listo) webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:info@gorondia.com", publica!, privada!);
  return listo;
}

type Suscripcion = { id: number; endpoint: string; p256dh: string; auth: string };

// Envía la notificación a todos los móviles/navegadores donde los usuarios la activaron.
// Si un móvil ya no existe (app borrada, permiso quitado), se borra su suscripción.
export async function enviarPushAUsuarios(userIds: string[], n: Notificacion) {
  if (!configurar() || userIds.length === 0) return 0;
  const r = await sbAdmin(`/rest/v1/suscripciones_push?user_id=in.(${userIds.join(",")})&select=id,endpoint,p256dh,auth`);
  if (!r.ok) return 0;
  const subs = (await r.json().catch(() => [])) as Suscripcion[];
  const carga = JSON.stringify(n);
  let enviados = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, carga, {
          TTL: 60 * 60 * 24,
          urgency: "normal",
        });
        enviados++;
      } catch (e) {
        const codigo = (e as { statusCode?: number }).statusCode;
        if (codigo === 404 || codigo === 410) await sbAdmin(`/rest/v1/suscripciones_push?id=eq.${s.id}`, { method: "DELETE" });
      }
    })
  );
  return enviados;
}

// Igual, pero a partir de jugadores (los avisos se calculan por jugador; las suscripciones son por cuenta).
export async function enviarPushAJugadores(jugadorIds: string[], n: Notificacion) {
  if (!configurar() || jugadorIds.length === 0) return 0;
  const r = await sbAdmin(`/rest/v1/jugadores?id=in.(${jugadorIds.join(",")})&user_id=not.is.null&select=user_id`);
  if (!r.ok) return 0;
  const usuarios = [...new Set(((await r.json().catch(() => [])) as { user_id: string }[]).map((j) => j.user_id))];
  return enviarPushAUsuarios(usuarios, n);
}
