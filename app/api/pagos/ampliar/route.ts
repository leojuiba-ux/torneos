import { claveAdmin, sbAdmin, urlSitio } from "@/lib/avisos-servidor";
import { stripeConfigurado, stripePost } from "@/lib/stripe";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json = (d: object, status = 200) => Response.json(d, { status });

// Amplía el límite de jugadores de un torneo ya pagado, cobrando solo la diferencia de precio.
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
  let body: { torneoId?: string; tope?: number };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Petición no válida." }, 400);
  }
  const { torneoId, tope } = body;
  if (!torneoId || !UUID.test(torneoId) || !Number.isInteger(tope)) return json({ error: "Petición no válida." }, 400);

  const ru = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: ANON_KEY, Authorization: `Bearer ${token}` } });
  if (!ru.ok) return json({ error: "Sesión caducada. Vuelve a entrar." }, 401);
  const usuario = (await ru.json()) as { id: string; email?: string };

  const rt = await sbAdmin(`/rest/v1/torneos?id=eq.${torneoId}&select=nombre,creado_por,estado,pagado_en,max_jugadores,cancelado_en`);
  const torneo = ((await rt.json().catch(() => [])) as {
    nombre: string; creado_por: string; estado: string; pagado_en: string | null; max_jugadores: number | null; cancelado_en: string | null;
  }[])[0];
  if (!torneo || torneo.creado_por !== usuario.id) return json({ error: "Solo quien creó el torneo puede ampliarlo." }, 403);
  if (torneo.estado !== "activo" || !torneo.pagado_en || torneo.max_jugadores === null) {
    return json({ error: "Este torneo no se puede ampliar." }, 409);
  }
  if (torneo.cancelado_en) return json({ error: "Este torneo está cancelado." }, 409);

  const rp = await sbAdmin(`/rest/v1/rpc/torneo_sin_partidos`, { method: "POST", body: JSON.stringify({ p_torneo: torneoId }) });
  if (rp.ok && (await rp.json()) === false) return json({ error: "El calendario ya está generado: ya no se pueden añadir jugadores." }, 409);

  const nuevo = tope as number;
  const calc = async (n: number) => Number(await (await sbAdmin("/rest/v1/rpc/precio_torneo_cents", { method: "POST", body: JSON.stringify({ n }) })).json());
  const tramo = Number(await (await sbAdmin("/rest/v1/rpc/tope_jugadores_pagados", { method: "POST", body: JSON.stringify({ n: nuevo }) })).json());
  if (tramo !== nuevo || nuevo <= torneo.max_jugadores || nuevo > 100) return json({ error: "Límite no válido." }, 400);
  const diferencia = (await calc(nuevo)) - (await calc(torneo.max_jugadores));
  if (!Number.isInteger(diferencia) || diferencia < 500) return json({ error: "No se pudo calcular el precio." }, 500);

  const sitio = urlSitio(request);
  const { ok, json: s } = await stripePost("/checkout/sessions", {
    mode: "payment",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": String(diferencia),
    "line_items[0][price_data][product_data][name]": `Ampliar «${torneo.nombre}» hasta ${nuevo} jugadores`,
    client_reference_id: torneoId,
    "metadata[torneo_id]": torneoId,
    "metadata[ampliar_a]": String(nuevo),
    ...(usuario.email ? { customer_email: usuario.email } : {}),
    success_url: `${sitio}/torneos/${torneoId}?pago=ampliado`,
    cancel_url: `${sitio}/torneos/${torneoId}`,
  });
  if (!ok || typeof s.url !== "string") return json({ error: "No se pudo iniciar el pago." }, 502);
  return json({ url: s.url });
}
