import { reglas } from "./deportes";
function esc(t: string) {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function correoInvitacion(opts: {
  nombreJugador: string;
  nombreTorneo: string;
  organizacion?: string | null;
  deporte: string;
  organizador: string;
  correo: string;
  urlTorneo: string;
  urlLogin: string;
  urlLogo: string;
}) {
  const asunto = `Te han añadido al torneo «${opts.nombreTorneo}»`;
  const html = `<!doctype html>
<html lang="es"><body style="margin:0;background:#f4f4f0;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table width="520" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;padding:32px">
<tr><td>
<img src="${esc(opts.urlLogo)}" width="48" height="48" alt="Rondia" style="border-radius:10px;display:block;margin-bottom:20px">
<h1 style="font-size:22px;margin:0 0 12px">Hola ${esc(opts.nombreJugador)} 👋</h1>
<p style="font-size:16px;line-height:1.5;margin:0 0 12px"><strong>${esc(opts.organizador)}</strong> te ha añadido como participante al torneo de ${esc(reglas(opts.deporte).nombre.toLowerCase())} <strong>${esc(opts.nombreTorneo)}</strong> en Rondia.${opts.organizacion ? ` Organizado por <strong>${esc(opts.organizacion)}</strong>.` : ""}</p>
<p style="font-size:16px;line-height:1.5;margin:0 0 20px">Entra con este mismo correo (<strong>${esc(opts.correo)}</strong>) para ver el calendario, apuntar tus resultados y seguir la clasificación. No necesitas contraseña: te enviaremos un código.</p>
<p style="margin:0 0 24px"><a href="${esc(opts.urlLogin)}" style="background:#14532D;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:bold;display:inline-block">Entrar y ver el torneo</a></p>
<p style="font-size:13px;color:#666;margin:0">Si no esperabas este correo, puedes ignorarlo.</p>
</td></tr></table>
</td></tr></table></body></html>`;
  const texto = `Hola ${opts.nombreJugador},\n\n${opts.organizador} te ha añadido al torneo de ${reglas(opts.deporte).nombre.toLowerCase()} «${opts.nombreTorneo}» en Rondia.${opts.organizacion ? ` Organizado por ${opts.organizacion}.` : ""}\nEntra con este correo (${opts.correo}) en ${opts.urlLogin}\n\nSi no esperabas este correo, ignóralo.`;
  return { asunto, html, texto };
}

// ---------- Avisos por correo ----------

type Base = { urlLogo: string; urlBaja: string };

function envoltorio(opts: Base & { cuerpo: string; boton: string; urlBoton: string; pie: string }) {
  return `<!doctype html>
<html lang="es"><body style="margin:0;background:#f4f4f0;font-family:Arial,Helvetica,sans-serif;color:#1a1a1a">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table width="520" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;padding:32px">
<tr><td>
<img src="${esc(opts.urlLogo)}" width="48" height="48" alt="Rondia" style="border-radius:10px;display:block;margin-bottom:20px">
${opts.cuerpo}
<p style="margin:6px 0 24px"><a href="${esc(opts.urlBoton)}" style="background:#14532D;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:bold;display:inline-block">${esc(opts.boton)}</a></p>
<p style="font-size:12px;line-height:1.5;color:#666;margin:0">${esc(opts.pie)} <a href="${esc(opts.urlBaja)}" style="color:#666">Dejar de recibir avisos</a> · Rondia · Round It · gorondia.com</p>
</td></tr></table>
</td></tr></table></body></html>`;
}

const p = (t: string) => `<p style="font-size:16px;line-height:1.5;margin:0 0 12px">${t}</p>`;
const h = (t: string) => `<h1 style="font-size:22px;margin:0 0 12px">${t}</h1>`;

function fechaLarga(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-ES", {
    weekday: "long", day: "numeric", month: "long", timeZone: "UTC",
  });
}

export function correoPlazo(o: Base & {
  nombre: string; rival: string; torneo: string; fechaLimite: string; dias: number; urlTorneo: string;
}) {
  const cuando = o.dias <= 0 ? "Hoy vence" : o.dias === 1 ? "Mañana vence" : null;
  const asunto = cuando
    ? `${cuando} tu partido contra ${o.rival}`
    : `Te quedan ${o.dias} días para jugar contra ${o.rival}`;
  const cuerpo =
    h(`Hola ${esc(o.nombre)} 👋`) +
    p(`Tu partido de <strong>${esc(o.torneo)}</strong> contra <strong>${esc(o.rival)}</strong> vence el <strong>${esc(fechaLarga(o.fechaLimite))}</strong>.`) +
    p("Cuando lo juguéis, apunta el resultado en Rondia y la clasificación se actualiza sola.");
  const pie = `Recibes este aviso porque juegas en ${o.torneo}.`;
  return {
    asunto,
    html: envoltorio({ ...o, cuerpo, boton: "Apuntar resultado", urlBoton: o.urlTorneo, pie }),
    texto: `Hola ${o.nombre},\n\nTu partido de ${o.torneo} contra ${o.rival} vence el ${fechaLarga(o.fechaLimite)}.\nApunta el resultado en ${o.urlTorneo}\n\nDejar de recibir avisos: ${o.urlBaja}`,
  };
}

export function correoVencido(o: Base & {
  nombre: string; rival: string; torneo: string; fechaLimite: string; urlTorneo: string;
}) {
  const asunto = `El plazo de tu partido contra ${o.rival} ha vencido`;
  const cuerpo =
    h(`Hola ${esc(o.nombre)},`) +
    p(`El plazo de tu partido de <strong>${esc(o.torneo)}</strong> contra <strong>${esc(o.rival)}</strong> venció el <strong>${esc(fechaLarga(o.fechaLimite))}</strong>.`) +
    p(`Si ya lo habéis jugado, apunta el resultado. Si no, ponte en contacto con ${esc(o.rival)} o con el organizador para acordar una nueva fecha.`);
  const pie = `Recibes este aviso porque juegas en ${o.torneo}.`;
  return {
    asunto,
    html: envoltorio({ ...o, cuerpo, boton: "Ver el partido", urlBoton: o.urlTorneo, pie }),
    texto: `Hola ${o.nombre},\n\nEl plazo de tu partido de ${o.torneo} contra ${o.rival} venció el ${fechaLarga(o.fechaLimite)}.\nVer el partido: ${o.urlTorneo}\n\nDejar de recibir avisos: ${o.urlBaja}`,
  };
}

export function correoResultado(o: Base & {
  nombre: string; torneo: string; quien: string; jugadorA: string; jugadorB: string; marcador: string; urlTorneo: string;
}) {
  const asunto = `${o.quien} ha apuntado vuestro resultado`;
  const cuerpo =
    h(`Hola ${esc(o.nombre)} 👋`) +
    p(`${esc(o.quien)} ha apuntado el resultado de vuestro partido de <strong>${esc(o.torneo)}</strong>:`) +
    `<p style="font-size:20px;font-weight:bold;margin:0 0 12px;color:#14532D">${esc(o.jugadorA)} ${esc(o.marcador)} ${esc(o.jugadorB)}</p>` +
    p("Si no es correcto, puedes corregirlo desde el torneo.");
  const pie = `Recibes este aviso porque juegas en ${o.torneo}.`;
  return {
    asunto,
    html: envoltorio({ ...o, cuerpo, boton: "Ver el torneo", urlBoton: o.urlTorneo, pie }),
    texto: `Hola ${o.nombre},\n\n${o.quien} ha apuntado el resultado de vuestro partido de ${o.torneo}:\n${o.jugadorA} ${o.marcador} ${o.jugadorB}\nSi no es correcto, corrígelo en ${o.urlTorneo}\n\nDejar de recibir avisos: ${o.urlBaja}`,
  };
}

export function correoResumen(o: Base & {
  nombre: string; torneo: string; organizacion?: string | null; total: number; jugados: number; semana: number;
  retrasados: { a: string; b: string; fecha: string }[]; urlTorneo: string;
}) {
  const asunto = `${o.torneo}: ${o.jugados} de ${o.total} partidos jugados${o.retrasados.length ? ` · ${o.retrasados.length} retrasados` : ""}`;
  const fechaCorta = (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-ES", { day: "numeric", month: "short", timeZone: "UTC" });
  const lista = o.retrasados.slice(0, 10);
  const cuerpo =
    h("Resumen de la semana") +
    p(`<strong>${esc(o.torneo)}</strong>${o.organizacion ? ` · ${esc(o.organizacion)}` : ""}`) +
    `<div style="background:#F4FBD3;border-radius:8px;padding:12px 14px;margin:0 0 12px;font-size:15px"><strong>${o.jugados} de ${o.total}</strong> partidos jugados · <strong>${o.semana}</strong> esta semana</div>` +
    (o.retrasados.length
      ? `<p style="font-size:14px;font-weight:bold;margin:0 0 6px;color:#9A2A04">Retrasados (${o.retrasados.length})</p><p style="font-size:14px;line-height:1.7;margin:0 0 12px">${lista
          .map((r) => `${esc(r.a)} vs ${esc(r.b)} · venció el ${esc(fechaCorta(r.fecha))}`)
          .join("<br>")}${o.retrasados.length > lista.length ? `<br>y ${o.retrasados.length - lista.length} más…` : ""}</p>`
      : p("Ningún partido va retrasado."));
  const pie = `Recibes este resumen porque organizas ${o.torneo}.`;
  return {
    asunto,
    html: envoltorio({ ...o, cuerpo, boton: "Abrir el torneo", urlBoton: o.urlTorneo, pie }),
    texto: `${o.torneo}: ${o.jugados} de ${o.total} partidos jugados (${o.semana} esta semana).\n${o.retrasados.map((r) => `- ${r.a} vs ${r.b} (venció el ${fechaCorta(r.fecha)})`).join("\n")}\n\nAbrir el torneo: ${o.urlTorneo}\nDejar de recibir avisos: ${o.urlBaja}`,
  };
}

// Aviso de que el plan de un organizador está a punto de terminar o ha terminado.
export function correoPlan(o: Base & {
  nombre: string; plan: string; estado: string; hasta: string | null; urlPlanes: string;
  torneosAno: number; torneosUsados: number; jugadoresAno: number | null; jugadoresUsados: number;
}) {
  const fecha = o.hasta ? fechaLarga(o.hasta) : "";
  const quedanT = Math.max(o.torneosAno - o.torneosUsados, 0);
  const quedanJ = o.jugadoresAno === null ? null : Math.max(o.jugadoresAno - o.jugadoresUsados, 0);
  let asunto = "";
  let detalle = "";
  switch (o.estado) {
    case "caducado":
      asunto = `Tu plan ${o.plan} de Rondia ha caducado`;
      detalle = `Tu plan ${esc(o.plan)} caducó el ${esc(fecha)}. Los torneos que ya tienes siguen funcionando con normalidad.`;
      break;
    case "agotado-torneos":
      asunto = `Has usado todos los torneos de tu plan ${o.plan}`;
      detalle = `Ya has creado los ${o.torneosAno} torneos de tu plan ${esc(o.plan)}, así que el plan ha terminado. Los torneos que ya tienes siguen funcionando.`;
      break;
    case "agotado-jugadores":
      asunto = `Has usado todos los jugadores de tu plan ${o.plan}`;
      detalle = `Los torneos de tu plan ${esc(o.plan)} ya suman los ${o.jugadoresAno} jugadores incluidos, así que el plan ha terminado. Los torneos que ya tienes siguen funcionando.`;
      break;
    case "por-caducar":
      asunto = `Tu plan ${o.plan} de Rondia caduca el ${fecha}`;
      detalle = `Tu plan ${esc(o.plan)} caduca el ${esc(fecha)}. Hasta entonces puedes seguir usándolo.`;
      break;
    default:
      asunto = `Tu plan ${o.plan} de Rondia está a punto de terminar`;
      detalle = `Te quedan ${quedanT} de ${o.torneosAno} torneos${quedanJ === null ? "" : ` y ${quedanJ} de ${o.jugadoresAno} jugadores`} en tu plan ${esc(o.plan)}. El plan termina cuando se agota lo primero.`;
  }
  const sigue = "Cuando termina, puedes seguir creando torneos pagando cada uno aparte, o renovar o ampliar tu plan.";
  const cuerpo = h(`Hola ${esc(o.nombre)} 👋`) + p(detalle) + p(sigue);
  const html = envoltorio({ ...o, cuerpo, boton: "Ver los planes", urlBoton: o.urlPlanes, pie: "Recibes este aviso porque tienes un plan en Rondia." });
  const texto = `Hola ${o.nombre},\n\n${detalle.replace(/&amp;|&lt;|&gt;|&quot;/g, "")}\n${sigue}\n\nVer los planes: ${o.urlPlanes}\n\nPara no recibir más avisos: ${o.urlBaja}`;
  return { asunto, html, texto };
}
