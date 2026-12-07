// Stripe sin librerías: peticiones REST y verificación manual de la firma del webhook.
// Las claves viven solo en variables de entorno (STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET):
// para cambiar la cuenta que cobra basta con cambiarlas en Vercel, sin tocar el código.
import { createHmac, timingSafeEqual } from "node:crypto";

export function stripeConfigurado() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export async function stripePost(path: string, datos: Record<string, string>) {
  const r = await fetch(`https://api.stripe.com/v1${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(datos).toString(),
  });
  const json = (await r.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: r.ok, json };
}

// Comprueba la cabecera «Stripe-Signature» (t=...,v1=...) con tolerancia de 5 minutos.
export function firmaValida(cuerpo: string, cabecera: string | null, secreto: string) {
  if (!cabecera) return false;
  const partes = Object.fromEntries(
    cabecera.split(",").map((p) => {
      const i = p.indexOf("=");
      return [p.slice(0, i), p.slice(i + 1)];
    })
  );
  const t = partes["t"];
  const v1 = cabecera
    .split(",")
    .filter((p) => p.startsWith("v1="))
    .map((p) => p.slice(3));
  if (!t || v1.length === 0) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const esperada = createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex");
  const a = Buffer.from(esperada);
  return v1.some((f) => {
    const b = Buffer.from(f);
    return a.length === b.length && timingSafeEqual(a, b);
  });
}
