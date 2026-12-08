// Utilidades del servidor para los avisos por correo. Usan la clave secreta: nunca importar desde el navegador.
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

export function claveAdmin() {
  return process.env.SUPABASE_SECRET_KEY;
}

// Llamada a Supabase con la clave secreta (se salta las reglas de seguridad: usar solo tras comprobar permisos).
export function cabecerasAdmin(): Record<string, string> {
  const clave = claveAdmin()!;
  // Las claves nuevas (sb_secret_…) no son un token JWT: solo van en «apikey». Las antiguas (eyJ…) también como Bearer.
  return clave.startsWith("eyJ") ? { apikey: clave, Authorization: `Bearer ${clave}` } : { apikey: clave };
}

export function sbAdmin(path: string, init?: RequestInit) {
  return fetch(`${SUPABASE_URL}${path}`, {
    ...init,
    headers: { ...cabecerasAdmin(), "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
}

export function urlSitio(request: Request) {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin).replace(/\/$/, "");
}

export function urlBaja(sitio: string, token: string) {
  return `${sitio}/avisos/baja?t=${encodeURIComponent(token)}`;
}

// Apunta que el aviso se va a enviar. Devuelve false si ya estaba apuntado (así no se repite nunca).
export async function reservarAviso(tipo: string, clave: string, jugadorId: string) {
  const r = await sbAdmin("/rest/v1/avisos_enviados", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
    body: JSON.stringify({ tipo, clave, jugador_id: jugadorId }),
  });
  if (!r.ok) return false;
  const filas = (await r.json().catch(() => [])) as unknown[];
  return filas.length > 0;
}

export async function liberarAviso(tipo: string, clave: string, jugadorId: string) {
  await sbAdmin(
    `/rest/v1/avisos_enviados?tipo=eq.${tipo}&clave=eq.${encodeURIComponent(clave)}&jugador_id=eq.${jugadorId}`,
    { method: "DELETE" }
  );
}

// Envía por Resend. Si falla, quien llama libera la reserva para reintentarlo otro día.
export async function enviarCorreo(o: { para: string; asunto: string; html: string; texto: string; urlBaja: string }) {
  const clave = process.env.RESEND_API_KEY;
  if (!clave) return { ok: false, error: "RESEND_API_KEY sin configurar" };
  const re = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "Rondia <no-reply@gorondia.com>",
      to: [o.para],
      subject: o.asunto,
      html: o.html,
      text: o.texto,
      headers: { "List-Unsubscribe": `<${o.urlBaja}>` },
    }),
  });
  if (!re.ok) {
    const e = (await re.json().catch(() => ({}))) as { message?: string };
    return { ok: false, error: e.message ?? String(re.status) };
  }
  return { ok: true as const };
}

// Cuántos avisos se han enviado desde las 00:00 UTC de hoy (para respetar el tope diario).
export async function enviadosHoy() {
  const desde = new Date();
  desde.setUTCHours(0, 0, 0, 0);
  const r = await sbAdmin(`/rest/v1/avisos_enviados?enviado_en=gte.${encodeURIComponent(desde.toISOString())}&select=id`);
  return r.ok ? ((await r.json()) as unknown[]).length : 0;
}
