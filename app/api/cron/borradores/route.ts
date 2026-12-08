import { claveAdmin, sbAdmin } from "@/lib/avisos-servidor";

// Vercel la llama cada día (vercel.json): borra los torneos sin pagar que han caducado y los jugadores que quedan huérfanos.
export async function GET(request: Request) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || request.headers.get("authorization") !== `Bearer ${secreto}`) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }
  if (!claveAdmin()) return Response.json({ error: "Falta SUPABASE_SECRET_KEY" }, { status: 500 });
  const r = await sbAdmin("/rest/v1/rpc/limpiar_borradores", { method: "POST", body: "{}" });
  if (!r.ok) return Response.json({ error: "No se pudo limpiar" }, { status: 500 });
  return Response.json({ borradores_borrados: await r.json() });
}
