import { claveAdmin, sbAdmin } from "@/lib/avisos-servidor";

// Guarda (POST) o borra (DELETE) la suscripción a notificaciones de este móvil para el usuario que ha entrado.
// Se hace en el servidor porque un mismo móvil puede pasar de una cuenta a otra: la suscripción se reasigna.

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

async function usuario(request: Request) {
  const origen = request.headers.get("origin");
  if (origen) {
    try {
      if (new URL(origen).host !== new URL(request.url).host) return null;
    } catch {
      return null;
    }
  }
  const token = request.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!token || token.length > 4096) return null;
  const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: ANON_KEY, Authorization: `Bearer ${token}` } });
  return r.ok ? ((await r.json()) as { id: string }) : null;
}

// Solo se aceptan direcciones de los servicios de notificaciones de verdad (Google, Apple, Mozilla, Microsoft).
function endpointValido(e: unknown): e is string {
  if (typeof e !== "string" || e.length > 1000) return false;
  try {
    const u = new URL(e);
    return (
      u.protocol === "https:" &&
      /(^|\.)(googleapis\.com|push\.apple\.com|mozilla\.com|mozaws\.net|notify\.windows\.com)$/.test(u.hostname)
    );
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const u = await usuario(request);
  if (!u) return Response.json({ error: "Tienes que entrar primero." }, { status: 401 });
  if (!claveAdmin()) return Response.json({ error: "Notificaciones no disponibles." }, { status: 503 });
  const b = (await request.json().catch(() => ({}))) as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  const p256dh = b.keys?.p256dh;
  const auth = b.keys?.auth;
  if (!endpointValido(b.endpoint) || typeof p256dh !== "string" || typeof auth !== "string" || p256dh.length > 200 || auth.length > 100) {
    return Response.json({ error: "Suscripción no válida." }, { status: 400 });
  }
  const r = await sbAdmin("/rest/v1/suscripciones_push?on_conflict=endpoint", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ user_id: u.id, endpoint: b.endpoint, p256dh, auth }),
  });
  if (!r.ok) return Response.json({ error: "No se pudo guardar." }, { status: 500 });
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const u = await usuario(request);
  if (!u) return Response.json({ error: "Tienes que entrar primero." }, { status: 401 });
  const b = (await request.json().catch(() => ({}))) as { endpoint?: unknown };
  if (!endpointValido(b.endpoint)) return Response.json({ error: "Suscripción no válida." }, { status: 400 });
  await sbAdmin(`/rest/v1/suscripciones_push?user_id=eq.${u.id}&endpoint=eq.${encodeURIComponent(b.endpoint)}`, { method: "DELETE" });
  return Response.json({ ok: true });
}
