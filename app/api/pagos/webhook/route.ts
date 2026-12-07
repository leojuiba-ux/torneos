import { sbAdmin, urlSitio } from "@/lib/avisos-servidor";
import { firmaValida } from "@/lib/stripe";
import { enviarInvitacionesTorneo } from "@/lib/invitaciones-servidor";

// Stripe avisa aquí cuando un pago se completa. Es lo ÚNICO que activa un torneo de pago.
export async function POST(request: Request) {
  const secreto = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secreto) return Response.json({ error: "Sin configurar" }, { status: 503 });
  const cuerpo = await request.text();
  if (!firmaValida(cuerpo, request.headers.get("stripe-signature"), secreto)) {
    return Response.json({ error: "Firma no válida" }, { status: 400 });
  }
  const evento = JSON.parse(cuerpo) as {
    type: string;
    data: { object: { id: string; payment_status?: string; amount_total?: number; metadata?: { torneo_id?: string } } };
  };
  if (evento.type !== "checkout.session.completed" && evento.type !== "checkout.session.async_payment_succeeded") {
    return Response.json({ recibido: true });
  }
  const s = evento.data.object;
  const torneoId = s.metadata?.torneo_id;
  if (s.payment_status !== "paid" || !torneoId) return Response.json({ recibido: true });

  // Cuenta los jugadores de ahora mismo para fijar el tope que cubre el pago.
  const rp = await sbAdmin(`/rest/v1/participantes?torneo_id=eq.${torneoId}&select=jugador_id`);
  const n = rp.ok ? ((await rp.json()) as unknown[]).length : 0;
  const rt = await sbAdmin("/rest/v1/rpc/tope_jugadores_pagados", { method: "POST", body: JSON.stringify({ n }) });
  const tope = Number(await rt.json());

  // Solo pasa de borrador a activo una vez (si Stripe repite el aviso, no hace nada).
  const ra = await sbAdmin(`/rest/v1/torneos?id=eq.${torneoId}&estado=eq.borrador`, {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      estado: "activo",
      borrador_expira: null,
      pagado_en: new Date().toISOString(),
      precio_cents: s.amount_total ?? null,
      max_jugadores: Number.isInteger(tope) ? tope : null,
      stripe_session_id: s.id,
    }),
  });
  const filas = ra.ok ? ((await ra.json()) as unknown[]) : [];
  if (!ra.ok) return Response.json({ error: "No se pudo activar" }, { status: 500 }); // Stripe reintenta
  if (filas.length > 0) await enviarInvitacionesTorneo(torneoId, urlSitio(request));
  return Response.json({ recibido: true });
}
