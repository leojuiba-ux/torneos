import { correoResultado } from "@/lib/plantillas";
import { enviarPushAJugadores } from "@/lib/push-servidor";
import { claveAdmin, enviarCorreo, liberarAviso, reservarAviso, sbAdmin, urlBaja, urlSitio } from "@/lib/avisos-servidor";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const peticiones = new Map<string, number[]>();
function demasiadas(clave: string) {
  const ahora = Date.now();
  const recientes = (peticiones.get(clave) ?? []).filter((t) => ahora - t < 10 * 60 * 1000);
  recientes.push(ahora);
  peticiones.set(clave, recientes);
  if (peticiones.size > 5000) peticiones.clear();
  return recientes.length > 40;
}

// Con el token del propio usuario: las reglas de seguridad (RLS) siguen aplicando.
function sb(path: string, token: string) {
  return fetch(`${SUPABASE_URL}${path}`, { headers: { apikey: ANON_KEY, Authorization: `Bearer ${token}` } });
}

type Fila = { id: string; nombre: string; correo: string; correo_rebotado: boolean };

// Se llama justo después de apuntar un resultado: avisa al rival (o a los dos si lo apunta el organizador).
export async function POST(request: Request) {
  const origen = request.headers.get("origin");
  if (origen) {
    try {
      if (new URL(origen).host !== new URL(request.url).host) return Response.json({ error: "Origen no permitido." }, { status: 403 });
    } catch {
      return Response.json({ error: "Origen no permitido." }, { status: 403 });
    }
  }
  const token = request.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!token || token.length > 4096) return Response.json({ error: "Tienes que entrar primero." }, { status: 401 });
  if (!claveAdmin()) return Response.json({ enviados: 0 });

  const body = (await request.json().catch(() => ({}))) as { partidoId?: string };
  if (typeof body.partidoId !== "string" || !UUID.test(body.partidoId)) return Response.json({ error: "Partido no válido." }, { status: 400 });

  const ru = await sb("/auth/v1/user", token);
  if (!ru.ok) return Response.json({ error: "Sesión caducada." }, { status: 401 });
  const usuario = (await ru.json()) as { id: string };
  if (demasiadas(usuario.id)) return Response.json({ error: "Demasiadas peticiones." }, { status: 429 });

  // El partido solo se ve si participas u organizas ese torneo.
  const rp = await sb(
    `/rest/v1/partidos?id=eq.${body.partidoId}&select=id,estado,jugador_a_id,jugador_b_id,sets_partido(numero_set,juegos_a,juegos_b),torneos(id,nombre,creado_por)`,
    token
  );
  const partido = ((await rp.json().catch(() => [])) as {
    id: string; estado: string; jugador_a_id: string | null; jugador_b_id: string | null;
    sets_partido: { numero_set: number; juegos_a: number; juegos_b: number }[];
    torneos: { id: string; nombre: string; creado_por: string };
  }[])[0];
  if (!partido || partido.estado !== "jugado" || !partido.jugador_a_id || !partido.jugador_b_id) return Response.json({ enviados: 0 });

  // En dobles, cada lado es una pareja: avisamos a sus dos jugadores y nombramos la pareja.
  const rm = await sb(
    `/rest/v1/pareja_miembros?torneo_id=eq.${partido.torneos.id}&select=jugador_id,pareja_id,titular,parejas(nombre)`,
    token
  );
  const miembros = ((await rm.json().catch(() => [])) as {
    jugador_id: string; pareja_id: string; titular: boolean; parejas: { nombre: string } | null;
  }[]);
  const ladoDe = (titular: string) => {
    const pareja = miembros.find((m) => m.jugador_id === titular)?.pareja_id;
    return pareja ? miembros.filter((m) => m.pareja_id === pareja).map((m) => m.jugador_id) : [titular];
  };
  const nombrePareja = (titular: string) => miembros.find((m) => m.jugador_id === titular)?.parejas?.nombre ?? null;
  const ladoA = ladoDe(partido.jugador_a_id);
  const ladoB = ladoDe(partido.jugador_b_id);
  const ids = [...ladoA, ...ladoB];

  const ryo = await sb(`/rest/v1/jugadores?user_id=eq.${usuario.id}&select=id,nombre`, token);
  const yo = ((await ryo.json().catch(() => [])) as { id: string; nombre: string }[])[0];
  const soyJugador = !!yo && ids.includes(yo.id);
  if (!soyJugador && partido.torneos.creado_por !== usuario.id) return Response.json({ error: "No puedes avisar de este partido." }, { status: 403 });

  const destinos = ids.filter((id) => id !== yo?.id);
  const rj = await sbAdmin(`/rest/v1/jugadores?id=in.(${ids.join(",")})&select=id,nombre,correo,correo_rebotado`);
  const jugadores = new Map(((await rj.json().catch(() => [])) as Fila[]).map((j) => [j.id, j]));
  const sets = [...partido.sets_partido].sort((a, b) => a.numero_set - b.numero_set);
  const marcador = sets.map((s) => `${s.juegos_a}-${s.juegos_b}`).join(" ");
  const sitio = urlSitio(request);
  const quien = yo && soyJugador ? yo.nombre : "El organizador";

  // Aseguramos que existan las preferencias de cada destinatario (por defecto: activadas) y las leemos.
  await sbAdmin("/rest/v1/preferencias_avisos", {
    method: "POST",
    headers: { Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify(destinos.map((id) => ({ jugador_id: id }))),
  });
  const rpr = await sbAdmin(`/rest/v1/preferencias_avisos?jugador_id=in.(${destinos.join(",")})&select=jugador_id,resultados,baja_token`);
  const prefs = new Map(((await rpr.json().catch(() => [])) as { jugador_id: string; resultados: boolean; baja_token: string }[]).map((x) => [x.jugador_id, x]));

  let enviados = 0;
  for (const id of destinos) {
    const j = jugadores.get(id);
    const pr = prefs.get(id);
    if (!j || !pr || !pr.resultados) continue;
    if (!(await reservarAviso("resultado", partido.id, id))) continue; // un solo aviso por partido
    const jugadorA = nombrePareja(partido.jugador_a_id) ?? jugadores.get(partido.jugador_a_id)?.nombre ?? "—";
    const jugadorB = nombrePareja(partido.jugador_b_id) ?? jugadores.get(partido.jugador_b_id)?.nombre ?? "—";
    // Notificación en el móvil (si la tiene activada).
    const notificados = await enviarPushAJugadores([id], {
      titulo: partido.torneos.nombre,
      cuerpo: `${quien} ha apuntado el resultado: ${jugadorA} ${marcador} ${jugadorB}. Revísalo y corrígelo si no es correcto.`,
      url: `/torneos/${partido.torneos.id}`,
      etiqueta: `resultado-${partido.id}`,
    }).catch(() => 0);
    if (j.correo_rebotado || j.correo.endsWith("@rondia.invalid")) continue;
    const linkBaja = urlBaja(sitio, pr.baja_token);
    const c = correoResultado({
      nombre: j.nombre, torneo: partido.torneos.nombre, quien,
      jugadorA,
      jugadorB,
      marcador, urlTorneo: `${sitio}/torneos/${partido.torneos.id}`, urlLogo: `${sitio}/logo-email.png`, urlBaja: linkBaja,
    });
    const r = await enviarCorreo({ para: j.correo, asunto: c.asunto, html: c.html, texto: c.texto, urlBaja: linkBaja });
    if (r.ok) enviados++;
    else if (!notificados) await liberarAviso("resultado", partido.id, id);
  }
  return Response.json({ enviados });
}
