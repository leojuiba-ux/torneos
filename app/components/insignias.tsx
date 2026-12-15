"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { insigniaPorSlug, type InsigniaGanada } from "@/lib/insignias";

export function cargarInsignias(jugadorId: string) {
  return supabase.rpc("insignias_de", { p_jugador: jugadorId }).then(({ data }) => (data ?? []) as InsigniaGanada[]);
}

export function Chip({ slug, apagada }: { slug: string; apagada?: boolean }) {
  const i = insigniaPorSlug(slug);
  if (!i) return null;
  return (
    <span
      title={`${i.nombre}: ${i.texto}`}
      className={`inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-bosque bg-white px-3 py-1 text-[13px] font-semibold text-bosque ${apagada ? "opacity-45" : ""}`}
    >
      <span aria-hidden="true">{i.icono}</span>
      {i.nombre}
    </span>
  );
}

// Insignias en un perfil. Quien lo mira solo ve las que su dueño ha dejado visibles; el dueño ve todas (las ocultas, apagadas).
export function InsigniasDe({ jugadorId, esYo }: { jugadorId: string; esYo?: boolean }) {
  const [lista, setLista] = useState<InsigniaGanada[] | null>(null);
  useEffect(() => {
    cargarInsignias(jugadorId).then(setLista);
  }, [jugadorId]);

  if (!lista || (lista.length === 0 && !esYo)) return null;
  return (
    <section className="tarjeta flex flex-col gap-3 lg:col-span-2">
      <h2 className="titulo-2">{esYo ? "Mis insignias" : "Sus insignias"}</h2>
      {lista.length === 0 ? (
        <p className="text-sm text-suave">Todavía no tienes ninguna. Juega y organiza para conseguirlas.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {lista.map((i) => (
            <Chip key={i.slug} slug={i.slug} apagada={!i.visible} />
          ))}
        </div>
      )}
      {esYo && (
        <Link href="/perfil/insignias" className="text-sm font-semibold text-bosque underline">
          Ver todas y elegir cuáles se muestran
        </Link>
      )}
    </section>
  );
}
