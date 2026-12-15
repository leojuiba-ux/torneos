import { cronAutorizado } from "@/lib/cron-auth";
import { correoPlazo, correoVencido, correoResumen } from "@/lib/plantillas";
import { enviarPushAJugadores, type Notificacion } from "@/lib/push-servidor";
import { enviarAvisosPlanes } from "@/lib/avisos-planes";
import { claveAdmin, enviadosHoy, enviarCorreo, liberarAviso, reservarAviso, sbAdmin, urlBaja, urlSitio } from "@/lib/avisos-servidor";

// Tope diario de avisos: Resend gratis permite 100 correos al día y también se usan para los códigos de entrada.
const TOPE_DIARIO = 60;

type Aviso = {
  tipo: "plazo" | "vencido" | "resumen";
  clave: string;
  jugador_id: string;
  nombre: string;
  correo: string;
  token: string;
  torneo_id: string;
  torneo: string;
  organizacion: string | null;
  rival?: string;
  fecha_limite?: string;
  dias?: number;
  total?: number;
  jugados?: number;
  semana?: number;
  retrasados?: { a: string; b: string; fecha: string }[];
};

// Texto de la notificación del móvil (la de plazos; el resumen semanal solo va por correo).
function notificacion(a: Aviso): Notificacion | null {
  const url = `/torneos/${a.torneo_id}`;
  const etiqueta = `partido-${a.clave}`;
  if (a.tipo === "plazo") {
    const cuando =
      a.dias === 0
        ? `Hoy es el último día para jugar contra ${a.rival}`
        : a.dias === 1
          ? `Mañana es el último día para jugar contra ${a.rival}`
          : `Te quedan ${a.dias} días para jugar contra ${a.rival}`;
    return { titulo: a.torneo, cuerpo: `${cuando}. Cuando terminéis, apunta el resultado.`, url, etiqueta };
  }
  if (a.tipo === "vencido") {
    return { titulo: a.torneo, cuerpo: `Se ha pasado el plazo del partido contra ${a.rival}. Jugadlo cuanto antes y apuntad el resultado.`, url, etiqueta };
  }
  return null;
}

// Vercel llama a esta ruta cada mañana (ver vercel.json) con «Authorization: Bearer CRON_SECRET».
export async function GET(request: Request) {
  if (!cronAutorizado(request)) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }
  if (!claveAdmin()) return Response.json({ error: "Falta SUPABASE_SECRET_KEY" }, { status: 500 });

  const hoy = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" }); // AAAA-MM-DD
  const rp = await sbAdmin("/rest/v1/rpc/avisos_pendientes", { method: "POST", body: JSON.stringify({ p_hoy: hoy }) });
  if (!rp.ok) return Response.json({ error: "No se pudo consultar los avisos" }, { status: 500 });
  const avisos = ((await rp.json()) as Aviso[]).sort((a, b) => (a.tipo === "resumen" ? 1 : 0) - (b.tipo === "resumen" ? 1 : 0));

  const sitio = urlSitio(request);
  let margen = TOPE_DIARIO - (await enviadosHoy());
  let enviados = 0;
  let fallidos = 0;
  let notificaciones = 0;
  for (const a of avisos) {
    if (margen <= 0) break; // lo que falte se enviará mañana
    if (!(await reservarAviso(a.tipo, a.clave, a.jugador_id))) continue;
    const n = notificacion(a);
    if (n) notificaciones += await enviarPushAJugadores([a.jugador_id], n).catch(() => 0);
    const base = { nombre: a.nombre, torneo: a.torneo, urlTorneo: `${sitio}/torneos/${a.torneo_id}`, urlLogo: `${sitio}/logo-email.png`, urlBaja: urlBaja(sitio, a.token) };
    const c =
      a.tipo === "plazo"
        ? correoPlazo({ ...base, rival: a.rival!, fechaLimite: a.fecha_limite!, dias: a.dias! })
        : a.tipo === "vencido"
          ? correoVencido({ ...base, rival: a.rival!, fechaLimite: a.fecha_limite! })
          : correoResumen({ ...base, organizacion: a.organizacion, total: a.total!, jugados: a.jugados!, semana: a.semana!, retrasados: a.retrasados ?? [] });
    const r = await enviarCorreo({ para: a.correo, asunto: c.asunto, html: c.html, texto: c.texto, urlBaja: base.urlBaja });
    if (r.ok) {
      enviados++;
      margen--;
    } else {
      fallidos++;
      // Se reintentará mañana, salvo que la notificación sí llegara (así no se repite en el móvil).
      if (!n) await liberarAviso(a.tipo, a.clave, a.jugador_id);
    }
  }
  // Avisos del plan (a punto de terminar / terminado), con lo que quede del tope diario.
  const planes = await enviarAvisosPlanes(hoy, sitio, margen).catch(() => null);
  return Response.json({ hoy, pendientes: avisos.length, enviados, fallidos, notificaciones, planes });
}
