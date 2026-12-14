// Envía las invitaciones de un torneo (solo servidor). Se usa cuando el torneo se activa tras el pago.
import { correoInvitacion } from "@/lib/plantillas";
import { sbAdmin } from "@/lib/avisos-servidor";

export async function enviarInvitacionesTorneo(torneoId: string, sitio: string) {
  const rt = await sbAdmin(`/rest/v1/torneos?id=eq.${torneoId}&select=nombre,organizacion,creado_por,deporte`);
  const torneo = ((await rt.json().catch(() => [])) as { nombre: string; organizacion: string | null; creado_por: string; deporte: string }[])[0];
  if (!torneo) return { enviados: 0, fallidos: 0 };

  const ru = await sbAdmin(`/auth/v1/admin/users/${torneo.creado_por}`);
  const organizador = ru.ok ? (((await ru.json()) as { email?: string }).email ?? "El organizador") : "El organizador";

  const rp = await sbAdmin(`/rest/v1/participantes?torneo_id=eq.${torneoId}&select=jugadores(nombre,correo)`);
  const filas = ((await rp.json().catch(() => [])) as { jugadores: { nombre: string; correo: string } | null }[])
    .map((f) => f.jugadores)
    .filter((j): j is { nombre: string; correo: string } => Boolean(j));

  const clave = process.env.RESEND_API_KEY;
  if (!clave) return { enviados: 0, fallidos: filas.length };
  // Los jugadores sin correo (marcados con @rondia.invalid) no reciben nada.
  filas.splice(0, filas.length, ...filas.filter((j) => !j.correo.endsWith("@rondia.invalid")));
  let enviados = 0;
  let fallidos = 0;
  for (const j of filas) {
    const { asunto, html, texto } = correoInvitacion({
      nombreJugador: j.nombre,
      nombreTorneo: torneo.nombre,
      organizacion: torneo.organizacion,
      deporte: torneo.deporte,
      organizador,
      correo: j.correo,
      urlTorneo: `${sitio}/torneos/${torneoId}`,
      urlLogin: `${sitio}/login`,
      urlLogo: `${sitio}/logo-email.png`,
    });
    const re = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "Rondia <no-reply@gorondia.com>", to: [j.correo], subject: asunto, html, text: texto }),
    });
    if (re.ok) enviados++;
    else fallidos++;
    await new Promise((r) => setTimeout(r, 600)); // Resend permite unas 2 peticiones por segundo
  }
  return { enviados, fallidos };
}
