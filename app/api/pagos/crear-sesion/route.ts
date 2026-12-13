import { claveAdmin, sbAdmin, urlSitio } from "@/lib/avisos-servidor";
import { stripeConfigurado, stripePost } from "@/lib/stripe";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json = (d: object, status = 200) => Response.json(d, { status });

// Crea la sesión de pago. El precio lo calcula SIEMPRE el servidor a partir de los jugadores apuntados.
export async function POST(request: Request) {
  const origen = request.headers.get("origin");
  if (origen) {
    try {
      if (new URL(origen).host !== new URL(request.url).host) return json({ error: "Origen no permitido." }, 403);
    } catch {
      return json({ error: "Origen no permitido." }, 403);
    }
  }
  if (!stripeConfigurado() || !claveAdmin()) return json({ error: "El pago todavía no está disponible." }, 503);

  const token = request.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!token) return json({ error: "Tienes que entrar primero." }, 401);
  let body: { torneoId?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Petición no válida." }, 400);
  }
  const torneoId = body.torneoId;
  if (!torneoId || !UUID.test(torneoId)) return json({ error: "Torneo no válido." }, 400);

  const ru = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: ANON_KEY, Authorization: `Bearer ${token}` } });
  if (!ru.ok) return json({ error: "Sesión caducada. Vuelve a entrar." }, 401);
  const usuario = (await ru.json()) as { id: string; email?: string };

  const rt = await sbAdmin(`/rest/v1/torneos?id=eq.${torneoId}&select=*`);
  const torneo = ((await rt.json().catch(() => [])) as { nombre: string; creado_por: string; estado: string; publico?: boolean; inscripciones_cerradas_en?: string | null }[])[0];
  if (!torneo || torneo.creado_por !== usuario.id) return json({ error: "Solo quien creó el torneo puede pagarlo." }, 403);
  if (torneo.estado !== "borrador") return json({ error: "Este torneo ya está activo." }, 409);

  if (torneo.publico && !torneo.inscripciones_cerradas_en) return json({ error: "Cierra las inscripciones antes de pagar." }, 409);

  const rp = await sbAdmin(`/rest/v1/participantes?torneo_id=eq.${torneoId}&select=jugador_id`);
  const n = rp.ok ? ((await rp.json()) as unknown[]).length : 0;
  if (n < 2) return json({ error: "Añade al menos 2 jugadores antes de pagar." }, 400);
  if (n > 100) return json({ error: "Demasiados jugadores. Para más de 100 contacta con nosotros." }, 400);

  const calc = await sbAdmin("/rest/v1/rpc/precio_torneo_cents", { method: "POST", body: JSON.stringify({ n }) });
  const precio = Number(await calc.json());
  if (!Number.isInteger(precio) || precio < 500) return json({ error: "No se pudo calcular el precio." }, 500);

  const sitio = urlSitio(request);
  const { ok, json: s } = await stripePost("/checkout/sessions", {
    mode: "payment",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": String(precio),
    "line_items[0][price_data][product_data][name]": `Torneo «${torneo.nombre}» (${n} jugadores)`,
    client_reference_id: torneoId,
    "metadata[torneo_id]": torneoId,
    "metadata[jugadores]": String(n),
    ...(usuario.email ? { customer_email: usuario.email } : {}),
    success_url: `${sitio}/torneos/${torneoId}?pago=ok`,
    cancel_url: `${sitio}/torneos/${torneoId}?pago=cancelado`,
  });
  if (!ok || typeof s.url !== "string") return json({ error: "No se pudo iniciar el pago." }, 502);
  return json({ url: s.url });
}
