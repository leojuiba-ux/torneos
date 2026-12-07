import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { claveAdmin, sbAdmin } from "@/lib/avisos-servidor";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json = (d: object, status = 200) => Response.json(d, { status });

function hash(torneoId: string, codigo: string) {
  return createHash("sha256").update(`${torneoId}:${codigo}:${claveAdmin()}`).digest("hex");
}

// Cancelar un torneo exige un código de 6 cifras enviado al correo de quien lo organiza.
export async function POST(request: Request) {
  const origen = request.headers.get("origin");
  if (origen) {
    try {
      if (new URL(origen).host !== new URL(request.url).host) return json({ error: "Origen no permitido." }, 403);
    } catch {
      return json({ error: "Origen no permitido." }, 403);
    }
  }
  if (!claveAdmin()) return json({ error: "Servicio no disponible." }, 503);
  const token = request.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!token) return json({ error: "Tienes que entrar primero." }, 401);

  let body: { torneoId?: string; accion?: string; codigo?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Petición no válida." }, 400);
  }
  const { torneoId, accion, codigo } = body;
  if (!torneoId || !UUID.test(torneoId)) return json({ error: "Torneo no válido." }, 400);

  const ru = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: ANON_KEY, Authorization: `Bearer ${token}` } });
  if (!ru.ok) return json({ error: "Sesión caducada. Vuelve a entrar." }, 401);
  const usuario = (await ru.json()) as { id: string; email?: string };
  if (!usuario.email) return json({ error: "Tu cuenta no tiene correo." }, 400);

  const rt = await sbAdmin(`/rest/v1/torneos?id=eq.${torneoId}&select=nombre,creado_por,cancelado_en`);
  const torneo = ((await rt.json().catch(() => [])) as { nombre: string; creado_por: string; cancelado_en: string | null }[])[0];
  if (!torneo || torneo.creado_por !== usuario.id) return json({ error: "Solo el organizador puede cancelar el torneo." }, 403);
  if (torneo.cancelado_en) return json({ error: "Este torneo ya está cancelado." }, 409);

  const rc = await sbAdmin(`/rest/v1/cancelaciones_codigo?torneo_id=eq.${torneoId}&select=codigo_hash,expira,intentos,creado_en`);
  const previo = ((await rc.json().catch(() => [])) as { codigo_hash: string; expira: string; intentos: number; creado_en: string }[])[0];

  if (accion === "pedir") {
    if (previo && Date.now() - new Date(previo.creado_en).getTime() < 60_000) {
      return json({ error: "Espera un minuto antes de pedir otro código." }, 429);
    }
    const nuevo = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const rw = await sbAdmin("/rest/v1/cancelaciones_codigo?on_conflict=torneo_id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({
        torneo_id: torneoId,
        codigo_hash: hash(torneoId, nuevo),
        expira: new Date(Date.now() + 15 * 60_000).toISOString(),
        intentos: 0,
        creado_en: new Date().toISOString(),
      }),
    });
    if (!rw.ok) return json({ error: "No se pudo generar el código." }, 500);
    const clave = process.env.RESEND_API_KEY;
    if (!clave) return json({ error: "El envío de correos no está configurado." }, 503);
    const re = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? "Rondia <no-reply@gorondia.com>",
        to: [usuario.email],
        subject: `Código para cancelar «${torneo.nombre}»: ${nuevo}`,
        text: `Tu código para cancelar el torneo «${torneo.nombre}» es ${nuevo}.\nCaduca en 15 minutos. Si no lo has pedido tú, ignora este correo: no se cancelará nada.`,
        html: `<p>Tu código para cancelar el torneo <strong>${torneo.nombre.replace(/[<>&"]/g, "")}</strong> es:</p><p style="font-size:28px;font-weight:bold;letter-spacing:4px">${nuevo}</p><p>Caduca en 15 minutos. Si no lo has pedido tú, ignora este correo: no se cancelará nada.</p>`,
      }),
    });
    if (!re.ok) return json({ error: "No se pudo enviar el correo." }, 502);
    return json({ enviado: true });
  }

  if (accion === "confirmar") {
    if (typeof codigo !== "string" || !/^\d{6}$/.test(codigo)) return json({ error: "El código tiene 6 cifras." }, 400);
    if (!previo || new Date(previo.expira).getTime() < Date.now()) return json({ error: "El código ha caducado. Pide uno nuevo." }, 410);
    if (previo.intentos >= 5) return json({ error: "Demasiados intentos. Pide un código nuevo." }, 429);
    const a = Buffer.from(hash(torneoId, codigo));
    const b = Buffer.from(previo.codigo_hash);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      await sbAdmin(`/rest/v1/cancelaciones_codigo?torneo_id=eq.${torneoId}`, { method: "PATCH", body: JSON.stringify({ intentos: previo.intentos + 1 }) });
      return json({ error: "Código incorrecto." }, 400);
    }
    const rp = await sbAdmin(`/rest/v1/torneos?id=eq.${torneoId}`, { method: "PATCH", body: JSON.stringify({ cancelado_en: new Date().toISOString() }) });
    if (!rp.ok) return json({ error: "No se pudo cancelar." }, 500);
    await sbAdmin(`/rest/v1/cancelaciones_codigo?torneo_id=eq.${torneoId}`, { method: "DELETE" });
    return json({ cancelado: true });
  }
  return json({ error: "Petición no válida." }, 400);
}
