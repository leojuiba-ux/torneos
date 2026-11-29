import { validarCorreo } from "@/lib/validar-correo";
import { correoInvitacion } from "@/lib/plantillas";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

function json(data: object, status = 200) {
  return Response.json(data, { status });
}

// Llama a Supabase con el token del propio usuario: así las reglas de seguridad (RLS) siguen aplicando.
function sb(path: string, token: string, init?: RequestInit) {
  return fetch(`${SUPABASE_URL}${path}`, {
    ...init,
    headers: {
      apikey: ANON_KEY,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
}

export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!token) return json({ error: "Tienes que entrar primero." }, 401);

  let body: { torneoId?: string; nombre?: string; correo?: string; reenviar?: boolean };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Petición no válida." }, 400);
  }
  const { torneoId, nombre, correo: correoEntrada, reenviar } = body;
  if (!torneoId || !nombre?.trim() || !correoEntrada) {
    return json({ error: "Faltan datos (nombre y correo)." }, 400);
  }

  // 1. ¿Quién es?
  const ru = await sb("/auth/v1/user", token);
  if (!ru.ok) return json({ error: "Sesión caducada. Vuelve a entrar." }, 401);
  const usuario = (await ru.json()) as { id: string; email?: string };

  // 2. ¿Es el organizador de este torneo?
  const rt = await sb(`/rest/v1/torneos?id=eq.${encodeURIComponent(torneoId)}&select=nombre,creado_por,organizacion`, token);
  const torneos = (await rt.json()) as { nombre: string; creado_por: string; organizacion: string | null }[];
  const torneo = torneos?.[0];
  if (!torneo || torneo.creado_por !== usuario.id) {
    return json({ error: "Solo el organizador puede invitar jugadores." }, 403);
  }

  // 3. Validar el correo ANTES de añadir nada.
  const v = await validarCorreo(correoEntrada);
  if (!v.ok) return json({ error: v.error }, 422);

  // 4. Añadir al torneo (salvo que solo se reenvíe el aviso).
  if (!reenviar) {
    const rr = await sb("/rest/v1/rpc/invitar_jugador", token, {
      method: "POST",
      body: JSON.stringify({ p_torneo: torneoId, p_nombre: nombre.trim(), p_correo: v.correo }),
    });
    if (!rr.ok) {
      const e = (await rr.json().catch(() => ({}))) as { message?: string };
      return json({ error: e.message ?? "No se ha podido añadir al jugador." }, 400);
    }
  }

  // 5. Enviar el correo.
  const clave = process.env.RESEND_API_KEY;
  if (!clave) {
    return json({ anadido: !reenviar, enviado: false, aviso: "Jugador añadido, pero el envío de correos no está configurado." });
  }
  const sitio = (process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin).replace(/\/$/, "");
  const { asunto, html, texto } = correoInvitacion({
    nombreJugador: nombre.trim(),
    nombreTorneo: torneo.nombre,
    organizacion: torneo.organizacion,
    organizador: usuario.email ?? "El organizador",
    correo: v.correo,
    urlTorneo: `${sitio}/torneos/${torneoId}`,
    urlLogin: `${sitio}/login`,
    urlLogo: `${sitio}/logo-email.png`,
  });

  const re = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? "Rondia <no-reply@gorondia.com>",
      to: [v.correo],
      subject: asunto,
      html,
      text: texto,
    }),
  });
  if (!re.ok) {
    const e = (await re.json().catch(() => ({}))) as { message?: string };
    return json({
      anadido: !reenviar,
      enviado: false,
      aviso: `Jugador añadido, pero el correo no se ha podido enviar: ${e.message ?? re.status}`,
    });
  }
  return json({ anadido: !reenviar, enviado: true });
}
