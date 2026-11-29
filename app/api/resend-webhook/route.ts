import { createHmac, timingSafeEqual } from "node:crypto";

// Resend avisa aquí cuando un correo rebota (buzón inexistente) o se marca como spam.
// La petición va firmada (Svix): si la firma no cuadra, se descarta.
function firmaValida(id: string, marca: string, cuerpo: string, firmas: string, secreto: string) {
  const clave = Buffer.from(secreto.replace(/^whsec_/, ""), "base64");
  const esperada = createHmac("sha256", clave).update(`${id}.${marca}.${cuerpo}`).digest();
  return firmas.split(" ").some((f) => {
    const [version, valor] = f.split(",");
    if (version !== "v1" || !valor) return false;
    const recibida = Buffer.from(valor, "base64");
    return recibida.length === esperada.length && timingSafeEqual(recibida, esperada);
  });
}

export async function POST(request: Request) {
  const secreto = process.env.RESEND_WEBHOOK_SECRET;
  const urlSb = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const claveSb = process.env.SUPABASE_SECRET_KEY;
  if (!secreto || !urlSb || !claveSb) return new Response("No configurado", { status: 500 });

  const cuerpo = await request.text();
  const id = request.headers.get("svix-id") ?? "";
  const marca = request.headers.get("svix-timestamp") ?? "";
  const firmas = request.headers.get("svix-signature") ?? "";

  // Rechaza avisos con más de 5 minutos de antigüedad (evita reenvíos de un atacante).
  if (!id || !marca || Math.abs(Date.now() / 1000 - Number(marca)) > 300) {
    return new Response("Marca de tiempo no válida", { status: 400 });
  }
  if (!firmaValida(id, marca, cuerpo, firmas, secreto)) {
    return new Response("Firma no válida", { status: 401 });
  }

  const evento = JSON.parse(cuerpo) as {
    type: string;
    data?: { to?: string[]; bounce?: { type?: string; message?: string } };
  };

  // Solo rebotes duros (el buzón no existe). Los temporales (buzón lleno…) no se marcan.
  const rebotaDuro =
    evento.type === "email.bounced" && (evento.data?.bounce?.type ?? "Permanent").toLowerCase() === "permanent";
  const spam = evento.type === "email.complained";
  if (!rebotaDuro && !spam) return Response.json({ ignorado: true });

  const motivo = spam ? "Marcó el correo como spam" : (evento.data?.bounce?.message ?? "El buzón no existe").slice(0, 300);
  for (const para of evento.data?.to ?? []) {
    const r = await fetch(`${urlSb}/rest/v1/jugadores?correo=eq.${encodeURIComponent(para.toLowerCase())}`, {
      method: "PATCH",
      headers: {
        apikey: claveSb,
        Authorization: `Bearer ${claveSb}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ correo_rebotado: true, rebote_motivo: motivo }),
    });
    if (!r.ok) return new Response("Error al guardar", { status: 500 });
  }
  return Response.json({ ok: true });
}
