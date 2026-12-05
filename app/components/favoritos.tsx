"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";

// Estrella en el perfil de otra persona: añadir o quitar de tus favoritos.
export function BotonFavorito({ jugadorId, nombre }: { jugadorId: string; nombre: string }) {
  const { user } = useUser();
  const [es, setEs] = useState<boolean | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    supabase.rpc("es_favorito", { p_jugador: jugadorId }).then(({ data }) => setEs(data === true));
  }, [user, jugadorId]);

  // Solo con sesión iniciada (el perfil público por enlace lo puede ver cualquiera).
  if (!user || es === null) return null;

  async function alternar() {
    setOcupado(true);
    setError("");
    const { error } = es
      ? await supabase.rpc("quitar_favorito", { p_jugador: jugadorId })
      : await supabase.rpc("anadir_favorito", { p_jugador: jugadorId });
    setOcupado(false);
    if (error) {
      setError(error.message);
      return;
    }
    setEs(!es);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={alternar}
        disabled={ocupado}
        aria-pressed={es}
        aria-label={es ? `Quitar a ${nombre} de tus favoritos` : `Añadir a ${nombre} a tus favoritos`}
        className={`flex items-center justify-center gap-2 self-start rounded-[10px] border-2 border-lima px-4 py-2.5 font-semibold text-bosque ${
          es ? "bg-lima" : "bg-white/50 hover:bg-[#F4FBD3]"
        }`}
      >
        <span aria-hidden>{es ? "★" : "☆"}</span>
        {es ? "En tus favoritos" : "Añadir a favoritos"}
      </button>
      {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
    </div>
  );
}

type Favorito = { id: string; nombre: string; alias: string | null };

// Tarjeta de Mi perfil con la lista de favoritos.
export function MisFavoritos() {
  const [lista, setLista] = useState<Favorito[] | null>(null);
  const [error, setError] = useState("");

  async function cargar() {
    const { data } = await supabase.rpc("mis_favoritos");
    setLista((data ?? []) as Favorito[]);
  }
  useEffect(() => {
    cargar();
  }, []);

  async function quitar(id: string) {
    setError("");
    const { error } = await supabase.rpc("quitar_favorito", { p_jugador: id });
    if (error) setError(error.message);
    else cargar();
  }

  if (lista === null) return null;

  return (
    <section className="tarjeta flex flex-col gap-2.5">
      <h2 className="titulo-2">Mis favoritos</h2>
      {lista.length === 0 ? (
        <p className="text-sm leading-relaxed text-suave">
          Todavía no tienes favoritos. Abre el perfil de un jugador y pulsa «Añadir a favoritos»: después te lo
          sugeriremos al añadir jugadores a un torneo.
        </p>
      ) : (
        lista.map((f) => (
          <div key={f.id} className="flex items-center justify-between gap-3">
            <Link href={`/jugador/${f.id}`} className="flex min-w-0 items-center gap-2 hover:underline">
              <span className="text-arcilla" aria-hidden>★</span>
              <span className="truncate font-semibold">{f.nombre}</span>
              {f.alias && <span className="text-sm text-suave">@{f.alias}</span>}
            </Link>
            <button
              type="button"
              onClick={() => quitar(f.id)}
              aria-label={`Quitar a ${f.nombre} de tus favoritos`}
              className="shrink-0 text-sm font-semibold text-arcilla-oscura underline"
            >
              Quitar
            </button>
          </div>
        ))
      )}
      {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
      <p className="text-[13px] text-suave">Solo ves a quien tiene el perfil visible para ti.</p>
    </section>
  );
}
