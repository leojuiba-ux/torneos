import { supabase } from "@/lib/supabase";
import { VERSION_POLITICA } from "@/lib/perfil";

export const CLAVE_POLITICA = "rondia_politica_ok";

// Si la persona marcó la casilla antes de pedir el código, registramos la aceptación en cuanto ya ha entrado
// (también cuando entra pulsando el enlace del correo, que recarga la página).
export async function registrarAceptacion() {
  try {
    if (localStorage.getItem(CLAVE_POLITICA)) {
      const { error } = await supabase.rpc("aceptar_politica", { p_version: VERSION_POLITICA });
      if (!error) localStorage.removeItem(CLAVE_POLITICA);
    }
  } catch {}
}
