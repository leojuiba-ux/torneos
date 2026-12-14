"use client";

import { MAX_ESPECIALES, NOMBRE_PUESTO, tituloPremio, type Premio } from "@/lib/premios";

const MEDALLA = { 1: "bg-lima text-bosque", 2: "bg-[#E4E4E0] text-tinta", 3: "bg-[#F1C9A5] text-tinta" } as const;
const EJEMPLO = { 1: "Trofeo y bote de pelotas", 2: "Medalla", 3: "Camiseta del club" } as const;

export function Copa({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M8 4h8v6a4 4 0 0 1-8 0V4ZM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 14v4M8 20h8" />
    </svg>
  );
}

function Insignia({ puesto }: { puesto: Premio["puesto"] }) {
  return (
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-lg font-bold ${puesto ? MEDALLA[puesto] : "bg-[#EFE5D6] text-bosque"}`} aria-hidden="true">
      {puesto ?? "★"}
    </span>
  );
}

// Casillas para escribir los premios (al crear el torneo y al editarlos).
export function EditorPremios({ premios, cambiar, conTercero }: { premios: Premio[]; cambiar: (p: Premio[]) => void; conTercero: boolean }) {
  const puestos = (conTercero ? [1, 2, 3] : [1, 2]) as (1 | 2 | 3)[];
  const especiales = premios.filter((p) => !p.puesto);
  const fijos = premios.filter((p) => p.puesto);
  const ponerPuesto = (puesto: 1 | 2 | 3, premio: string) =>
    cambiar([...fijos.filter((p) => p.puesto !== puesto), { puesto, titulo: null, premio }, ...especiales]);
  const ponerEspeciales = (lista: Premio[]) => cambiar([...fijos, ...lista]);

  return (
    <div className="flex flex-col gap-3">
      {puestos.map((n) => (
        <label key={n} className="flex items-center gap-2.5">
          <Insignia puesto={n} />
          <span className="etiqueta min-w-0 flex-1 !gap-1">
            {NOMBRE_PUESTO[n]}
            <input maxLength={80} value={fijos.find((p) => p.puesto === n)?.premio ?? ""} onChange={(e) => ponerPuesto(n, e.target.value)} placeholder={`Ej.: ${EJEMPLO[n]}`} className="campo w-full font-normal" />
          </span>
        </label>
      ))}
      {especiales.map((p, i) => {
        const poner = (c: Partial<Premio>) => ponerEspeciales(especiales.map((x, j) => (j === i ? { ...x, ...c } : x)));
        return (
          <div key={i} className="flex items-start gap-2.5">
            <Insignia puesto={null} />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <input maxLength={40} value={p.titulo ?? ""} onChange={(e) => poner({ titulo: e.target.value })} placeholder="Ej.: Mejor remontada" aria-label="Nombre del premio especial" className="campo w-full" />
              <input maxLength={80} value={p.premio} onChange={(e) => poner({ premio: e.target.value })} placeholder="Qué se lleva" aria-label="Premio" className="campo w-full" />
            </div>
            <button type="button" onClick={() => ponerEspeciales(especiales.filter((_, j) => j !== i))} aria-label="Quitar premio especial" className="cursor-pointer p-2 font-bold text-suave">✕</button>
          </div>
        );
      })}
      {especiales.length < MAX_ESPECIALES && (
        <button type="button" onClick={() => ponerEspeciales([...especiales, { puesto: null, titulo: "", premio: "" }])} className="btn-secundario self-start">
          + Premio especial
        </button>
      )}
    </div>
  );
}

// Lista de premios. «nombres» añade quién ha ganado cada puesto cuando el torneo termina.
export function ListaPremios({ premios, nombres }: { premios: Premio[]; nombres?: Partial<Record<1 | 2 | 3, string>> }) {
  return (
    <ul className="flex flex-col divide-y">
      {premios.map((p, i) => (
        <li key={i} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
          <Insignia puesto={p.puesto} />
          <span className="flex min-w-0 flex-col break-words">
            <span className="text-xs font-semibold uppercase tracking-widest text-suave">
              {tituloPremio(p)}
              {p.puesto && nombres?.[p.puesto] ? ` · ${nombres[p.puesto]}` : ""}
            </span>
            <span className="font-semibold">{p.premio}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function AvisoPremios() {
  return <p className="text-xs text-suave">Los premios los pone y entrega el organizador, no Rondia.</p>;
}
