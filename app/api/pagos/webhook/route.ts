import { after } from "next/server";
import { sbAdmin, urlSitio } from "@/lib/avisos-servidor";
import { firmaValida, stripePost } from "@/lib/stripe";
import { enviarInvitacionesTorneo } from "@/lib/invitaciones-servidor";

export const maxDuration = 60;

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
    data: {
      object: {
        id: string;
        payment_status?: string;
        amount_total?: number;
        payment_intent?: string | null;
        metadata?: { torneo_id?: string; jugadores?: string; ampliar_a?: string };
      };
    };
  };
  if (evento.type !== "checkout.session.completed" && evento.type !== "checkout.session.async_payment_succeeded") {
    return Response.json({ recibido: true });
  }
  const s = evento.data.object;
  const torneoId = s.metadata?.torneo_id;
  if (s.payment_status !== "paid" || !torneoId) return Response.json({ recibido: true });
  // Defensa extra: el id va dentro de una URL de la base de datos, así que debe ser un UUID.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(torneoId)) return Response.json({ recibido: true });

  // Ampliación de un torneo ya pagado: sube el límite y suma el importe.
  if (s.metadata?.ampliar_a) {
    const nuevo = Number(s.metadata.ampliar_a);
    if (!Number.isInteger(nuevo)) return Response.json({ error: "Pago sin datos" }, { status: 400 });
    const rq = await sbAdmin(`/rest/v1/torneos?id=eq.${torneoId}&select=max_jugadores,precio_cents,stripe_session_id`);
    const t = rq.ok ? ((await rq.json()) as { max_jugadores: number | null; precio_cents: number | null; stripe_session_id: string | null }[])[0] : undefined;
    if (!t) return Response.json({ recibido: true });
    if (t.stripe_session_id === s.id) return Response.json({ recibido: true }); // aviso repetido
    if (t.max_jugadores !== null && t.max_jugadores < nuevo) {
      // La condición max_jugadores=eq.<actual> evita pisar otro cambio simultáneo; si falla, Stripe reintenta.
      const ra = await sbAdmin(`/rest/v1/torneos?id=eq.${torneoId}&max_jugadores=eq.${t.max_jugadores}`, {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ max_jugadores: nuevo, precio_cents: (t.precio_cents ?? 0) + (s.amount_total ?? 0), stripe_session_id: s.id }),
      });
      if (!ra.ok || ((await ra.json()) as unknown[]).length === 0) return Response.json({ error: "Reintentar" }, { status: 409 });
    } else if (s.payment_intent) {
      // Ya estaba ampliado a ese nivel con otro pago: este es un duplicado.
      await stripePost("/refunds", { payment_intent: s.payment_intent, reason: "duplicate" });
    }
    return Response.json({ recibido: true });
  }

  // El tope sale de los jugadores que había al crear el pago (dato fijado por el servidor y firmado por Stripe),
  // no de los que haya ahora: así no se puede pagar poco y añadir muchos después.
  const pagados = Number(s.metadata?.jugadores);
  if (!Number.isInteger(pagados) || pagados < 2) return Response.json({ error: "Pago sin datos" }, { status: 400 });
  const rt = await sbAdmin("/rest/v1/rpc/tope_jugadores_pagados", { method: "POST", body: JSON.stringify({ n: pagados }) });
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
  if (!ra.ok) return Response.json({ error: "No se pudo activar" }, { status: 500 }); // Stripe reintenta
  const filas = (await ra.json()) as unknown[];

  if (filas.length > 0) {
    // Las invitaciones salen después de responder a Stripe, con pausa entre correos (Resend limita las peticiones por segundo).
    const sitio = urlSitio(request);
    after(async () => {
      await enviarInvitacionesTorneo(torneoId, sitio);
    });
    return Response.json({ recibido: true });
  }

  // El torneo ya estaba activo. Si este pago es de OTRA sesión (doble clic en pagar), se devuelve el dinero.
  const rq = await sbAdmin(`/rest/v1/torneos?id=eq.${torneoId}&select=stripe_session_id`);
  const actual = rq.ok ? ((await rq.json()) as { stripe_session_id: string | null }[])[0] : undefined;
  if (actual && actual.stripe_session_id && actual.stripe_session_id !== s.id && s.payment_intent) {
    await stripePost("/refunds", { payment_intent: s.payment_intent, reason: "duplicate" });
  }
  return Response.json({ recibido: true });
}
