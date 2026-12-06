"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import PerfilVista from "@/app/components/perfil-vista";
import { MisFavoritos } from "@/app/components/favoritos";
import { RolCuenta } from "@/app/components/rol-cuenta";
import { VERSION_POLITICA, type Nivel, type Perfil } from "@/lib/perfil";

export default function MiPerfilPage() {
  const { user, loading } = useUser();
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [nivelPerfil, setNivelPerfil] = useState<Nivel>("yo");
  const [acepto, setAcepto] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [error, setError] = useState("");

  async function cargar() {
    const [p, pr] = await Promise.all([
      supabase.rpc("ver_mi_perfil"),
      supabase.from("privacidad_jugador").select("perfil").maybeSingle(),
    ]);
    setPerfil(p.data as Perfil);
    setNivelPerfil(((pr.data as { perfil: Nivel } | null)?.perfil ?? "yo") as Nivel);
  }

  useEffect(() => {
    if (user) cargar();
  }, [user]);

  async function aceptarPolitica() {
    setError("");
    const { error } = await supabase.rpc("aceptar_politica", { p_version: VERSION_POLITICA });
    if (error) setError(error.message);
    else cargar();
  }

  if (loading) return <main className="mx-auto max-w-2xl p-6">Cargando…</main>;
  if (!user)
    return (
      <main className="mx-auto max-w-2xl p-6">
        <p className="mb-4">Entra para ver tu perfil.</p>
        <Link href="/login" className="btn-primario">Entrar</Link>
      </main>
    );
  if (!perfil) return <main className="mx-auto max-w-2xl p-6">Cargando…</main>;

  const enlace = perfil.alias ? `${window.location.origin}/u/${perfil.alias}` : "";
  const puedeCompartir = !!perfil.alias && nivelPerfil === "publico";

  async function copiar() {
    await navigator.clipboard.writeText(enlace);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 p-6">
      <Link href="/" className="enlace-volver">← Mis torneos</Link>
      <RolCuenta />

      {perfil.politica_aceptada === false && (
        <div className="tarjeta flex flex-col gap-2.5 bg-[#FBF1E3]">
          <h2 className="titulo-3">Falta un paso</h2>
          <label className="flex items-start gap-2.5 text-sm leading-relaxed">
            <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} className="mt-1 h-5 w-5 accent-[#14532D]" />
            <span>
              He leído y acepto la{" "}
              <Link href="/politica" className="font-semibold text-bosque underline">política de privacidad</Link>.
            </span>
          </label>
          <button type="button" disabled={!acepto} onClick={aceptarPolitica} className="btn-verde self-start">
            Aceptar
          </button>
          {error && <p className="caja-aviso text-sm">{error}</p>}
        </div>
      )}

      <PerfilVista perfil={perfil} />

      <MisFavoritos />

      <div className="tarjeta flex flex-col gap-2.5">
        <h2 className="titulo-3">Compartir mi perfil</h2>
        {puedeCompartir ? (
          <>
            <div className="rounded-[10px] border border-campo bg-arena p-3 text-[15px] font-semibold text-bosque">
              {enlace.replace(/^https?:\/\//, "")}
            </div>
            <button type="button" onClick={copiar} className="btn-secundario self-start">
              {copiado ? "Copiado ✓" : "Copiar enlace"}
            </button>
            <p className="text-[13px] leading-relaxed text-suave">
              Cualquiera con este enlace verá lo que hayas puesto en «Cualquiera» en Privacidad.
            </p>
          </>
        ) : (
          <>
            <p className="text-[13px] leading-relaxed text-suave">
              Pon tu perfil en público y elige un alias para poder compartirlo.
            </p>
            <Link href="/perfil/privacidad" className="btn-secundario self-start">Ir a Privacidad</Link>
          </>
        )}
      </div>

      <Link href="/perfil/privacidad" className="btn-verde">Privacidad</Link>
      <Link href="/perfil/avisos" className="btn-verde">Avisos por correo</Link>
      <Link href="/perfil/cuenta" className="btn-verde">Mi cuenta</Link>
      <p className="text-xs text-suave">Solo tú ves esta pantalla completa. Tu correo no aparece en ningún sitio.</p>
    </main>
  );
}
