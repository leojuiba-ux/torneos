"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import PuertaUbicacion from "./puerta-ubicacion";
import { registrarAceptacion } from "@/lib/politica";
import { VERSION_POLITICA, type Perfil } from "@/lib/perfil";

// Mientras alguien con sesión no haya aceptado la política de privacidad, en vez de la página
// que pidió se le muestra esta pantalla. La política en sí sí se puede leer.
export default function PuertaPolitica({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const pathname = usePathname();
  const [aceptada, setAceptada] = useState<boolean | null>(null);
  const [marcada, setMarcada] = useState(false);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!user) {
      setAceptada(null);
      return;
    }
    let vigente = true;
    (async () => {
      await registrarAceptacion(); // por si acaba de marcar la casilla al pedir el código
      const { data } = await supabase.rpc("ver_mi_perfil");
      if (vigente) setAceptada((data as Perfil | null)?.politica_aceptada ?? true);
    })();
    return () => {
      vigente = false;
    };
  }, [user, pathname]);

  async function aceptar() {
    setGuardando(true);
    setError("");
    const { error } = await supabase.rpc("aceptar_politica", { p_version: VERSION_POLITICA });
    setGuardando(false);
    if (error) setError(error.message);
    else setAceptada(true);
  }

  async function cerrarSesion() {
    await supabase.auth.signOut({ scope: "local" });
    window.location.href = "/";
  }

  if (!user || aceptada !== false || pathname === "/politica") return <PuertaUbicacion>{children}</PuertaUbicacion>;

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1 className="titulo-1">Antes de seguir</h1>
      <p className="leading-relaxed text-suave">
        Para usar Rondia necesitas aceptar la política de privacidad. Tu perfil es privado por defecto y puedes
        cambiarlo cuando quieras.
      </p>
      <div className="tarjeta flex flex-col gap-3">
        <label className="flex items-start gap-2.5 text-sm leading-relaxed">
          <input
            type="checkbox"
            checked={marcada}
            onChange={(e) => setMarcada(e.target.checked)}
            className="mt-1 h-5 w-5 flex-none accent-[#14532D]"
          />
          <span>
            He leído y acepto la{" "}
            <Link href="/politica" className="font-semibold text-bosque underline">
              política de privacidad
            </Link>{" "}
            y tengo 14 años o más (o mi madre, padre o tutor ha autorizado mi cuenta).
          </span>
        </label>
        <button type="button" disabled={!marcada || guardando} onClick={aceptar} className="btn-primario">
          {guardando ? "Guardando…" : "Aceptar y continuar"}
        </button>
        {error && <p className="caja-aviso text-sm">{error}</p>}
        <p className="text-xs text-suave">Para tener cuenta hay que tener 14 años. Con menos, hace falta autorización previa de tu madre, padre o tutor (info@gorondia.com).</p>
      </div>
      <button type="button" onClick={cerrarSesion} className="self-start text-sm font-semibold text-suave underline">
        No acepto, cerrar sesión
      </button>
    </main>
  );
}
