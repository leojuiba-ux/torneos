// Avisos por correo del plan: a punto de terminar o terminado (por fecha, torneos o jugadores).
import { correoPlan } from "@/lib/plantillas";
import { nombrePlan } from "@/lib/planes";
import { enviarCorreo, liberarAviso, reservarAviso, sbAdmin, urlBaja } from "@/lib/avisos-servidor";

type AvisoPlan = {
  clave: string;
  jugador_id: string;
  nombre: string;
  correo: string;
  token: string;
  plan: string;
  hasta: string | null;
  torneos_ano: number;
  torneos_usados: number;
  jugadores_ano: number | null;
  jugadores_usados: number;
};

// Devuelve cuántos correos ha enviado, cuántos han fallado y el margen diario que queda.
export async function enviarAvisosPlanes(hoy: string, sitio: string, margenInicial: number) {
  let margen = margenInicial;
  let enviados = 0;
  let fallidos = 0;
  const rp = await sbAdmin("/rest/v1/rpc/planes_pendientes_aviso", { method: "POST", body: JSON.stringify({ p_hoy: hoy }) });
  if (!rp.ok) return { enviados, fallidos, margen, pendientes: 0, error: true };
  const avisos = (await rp.json()) as AvisoPlan[];
  for (const a of avisos) {
    if (margen <= 0) break;
    if (!(await reservarAviso("plan", a.clave, a.jugador_id))) continue;
    const c = correoPlan({
      nombre: a.nombre,
      plan: nombrePlan(a.plan),
      estado: a.clave.split(":")[0],
      hasta: a.hasta,
      urlPlanes: `${sitio}/ajustes/planes`,
      urlLogo: `${sitio}/logo-email.png`,
      urlBaja: urlBaja(sitio, a.token),
      torneosAno: a.torneos_ano,
      torneosUsados: a.torneos_usados,
      jugadoresAno: a.jugadores_ano,
      jugadoresUsados: a.jugadores_usados,
    });
    const r = await enviarCorreo({ para: a.correo, asunto: c.asunto, html: c.html, texto: c.texto, urlBaja: urlBaja(sitio, a.token) });
    if (r.ok) {
      enviados++;
      margen--;
    } else {
      fallidos++;
      await liberarAviso("plan", a.clave, a.jugador_id); // se reintenta mañana
    }
  }
  return { enviados, fallidos, margen, pendientes: avisos.length, error: false };
}
