"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import type { Nivel, Perfil } from "@/lib/perfil";

// Tarjeta para copiar el enlace público de tu perfil (solo si es público y tienes alias).
export default function CompartirPerfil() {
  const [alias, setAlias] = useState<string | null>(null);
  const [publico, setPublico] = useState(false);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    Promise.all([supabase.rpc("ver_mi_perfil"), supabase.from("privacidad_jugador").select("perfil").maybeSingle()]).then(([p, pr]) => {
      setAlias((p.data as Perfil | null)?.alias ?? null);
      setPublico(((pr.data as { perfil: Nivel } | null)?.perfil ?? "yo") === "publico");
    });
  }, []);

  const enlace = alias ? `${window.location.origin}/u/${alias}` : "";
  async function copiar() {
    await navigator.clipboard.writeText(enlace);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <div className="tarjeta flex flex-col gap-2.5">
      <h2 className="titulo-3">Compartir mi perfil</h2>
      {alias && publico ? (
        <>
          <div className="rounded-[10px] border border-campo bg-arena p-3 text-[15px] font-semibold text-bosque">{enlace.replace(/^https?:\/\//, "")}</div>
          <button type="button" onClick={copiar} className="btn-secundario self-start">{copiado ? "Copiado ✓" : "Copiar enlace"}</button>
          <p className="text-[13px] leading-relaxed text-suave">Cualquiera con este enlace verá lo que hayas puesto en «Cualquiera» en Privacidad.</p>
        </>
      ) : (
        <>
          <p className="text-[13px] leading-relaxed text-suave">Pon tu perfil en público y elige un alias para poder compartirlo.</p>
          <Link href="/perfil/privacidad" className="btn-secundario self-start">Ir a Privacidad</Link>
        </>
      )}
    </div>
  );
}
