"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

// Ventanas de confirmación con el diseño de Rondia, en lugar de las grises del navegador (confirm()).
// Uso:  const confirmar = useConfirmar();
//       if (!(await confirmar({ titulo: "¿Quitar a Marta?", aceptar: "Quitar", peligro: true }))) return;

export type OpcionesConfirmar = {
  titulo: string;
  texto?: React.ReactNode;
  aceptar?: string;
  cancelar?: string;
  peligro?: boolean; // botón en color arcilla para acciones que borran o quitan algo
};

type Pendiente = OpcionesConfirmar & { responder: (si: boolean) => void };

const Contexto = createContext<((o: OpcionesConfirmar) => Promise<boolean>) | null>(null);

export function useConfirmar() {
  const confirmar = useContext(Contexto);
  if (!confirmar) throw new Error("useConfirmar necesita <ProveedorConfirmar> en el layout");
  return confirmar;
}

export function ProveedorConfirmar({ children }: { children: React.ReactNode }) {
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);

  const confirmar = useCallback(
    (o: OpcionesConfirmar) =>
      new Promise<boolean>((resolver) => {
        setPendiente({ ...o, responder: resolver });
      }),
    []
  );

  function cerrar(si: boolean) {
    pendiente?.responder(si);
    setPendiente(null);
  }

  return (
    <Contexto.Provider value={confirmar}>
      {children}
      {pendiente && <Ventana p={pendiente} alCerrar={cerrar} />}
    </Contexto.Provider>
  );
}

function Ventana({ p, alCerrar }: { p: Pendiente; alCerrar: (si: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  // showModal() bloquea el resto de la página, mueve el foco dentro y cierra con la tecla Esc.
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirmar-titulo"
      onCancel={(e) => {
        e.preventDefault();
        alCerrar(false);
      }}
      // Tocar fuera de la tarjeta equivale a «Cancelar».
      onClick={(e) => e.target === e.currentTarget && alCerrar(false)}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-[18px] bg-transparent p-0 backdrop:bg-tinta/55 backdrop:backdrop-blur-[2px]"
    >
      <div className="overflow-hidden rounded-[18px] bg-arena shadow-xl">
        <div className={`h-1.5 ${p.peligro ? "bg-arcilla" : "bg-lima"}`} aria-hidden="true" />
        <div className="flex flex-col gap-3 p-5">
          <h2 id="confirmar-titulo" className="titulo-2">{p.titulo}</h2>
          {p.texto && <div className="text-sm leading-relaxed text-suave">{p.texto}</div>}
          <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              autoFocus
              onClick={() => alCerrar(false)}
              className="rounded-xl border-2 border-bosque px-4 py-2.5 font-display text-lg font-bold uppercase tracking-wide text-bosque"
            >
              {p.cancelar ?? "Cancelar"}
            </button>
            <button
              type="button"
              onClick={() => alCerrar(true)}
              className={p.peligro ? "btn-primario" : "btn-verde"}
            >
              {p.aceptar ?? "Aceptar"}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
