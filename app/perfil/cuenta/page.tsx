"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import type { Perfil } from "@/lib/perfil";
import { useConfirmar } from "@/app/components/confirmar";
import Cargando from "@/app/components/cargando";
import { MisFavoritos } from "@/app/components/favoritos";
import CompartirPerfil from "@/app/components/compartir-perfil";

export default function CuentaPage() {
  const { user, loading } = useUser();
  const preguntar = useConfirmar();
  const [nombre, setNombre] = useState("");
  const [alias, setAlias] = useState("");
  const [cargado, setCargado] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [guardando, setGuardando] = useState(false);

  const [correoNuevo, setCorreoNuevo] = useState("");
  const [cambiando, setCambiando] = useState(false);
  const [avisoCorreo, setAvisoCorreo] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);

  const [confirmar, setConfirmar] = useState("");
  const [borrando, setBorrando] = useState(false);
  const [errorBorrar, setErrorBorrar] = useState("");

  useEffect(() => {
    if (!user) return;
    supabase.rpc("ver_mi_perfil").then(({ data }) => {
      const p = data as Perfil | null;
      setNombre(p?.nombre ?? "");
      setAlias(p?.alias ?? "");
      setCargado(true);
    });
  }, [user]);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setAviso(null);
    const n = await supabase.rpc("cambiar_nombre", { p_nombre: nombre });
    if (n.error) {
      setAviso({ tipo: "error", texto: n.error.message });
      setGuardando(false);
      return;
    }
    const a = await supabase.rpc("cambiar_alias", { p_alias: alias });
    setGuardando(false);
    setAviso(a.error ? { tipo: "error", texto: a.error.message } : { tipo: "ok", texto: "Guardado ✓" });
  }

  async function cambiarCorreo(e: React.FormEvent) {
    e.preventDefault();
    setCambiando(true);
    setAvisoCorreo(null);
    const correo = correoNuevo.trim().toLowerCase();
    const { error } = await supabase.auth.updateUser(
      { email: correo },
      { emailRedirectTo: `${window.location.origin}/perfil/cuenta` }
    );
    setCambiando(false);
    setAvisoCorreo(
      error
        ? { tipo: "error", texto: error.message }
        : {
            tipo: "ok",
            texto: `Te hemos enviado un enlace de confirmación a ${correo}. Púlsalo para terminar el cambio. Hasta entonces seguirás entrando con ${user?.email}.`,
          }
    );
  }

  async function cerrar(scope: "local" | "global") {
    await supabase.auth.signOut({ scope });
    window.location.href = "/";
  }

  async function borrar() {
    const si = await preguntar({
      titulo: "¿Borrar tu cuenta?",
      texto: "Se borrarán tu perfil y tus datos. No se puede deshacer.",
      aceptar: "Borrar cuenta",
      peligro: true,
    });
    if (!si) return;
    setBorrando(true);
    setErrorBorrar("");
    const { error } = await supabase.rpc("borrar_mi_cuenta");
    if (error) {
      setErrorBorrar(error.message);
      setBorrando(false);
      return;
    }
    await supabase.auth.signOut({ scope: "local" });
    window.location.href = "/";
  }

  if (loading) return <Cargando />;
  if (!user)
    return (
      <main className="mx-auto max-w-2xl lg:max-w-5xl p-6">
        <Link href="/login" className="btn-primario">Entrar</Link>
      </main>
    );

  const ayuda = "text-xs font-normal text-suave";

  return (
    <main className="mx-auto flex max-w-2xl lg:max-w-5xl flex-col gap-4 p-6">
      <Link href="/perfil" className="enlace-volver">Cuenta</Link>
      <h1 className="titulo-1">Mi cuenta</h1>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
      <div className="flex flex-col gap-4">
      <form onSubmit={guardar} className="flex flex-col gap-4">
        <label className="etiqueta">
          Nombre
          <input required maxLength={60} pattern=".*\S.*" title="Escribe tu nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} disabled={!cargado} className="campo" />
          <span className={ayuda}>Es el que ven tus compañeros de torneo.</span>
        </label>
        <label className="etiqueta">
          Alias (opcional)
          <input
            value={alias}
            maxLength={20}
            pattern="[a-z0-9_]{3,20}"
            title="De 3 a 20 caracteres: letras minúsculas sin tilde, números o _"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => setAlias(e.target.value.replace(/^@/, "").toLowerCase())}
            disabled={!cargado}
            className="campo"
          />
          <span className={ayuda}>
            De 3 a 20 caracteres: letras sin tilde, números o _. Será tu enlace: gorondia.com/u/{alias || "tu_alias"}
          </span>
        </label>
        <button disabled={guardando || !cargado} className="btn-primario">
          {guardando ? "Guardando…" : "Guardar"}
        </button>
        {aviso && (
          <p className={aviso.tipo === "error" ? "caja-aviso text-sm" : "text-sm font-semibold text-bosque"}>{aviso.texto}</p>
        )}
      </form>

      <form onSubmit={cambiarCorreo} className="tarjeta flex flex-col gap-2">
        <h2 className="titulo-3">Correo</h2>
        <span className="text-sm">{user.email}</span>
        <span className="text-[13px] leading-relaxed text-suave">
          Para cambiarlo te enviamos un enlace al correo nuevo. Hasta que lo confirmes, seguirás entrando con el actual.
        </span>
        <input
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          placeholder="nuevo@correo.com"
          value={correoNuevo}
          onChange={(e) => setCorreoNuevo(e.target.value)}
          className="campo"
        />
        <button disabled={cambiando} className="btn-secundario self-start">
          {cambiando ? "Enviando…" : "Cambiar correo"}
        </button>
        {avisoCorreo && (
          <p className={avisoCorreo.tipo === "error" ? "caja-aviso text-sm" : "text-sm font-semibold text-bosque"}>
            {avisoCorreo.texto}
          </p>
        )}
      </form>

      </div>
      <div className="flex flex-col gap-4">
      <MisFavoritos />
      <CompartirPerfil />

      <div className="tarjeta flex flex-col gap-2">
        <h2 className="titulo-3">Sesión</h2>
        <button type="button" onClick={() => cerrar("local")} className="btn-secundario self-start">Cerrar sesión</button>
        <button type="button" onClick={() => cerrar("global")} className="btn-secundario self-start">
          Cerrar sesión en todos mis dispositivos
        </button>
      </div>

      <div className="zona-peligro flex flex-col gap-2.5">
        <h2 className="titulo-3 !text-arcilla">Borrar mi cuenta</h2>
        <p className="text-sm leading-relaxed text-suave">
          Se borra tu acceso y tus datos personales. Tus partidos ya jugados se quedan en los torneos de los demás como
          «Jugador eliminado» para no romper sus clasificaciones. Tus partidos pendientes de ligas desaparecen; en las
          eliminatorias se conservan para no romper el cuadro, y el organizador los puede cerrar. Tu lista de
          favoritos se borra. No se puede deshacer.
        </p>
        <p className="text-sm leading-relaxed text-suave">
          Si organizas algún torneo, tendrás que borrarlo o cancelarlo antes.
        </p>
        <input placeholder="Escribe BORRAR para confirmar" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} className="campo" />
        <button
          type="button"
          disabled={borrando || confirmar.trim() !== "BORRAR"}
          onClick={borrar}
          className="btn-peligro self-start disabled:opacity-50"
        >
          {borrando ? "Borrando…" : "Borrar mi cuenta"}
        </button>
        {errorBorrar && <p className="caja-aviso text-sm">{errorBorrar}</p>}
      </div>
      </div>
      </div>
    </main>
  );
}
