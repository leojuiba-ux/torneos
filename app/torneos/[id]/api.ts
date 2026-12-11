// Llamadas a las rutas /api de Rondia desde la página del torneo.
import { supabase } from "@/lib/supabase";

// POST a una ruta /api con la sesión del usuario. Nunca lanza: si algo falla, devuelve { error }.
export async function llamarApi<T extends object>(ruta: string, cuerpo: object): Promise<T & { error?: string }> {
  try {
    const { data } = await supabase.auth.getSession();
    const res = await fetch(ruta, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
      body: JSON.stringify(cuerpo),
    });
    return (await res.json().catch(() => ({ error: "Respuesta no válida del servidor." }))) as T & { error?: string };
  } catch {
    return { error: "No hay conexión. Inténtalo de nuevo." } as T & { error?: string };
  }
}

export function invitar(torneoId: string, nombre: string, correo: string, reenviar: boolean, jugadorId?: string) {
  return llamarApi<{ aviso?: string; enviado?: boolean }>(
    "/api/invitar",
    jugadorId ? { torneoId, jugadorId } : { torneoId, nombre, correo, reenviar }
  );
}

// Avisa al rival por correo y notificación. Es un extra: nunca debe estropear el guardado del resultado.
export async function avisarResultado(partidoId: string) {
  await llamarApi("/api/avisar-resultado", { partidoId });
}
