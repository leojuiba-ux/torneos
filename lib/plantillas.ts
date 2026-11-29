function esc(t: string) {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function correoInvitacion(opts: {
  nombreJugador: string;
  nombreTorneo: string;
  organizacion?: string | null;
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
<p style="font-size:16px;line-height:1.5;margin:0 0 12px"><strong>${esc(opts.organizador)}</strong> te ha añadido como participante al torneo <strong>${esc(opts.nombreTorneo)}</strong> en Rondia.${opts.organizacion ? ` Organizado por <strong>${esc(opts.organizacion)}</strong>.` : ""}</p>
<p style="font-size:16px;line-height:1.5;margin:0 0 20px">Entra con este mismo correo (<strong>${esc(opts.correo)}</strong>) para ver el calendario, apuntar tus resultados y seguir la clasificación. No necesitas contraseña: te enviaremos un código.</p>
<p style="margin:0 0 24px"><a href="${esc(opts.urlLogin)}" style="background:#14532D;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:bold;display:inline-block">Entrar y ver el torneo</a></p>
<p style="font-size:13px;color:#666;margin:0">Si no esperabas este correo, puedes ignorarlo.</p>
</td></tr></table>
</td></tr></table></body></html>`;
  const texto = `Hola ${opts.nombreJugador},\n\n${opts.organizador} te ha añadido al torneo «${opts.nombreTorneo}» en Rondia.${opts.organizacion ? ` Organizado por ${opts.organizacion}.` : ""}\nEntra con este correo (${opts.correo}) en ${opts.urlLogin}\n\nSi no esperabas este correo, ignóralo.`;
  return { asunto, html, texto };
}
