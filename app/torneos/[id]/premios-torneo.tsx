"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { AvisoPremios, Copa, EditorPremios, ListaPremios } from "@/app/components/premios";
import { limpiarPremios, type Premio } from "@/lib/premios";
import type { Torneo } from "./tipos";

type Nombres = Partial<Record<1 | 2 | 3, string>>;

// Banda del campeón, con su premio, cuando el torneo ha terminado.
export function Campeon({ nombre, premio }: { nombre: string; premio?: string }) {
  return (
    <div className="mb-6 flex items-center gap-4 rounded-[14px] bg-lima p-5 text-bosque">
      <Copa className="h-12 w-12 shrink-0" />
      <div className="min-w-0 break-words">
        <p className="text-xs font-semibold uppercase tracking-widest">Campeón</p>
        <p className="font-display text-[32px] font-bold uppercase leading-none">{nombre}</p>
        {premio && <p className="mt-1.5 text-sm font-semibold">Premio: {premio}</p>}
      </div>
    </div>
  );
}

// Tarjeta de premios de la página del torneo. El organizador puede cambiarlos hasta que termina.
export default function PremiosTorneo({ torneo, nombres, puedeEditar, alCambiar }: { torneo: Torneo; nombres?: Nombres; puedeEditar: boolean; alCambiar: () => void }) {
  const [edicion, setEdicion] = useState<Premio[] | null>(null);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const premios = torneo.premios ?? [];
  const conTercero = torneo.tipo === "liga" || torneo.tipo === "doble_liga" || torneo.tercer_puesto;
  if (!premios.length && !puedeEditar) return null;

  async function guardar() {
    setGuardando(true);
    setError("");
    const { error } = await supabase.from("torneos").update({ premios: limpiarPremios(edicion!, conTercero) }).eq("id", torneo.id);
    setGuardando(false);
    if (error) return setError("No se han podido guardar los premios.");
    setEdicion(null);
    alCambiar();
  }

  return (
    <section className="mb-8">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="titulo-2">Premios</h2>
        {puedeEditar && !edicion && (
          <button type="button" onClick={() => setEdicion(premios)} className="btn-secundario">{premios.length ? "Editar" : "Añadir"}</button>
        )}
      </div>
      <div className="tarjeta flex flex-col gap-3">
        {edicion ? (
          <>
            <EditorPremios premios={edicion} cambiar={setEdicion} conTercero={conTercero} />
            <div className="flex gap-2">
              <button type="button" onClick={guardar} disabled={guardando} className="btn-verde">{guardando ? "Guardando…" : "Guardar"}</button>
              <button type="button" onClick={() => setEdicion(null)} className="btn-secundario">Cancelar</button>
            </div>
            {error && <p className="caja-aviso text-sm">{error}</p>}
          </>
        ) : premios.length ? (
          <>
            <ListaPremios premios={premios} nombres={nombres} />
            <AvisoPremios />
          </>
        ) : (
          <p className="text-sm text-suave">
            <span className="pildora mr-1.5 bg-lima font-semibold text-bosque">Recomendado</span>
            Un premio anima a la gente a jugar sus partidos.
          </p>
        )}
      </div>
    </section>
  );
}
