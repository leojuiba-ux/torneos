"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import FormularioUbicacion, { VentajasUbicacion } from "./formulario-ubicacion";

// La primera vez que alguien entra se le pregunta su provincia. Puede decir «Ahora no» y no se repite.
export default function PuertaUbicacion({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const pathname = usePathname();
  const [falta, setFalta] = useState(false);

  useEffect(() => {
    if (!user) return setFalta(false);
    let vigente = true;
    (async () => {
      const { data: id } = await supabase.rpc("mi_jugador_id");
      if (!id) return;
      const { data, error } = await supabase.from("ubicacion_jugador").select("jugador_id").eq("jugador_id", id).maybeSingle();
      // Si algo falla (o la base de datos aún no está actualizada) no se bloquea a nadie.
      if (vigente) setFalta(!error && !data);
    })();
    return () => {
      vigente = false;
    };
  }, [user]);

  async function ahoraNo() {
    await supabase.rpc("guardar_ubicacion", { p_provincia: null });
    setFalta(false);
  }

  if (!user || !falta || ["/politica", "/terminos", "/cookies", "/aviso-legal"].includes(pathname)) return <>{children}</>;

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-6">
      <div className="hero flex flex-col gap-2 p-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-lima">Último paso</p>
        <h1 className="titulo-hero">¿Dónde juegas?</h1>
        <p className="text-sm leading-relaxed">Dinos tu provincia y te enseñamos torneos cerca de ti.</p>
      </div>
      <div className="tarjeta"><VentajasUbicacion /></div>
      <FormularioUbicacion textoGuardar="Guardar y seguir" alGuardar={() => setFalta(false)} />
      <button type="button" onClick={ahoraNo} className="self-center text-sm font-semibold text-suave underline">Ahora no</button>
    </main>
  );
}
