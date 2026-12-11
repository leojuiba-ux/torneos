// Devuelve un evento de calendario (.ics) con la fecha límite de un partido.
// No consulta la base de datos: todo lo que lleva el evento viene en el enlace (título, fecha y torneo),
// así que no expone nada que la persona no tuviera ya en pantalla.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

// Texto seguro para un .ics: sin saltos de línea y con , ; \ escapados.
function texto(t: string) {
  return t.replace(/[\r\n]+/g, " ").replace(/([\\,;])/g, "\\$1").slice(0, 200);
}

export function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const titulo = p.get("t") ?? "";
  const torneo = p.get("d") ?? "";
  const fecha = p.get("f") ?? "";
  const id = p.get("id") ?? "";
  if (!titulo.trim() || !FECHA.test(fecha) || !UUID.test(id) || Number.isNaN(Date.parse(fecha))) {
    return new Response("Enlace no válido", { status: 400 });
  }

  const sitio = (process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin).replace(/\/$/, "");
  const inicio = fecha.replaceAll("-", "");
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  const fin = d.toISOString().slice(0, 10).replaceAll("-", "");
  const ahora = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Rondia//Partidos//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${id}-${inicio}-${Buffer.from(titulo).toString("base64url").slice(0, 24)}@gorondia.com`,
    `DTSTAMP:${ahora}`,
    `DTSTART;VALUE=DATE:${inicio}`,
    `DTEND;VALUE=DATE:${fin}`,
    `SUMMARY:${texto(titulo)}`,
    `DESCRIPTION:${texto(`Fecha límite para jugar este partido de «${torneo}». Apunta el resultado en Rondia: ${sitio}/torneos/${id}`)}`,
    `URL:${sitio}/torneos/${id}`,
    // Recordatorio a las 9:00 del día anterior.
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${texto(titulo)}`,
    "TRIGGER:-PT15H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="partido-rondia.ics"',
      "Cache-Control": "no-store",
    },
  });
}
