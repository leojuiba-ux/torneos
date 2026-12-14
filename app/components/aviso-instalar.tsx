"use client";

import { useState } from "react";
import Link from "next/link";
import { instalar, useInstalacion } from "@/lib/instalar";
import { IconoApp } from "./instalar-app";

const CLAVE = "rondia-aviso-instalar-cerrado";

// Tarjeta discreta encima de «Mis torneos» que invita a instalar la app en el móvil.
// Solo sale si el móvil permite instalarla y no está ya instalada. Al cerrarla no vuelve a salir.
export default function AvisoInstalar() {
  const estado = useInstalacion();
  // En el servidor y al hidratar «estado» es null y no se pinta nada, así que leer aquí localStorage es seguro.
  const [cerrado, setCerrado] = useState(() => {
    try {
      return typeof window === "undefined" || localStorage.getItem(CLAVE) === "1";
    } catch {
      return false;
    }
  });

  function cerrar() {
    setCerrado(true);
    try {
      localStorage.setItem(CLAVE, "1");
    } catch {}
  }

  if (cerrado || (estado !== "boton" && estado !== "ios")) return null;

  return (
    <div className="mx-auto w-full max-w-2xl lg:max-w-6xl px-6 pt-6">
      <div className="hero flex items-center gap-3 p-3.5">
        <IconoApp tam={44} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="font-display text-lg font-bold uppercase leading-tight">Instala Rondia</span>
          <span className="text-[13px] leading-snug text-arena/80">Tus torneos a un toque, como una app más.</span>
        </div>
        {estado === "boton" ? (
          <button type="button" onClick={() => instalar()} className="rounded-[10px] bg-lima px-3 py-2 font-display text-base font-bold uppercase text-bosque">
            Instalar
          </button>
        ) : (
          <Link href="/ajustes/instalar" className="rounded-[10px] bg-lima px-3 py-2 font-display text-base font-bold uppercase text-bosque">
            Cómo
          </Link>
        )}
        <button type="button" onClick={cerrar} aria-label="Cerrar aviso" className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-arena/70 hover:text-arena">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
