import { claveAdmin, sbAdmin, urlSitio } from "@/lib/avisos-servidor";
import { planPorSlug } from "@/lib/planes";
import { stripeConfigurado, stripePost } from "@/lib/stripe";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const json = (d: object, status = 200) => Response.json(d, { status });

// Crea la sesión de pago de un plan anual. El plan y el precio los fija el servidor.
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
  let body: { plan?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Petición no válida." }, 400);
  }
  const plan = planPorSlug(body.plan);
  if (!plan) return json({ error: "Plan no válido." }, 400);

  const ru = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: ANON_KEY, Authorization: `Bearer ${token}` } });
  if (!ru.ok) return json({ error: "Sesión caducada. Vuelve a entrar." }, 401);
  const usuario = (await ru.json()) as { id: string; email?: string };

  // Mientras dure el lanzamiento gratuito los planes no se pueden comprar.
  const ra = await sbAdmin("/rest/v1/ajustes_app?select=lanzamiento_gratis");
  const gratis = ra.ok ? ((await ra.json()) as { lanzamiento_gratis: boolean }[])[0]?.lanzamiento_gratis : true;
  if (gratis !== false) return json({ error: "Los planes se podrán contratar cuando termine el lanzamiento gratuito." }, 409);

  const rg = await sbAdmin(`/rest/v1/administradores?user_id=eq.${usuario.id}&select=user_id`);
  if (rg.ok && ((await rg.json()) as unknown[]).length > 0) return json({ error: "Tu cuenta de gestor no necesita plan." }, 409);

  // No se vende un plan igual o inferior a uno vigente (ni se pisa un plan a medida).
  const ro = await sbAdmin(`/rest/v1/organizadores?user_id=eq.${usuario.id}&select=plan,plan_hasta,torneos_ano`);
  const org = ro.ok ? ((await ro.json()) as { plan: string | null; plan_hasta: string | null; torneos_ano: number }[])[0] : undefined;
  if (org) {
    const vigente = org.plan === null || !org.plan_hasta || org.plan_hasta >= new Date().toISOString().slice(0, 10);
    if (vigente && org.torneos_ano >= plan.torneos) {
      return json({ error: "Ya tienes un plan igual o superior en vigor. Si quieres cambiarlo, escríbenos a info@gorondia.com." }, 409);
    }
  }

  const sitio = urlSitio(request);
  const { ok, json: s } = await stripePost("/checkout/sessions", {
    mode: "payment",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": String(plan.precioCents),
    "line_items[0][price_data][product_data][name]": `Plan ${plan.nombre} de Rondia (${plan.torneos} torneos, 1 año)`,
    client_reference_id: usuario.id,
    "metadata[plan]": plan.slug,
    "metadata[usuario_id]": usuario.id,
    ...(usuario.email ? { customer_email: usuario.email } : {}),
    success_url: `${sitio}/ajustes/planes?plan=ok`,
    cancel_url: `${sitio}/ajustes/planes?plan=cancelado`,
  });
  if (!ok || typeof s.url !== "string") return json({ error: "No se pudo iniciar el pago." }, 502);
  return json({ url: s.url });
}
