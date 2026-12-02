"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";

export default function BuscarPage() {
  const { user, loading } = useUser();
  const [alias, setAlias] = useState("");
  const [resultado, setResultado] = useState<"nada" | { alias: string; nombre: string } | null>(null);
  const [buscando, setBuscando] = useState(false);

  async function buscar(e: React.FormEvent) {
    e.preventDefault();
    setBuscando(true);
    const { data } = await supabase.rpc("buscar_alias", { p_alias: alias });
    setBuscando(false);
    setResultado(data ? (data as { alias: string; nombre: string }) : "nada");
  }

  if (loading) return <main className="mx-auto max-w-2xl p-6">Cargando…</main>;
  if (!user)
    return (
      <main className="mx-auto max-w-2xl p-6">
        <p className="mb-4">Entra para buscar jugadores.</p>
        <Link href="/login" className="btn-primario">Entrar</Link>
      </main>
    );

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 p-6">
      <Link href="/" className="enlace-volver">← Volver</Link>
      <h1 className="titulo-1">Buscar jugador</h1>
      <form onSubmit={buscar} className="flex flex-col gap-4">
        <label className="etiqueta">
          Alias del jugador
          <input
            required
            maxLength={21}
            pattern="@?[A-Za-z0-9_]{3,20}"
            title="Un alias: de 3 a 20 letras sin tilde, números o _"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="@pedro_r"
            value={alias}
            onChange={(e) => {
              setAlias(e.target.value);
              setResultado(null);
            }}
            className="campo"
          />
          <span className="text-xs font-normal text-suave">
            Escribe el alias exacto, por ejemplo @pedro_r. No se puede buscar por nombre.
          </span>
        </label>
        <button disabled={buscando} className="btn-primario">{buscando ? "Buscando…" : "Buscar"}</button>
      </form>

      {resultado && resultado !== "nada" && (
        <Link href={`/u/${resultado.alias}`} className="tarjeta flex items-center justify-between gap-2 hover:bg-white/60">
          <span className="flex flex-col gap-0.5">
            <span className="text-base font-semibold">{resultado.nombre}</span>
            <span className="text-[13px] text-suave">@{resultado.alias}</span>
          </span>
          <span className="text-sm font-semibold text-bosque">Ver perfil →</span>
        </Link>
      )}
      {resultado === "nada" && (
        <div className="tarjeta flex flex-col gap-1.5">
          <h2 className="titulo-3">Sin resultados</h2>
          <p className="text-sm leading-relaxed text-suave">
            No hemos encontrado a nadie con ese alias. Comprueba que lo has escrito bien.
          </p>
        </div>
      )}
    </main>
  );
}
