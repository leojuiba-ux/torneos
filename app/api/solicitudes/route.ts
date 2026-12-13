import { after } from "next/server";
import { claveAdmin, enviarCorreo, sbAdmin, urlSitio } from "@/lib/avisos-servidor";
import { enviarPushAUsuarios } from "@/lib/push-servidor";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json = (d: object, status = 200) => Response.json(d, { status });
const escapar = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

// Pedir plaza en un torneo público o responder a una petición, y avisar a la otra persona.
// Las reglas (quién puede, plazas, etc.) las comprueba la base de datos con la sesión del usuario.
export async function POST(request: Request) {
  const origen = request.headers.get("origin");
  if (origen) {
    try {
      if (new URL(origen).host !== new URL(request.url).host) return json({ error: "Origen no permitido." }, 403);
    } catch {
      return json({ error: "Origen no permitido." }, 403);
    }
  }
  const token = request.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!token || token.length > 4096) return json({ error: "Tienes que entrar primero." }, 401);
  const b = (await request.json().catch(() => ({}))) as { torneoId?: string; jugadorId?: string; aceptar?: boolean };
  const { torneoId, jugadorId, aceptar } = b;
  if (!torneoId || !UUID.test(torneoId) || (jugadorId !== undefined && !UUID.test(jugadorId))) return json({ error: "Petición no válida." }, 400);

  const responder = jugadorId !== undefined;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${responder ? "resolver_solicitud" : "pedir_unirse"}`, {
    method: "POST",
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(responder ? { p_torneo: torneoId, p_jugador: jugadorId, p_aceptar: aceptar === true } : { p_torneo: torneoId }),
  });
  if (!r.ok) {
    const e = (await r.json().catch(() => ({}))) as { message?: string };
    return json({ error: e.message ?? "No se ha podido hacer." }, 400);
  }

  // Los avisos son un extra: salen después de responder y nunca estropean la solicitud.
  if (claveAdmin()) {
    const sitio = urlSitio(request);
    after(async () => {
      const rt = await sbAdmin(`/rest/v1/torneos?id=eq.${torneoId}&select=nombre,creado_por`);
      const t = rt.ok ? ((await rt.json()) as { nombre: string; creado_por: string }[])[0] : undefined;
      if (!t) return;
      const rj = await sbAdmin(
        responder ? `/rest/v1/jugadores?id=eq.${jugadorId}&select=user_id,correo` : `/rest/v1/jugadores?user_id=eq.${t.creado_por}&select=user_id,correo`
      );
      const j = rj.ok ? ((await rj.json()) as { user_id: string | null; correo: string }[])[0] : undefined;
      if (!j?.user_id) return;
      const titulo = !responder ? "Nueva solicitud" : aceptar ? "¡Estás dentro!" : "Solicitud no aceptada";
      const cuerpo = !responder
        ? `Alguien quiere unirse a «${t.nombre}».`
        : aceptar
          ? `El organizador te ha aceptado en «${t.nombre}».`
          : `El organizador no ha aceptado tu solicitud para «${t.nombre}».`;
      const ruta = !responder || aceptar ? `/torneos/${torneoId}` : "/publicos";
      await enviarPushAUsuarios([j.user_id], { titulo, cuerpo, url: ruta, etiqueta: `solicitud-${torneoId}` });
      if (!j.correo.endsWith("@rondia.invalid")) {
        await enviarCorreo({
          para: j.correo,
          asunto: `${titulo} · ${t.nombre}`,
          html: `<p>${escapar(cuerpo)}</p><p><a href="${sitio}${ruta}">Abrir Rondia</a></p>`,
          texto: `${cuerpo}\n${sitio}${ruta}`,
          urlBaja: `${sitio}/perfil/avisos`,
        });
      }
    });
  }
  return json({ ok: true });
}
