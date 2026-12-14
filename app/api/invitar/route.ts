import { validarCorreo } from "@/lib/validar-correo";
import { correoInvitacion } from "@/lib/plantillas";
import { cabecerasAdmin } from "@/lib/avisos-servidor";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Límite de peticiones por usuario (en memoria: frena ráfagas; el límite por torneo de más abajo es el definitivo).
const peticiones = new Map<string, number[]>();
function demasiadas(clave: string, max: number, ventanaMs: number) {
  const ahora = Date.now();
  const recientes = (peticiones.get(clave) ?? []).filter((t) => ahora - t < ventanaMs);
  recientes.push(ahora);
  peticiones.set(clave, recientes);
  if (peticiones.size > 5000) peticiones.clear();
  return recientes.length > max;
}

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
  // Solo se acepta desde nuestra propia web (evita que otra página lance invitaciones en tu nombre).
  const origen = request.headers.get("origin");
  if (origen) {
    try {
      if (new URL(origen).host !== new URL(request.url).host) return json({ error: "Origen no permitido." }, 403);
    } catch {
      return json({ error: "Origen no permitido." }, 403);
    }
  }

  const token = request.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!token) return json({ error: "Tienes que entrar primero." }, 401);
  if (token.length > 4096) return json({ error: "Petición no válida." }, 400);

  let body: { torneoId?: string; nombre?: string; correo?: string; reenviar?: boolean; jugadorId?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Petición no válida." }, 400);
  }
  const { torneoId, jugadorId, reenviar } = body;
  let nombre = body.nombre;
  const correoEntrada = body.correo;
  if (!torneoId || typeof torneoId !== "string" || !UUID.test(torneoId)) return json({ error: "Torneo no válido." }, 400);
  if (jugadorId !== undefined) {
    // Invitar a un favorito: solo hace falta su id; el nombre y el correo los lee el servidor.
    if (typeof jugadorId !== "string" || !UUID.test(jugadorId)) return json({ error: "Jugador no válido." }, 400);
    if (reenviar) return json({ error: "Petición no válida." }, 400);
  } else {
    if (typeof nombre !== "string" || !nombre.trim()) return json({ error: "Falta el nombre del jugador." }, 400);
    if (nombre.trim().length > 60) return json({ error: "El nombre es demasiado largo (máximo 60)." }, 400);
    // El correo es opcional: sin correo no se envía nada a esa persona.
    if (correoEntrada !== undefined && correoEntrada !== null && (typeof correoEntrada !== "string" || correoEntrada.length > 254)) {
      return json({ error: "Correo no válido." }, 400);
    }
    if (reenviar && !correoEntrada?.trim()) return json({ error: "Este jugador no tiene correo." }, 400);
  }

  // 1. ¿Quién es?
  const ru = await sb("/auth/v1/user", token);
  if (!ru.ok) return json({ error: "Sesión caducada. Vuelve a entrar." }, 401);
  const usuario = (await ru.json()) as { id: string; email?: string };
  if (demasiadas(usuario.id, 20, 10 * 60 * 1000)) {
    return json({ error: "Demasiadas peticiones seguidas. Espera unos minutos." }, 429);
  }

  // 2. ¿Es el organizador de este torneo?
  const rt = await sb(`/rest/v1/torneos?id=eq.${encodeURIComponent(torneoId)}&select=nombre,creado_por,organizacion,estado,deporte`, token);
  const torneos = (await rt.json()) as { nombre: string; creado_por: string; organizacion: string | null; estado: string; deporte: string }[];
  const torneo = torneos?.[0];
  if (!torneo || torneo.creado_por !== usuario.id) {
    return json({ error: "Solo el organizador puede invitar jugadores." }, 403);
  }

  // 2b. Tope de invitaciones nuevas por torneo y hora (protege tu cupo de correos y evita el spam).
  if (!reenviar && torneo.estado !== "borrador") {
    const desde = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const rc = await sb(
      `/rest/v1/participantes?torneo_id=eq.${encodeURIComponent(torneoId)}&invitado_en=gte.${encodeURIComponent(desde)}&select=jugador_id`,
      token
    );
    const recientes = rc.ok ? ((await rc.json()) as unknown[]) : [];
    if (recientes.length >= 30) {
      return json({ error: "Has añadido muchos jugadores seguidos. Espera un rato antes de añadir más." }, 429);
    }
  }

  // 3. Validar el correo ANTES de añadir nada (un favorito ya tiene cuenta, así que no hace falta).
  let v: { ok: true; correo: string };
  const sinCorreo = jugadorId === undefined && !correoEntrada?.trim();
  if (sinCorreo) {
    v = { ok: true, correo: "" };
  } else if (jugadorId === undefined) {
    const vc = await validarCorreo(correoEntrada as string);
    if (!vc.ok) return json({ error: vc.error }, 422);
    v = { ok: true, correo: vc.correo };
  } else {
    v = { ok: true, correo: "" };
  }

  // 4. Añadir al torneo (salvo que solo se reenvíe el aviso).
  if (jugadorId !== undefined) {
    // La base de datos comprueba que eres el organizador y que su perfil es visible para ti.
    const rr = await sb("/rest/v1/rpc/invitar_favorito", token, {
      method: "POST",
      body: JSON.stringify({ p_torneo: torneoId, p_jugador: jugadorId }),
    });
    if (!rr.ok) {
      const e = (await rr.json().catch(() => ({}))) as { message?: string };
      return json({ error: e.message ?? "No se ha podido añadir al jugador." }, 400);
    }
    if (torneo.estado === "borrador") return json({ anadido: true, enviado: false, borrador: true });
    // Ya está dentro. Solo ahora el servidor lee su correo (con la clave secreta) para avisarle.
    const claveSb = process.env.SUPABASE_SECRET_KEY;
    const rj = claveSb
      ? await fetch(`${SUPABASE_URL}/rest/v1/jugadores?id=eq.${encodeURIComponent(jugadorId)}&select=nombre,correo`, {
          headers: cabecerasAdmin(),
        })
      : null;
    const fila = rj?.ok ? ((await rj.json()) as { nombre: string; correo: string }[])[0] : undefined;
    if (!fila) return json({ anadido: true, enviado: false, aviso: "Jugador añadido, pero no se ha podido avisarle por correo." });
    if (fila.correo.endsWith("@rondia.invalid")) return json({ anadido: true, enviado: false });
    nombre = fila.nombre;
    v = { ok: true, correo: fila.correo };
  } else if (!reenviar) {
    const rr = await sb("/rest/v1/rpc/invitar_jugador", token, {
      method: "POST",
      body: JSON.stringify({ p_torneo: torneoId, p_nombre: (nombre as string).trim(), p_correo: v.correo || null }),
    });
    if (!rr.ok) {
      const e = (await rr.json().catch(() => ({}))) as { message?: string };
      return json({ error: e.message ?? "No se ha podido añadir al jugador." }, 400);
    }
  }

  // En un borrador sin pagar no se envía nada: las invitaciones salen cuando el torneo se activa.
  if (torneo.estado === "borrador") return json({ anadido: !reenviar, enviado: false, borrador: true });
  // Sin correo no se envía nada.
  if (!v.correo) return json({ anadido: true, enviado: false });

  // 5. Enviar el correo.
  const clave = process.env.RESEND_API_KEY;
  if (!clave) {
    return json({ anadido: !reenviar, enviado: false, aviso: "Jugador añadido, pero el envío de correos no está configurado." });
  }
  const sitio = (process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin).replace(/\/$/, "");
  const { asunto, html, texto } = correoInvitacion({
    nombreJugador: (nombre as string).trim(),
    nombreTorneo: torneo.nombre,
    organizacion: torneo.organizacion,
    deporte: torneo.deporte,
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
