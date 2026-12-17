"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import { RolCuenta } from "@/app/components/rol-cuenta";
import BotonPlanesClub from "@/app/components/boton-planes-club";
import { InterruptorLanzamiento } from "@/app/components/lanzamiento";
import Avatar from "@/app/components/avatar";
import EditorFoto from "@/app/components/editor-foto";
import { VERSION_POLITICA, type Perfil } from "@/lib/perfil";
import Cargando from "@/app/components/cargando";

const botonFoto =
  "rounded-[10px] border-[1.5px] border-white/70 bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-white/30 active:bg-white/40";

const OPCIONES = [
  { href: "/perfil/estadisticas", texto: "Estadísticas" },
  { href: "/perfil/insignias", texto: "Insignias" },
  { href: "/perfil/cuenta", texto: "Datos de la cuenta" },
  { href: "/perfil/privacidad", texto: "Privacidad" },
  { href: "/perfil/avisos", texto: "Avisos y notificaciones" },
];

async function cerrarSesion() {
  await supabase.auth.signOut({ scope: "local" });
  window.location.href = "/";
}

export default function MiPerfilPage() {
  const { user, loading } = useUser();
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [acepto, setAcepto] = useState(false);
  const [error, setError] = useState("");
  const [archivo, setArchivo] = useState<File | null>(null);
  const entrada = useRef<HTMLInputElement>(null);

  async function cargar() {
    const p = await supabase.rpc("ver_mi_perfil");
    setPerfil(p.data as Perfil);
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

  function elegir(f: File | undefined) {
    setError("");
    if (!f) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(f.type)) return setError("La foto debe ser PNG, JPG o WebP.");
    if (f.size > 10 * 1024 * 1024) return setError("La imagen pesa demasiado (máximo 10 MB).");
    setArchivo(f);
  }

  async function subir(blob: Blob, ext: string) {
    if (!user) return;
    const ruta = `${user.id}/${crypto.randomUUID()}.${ext}`;
    const { error: e1 } = await supabase.storage.from("avatares").upload(ruta, blob, { contentType: blob.type });
    if (e1) throw new Error("No se ha podido subir la foto: " + e1.message);
    const url = supabase.storage.from("avatares").getPublicUrl(ruta).data.publicUrl;
    const { error: e2 } = await supabase.rpc("cambiar_foto", { p_url: url });
    if (e2) throw new Error(e2.message);
    // Borra la foto anterior (si era nuestra) para no acumular archivos.
    const antes = perfil?.foto_url?.split("/avatares/")[1];
    if (antes) await supabase.storage.from("avatares").remove([antes]);
    setArchivo(null);
    cargar();
  }

  async function quitarFoto() {
    setError("");
    const { error } = await supabase.rpc("cambiar_foto", { p_url: null });
    if (error) return setError(error.message);
    const antes = perfil?.foto_url?.split("/avatares/")[1];
    if (antes) await supabase.storage.from("avatares").remove([antes]);
    cargar();
  }

  if (loading) return <Cargando />;
  if (!user)
    return (
      <main className="mx-auto max-w-2xl lg:max-w-5xl p-6">
        <p className="mb-4">Entra para ver tu perfil.</p>
        <Link href="/login" className="btn-primario">Entrar</Link>
      </main>
    );
  if (!perfil) return <Cargando />;

  const desde = perfil.miembro_desde
    ? new Date(perfil.miembro_desde).toLocaleDateString("es-ES", { month: "long", year: "numeric" })
    : "";

  return (
    <main className="mx-auto flex max-w-2xl lg:max-w-5xl flex-col gap-4 p-6">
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
          <button type="button" disabled={!acepto} onClick={aceptarPolitica} className="btn-verde self-start">Aceptar</button>
        </div>
      )}

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
      <section className="hero flex flex-col items-center gap-3 text-center">
        <Avatar url={perfil.foto_url} nombre={perfil.nombre} tam={112} />
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => entrada.current?.click()} className={botonFoto}>
            {perfil.foto_url ? "Cambiar foto" : "Añadir foto"}
          </button>
          {perfil.foto_url && (
            <button type="button" onClick={quitarFoto} className={botonFoto}>Quitar</button>
          )}
          <input ref={entrada} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { elegir(e.target.files?.[0]); e.target.value = ""; }} />
        </div>
        <div>
          <h1 className="titulo-hero">{perfil.nombre}</h1>
          {perfil.alias && <p className="mt-1 text-sm font-semibold text-lima">@{perfil.alias}</p>}
          <p className="mt-1 break-all text-sm text-[#E8EFD8]">{user.email}</p>
          {desde && <p className="mt-1 text-[13px] text-[#E8EFD8]">Jugando desde {desde}</p>}
        </div>
        {error && <p className="caja-aviso text-sm text-tinta">{error}</p>}
      </section>

      <div className="flex flex-col gap-4">
      <RolCuenta />
      <InterruptorLanzamiento />
      <BotonPlanesClub />

      <nav aria-label="Tu cuenta" className="tarjeta flex flex-col divide-y !py-1">
        {OPCIONES.map((o) => (
          <Link key={o.href} href={o.href} className="flex items-center justify-between gap-3 py-3.5 font-semibold text-bosque">
            {o.texto}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-suave" aria-hidden="true">
              <path d="M9 6l6 6-6 6" />
            </svg>
          </Link>
        ))}
      </nav>

      <button type="button" onClick={cerrarSesion} className="btn-peligro self-center">Cerrar sesión</button>
      </div>
      </div>

      {archivo && <EditorFoto archivo={archivo} alCancelar={() => setArchivo(null)} alGuardar={subir} />}
    </main>
  );
}
