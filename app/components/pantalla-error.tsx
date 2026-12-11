"use client";

import { useEffect } from "react";
import { Pelota } from "./cargando";

// Página propia para cuando algo falla (la usan app/error.tsx y app/global-error.tsx).
export default function PantallaError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const sinConexion = typeof navigator !== "undefined" && !navigator.onLine;

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-5 p-6">
      <div className="hero relative flex flex-col items-center gap-3 overflow-hidden px-5 pb-6 pt-7 text-center">
        <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-[3px] bg-arena/20" />
        <div aria-hidden="true" className="absolute inset-y-0 left-1/2 w-[3px] bg-arena/10" />
        <div className="relative rotate-12">
          <Pelota tam={88} />
        </div>
        <span className="relative text-xs font-semibold uppercase tracking-[0.1em] text-lima">
          {sinConexion ? "Sin conexión" : "Pelota a la red"}
        </span>
      </div>
      <h1 className="titulo-1 text-center">
        {sinConexion ? "Te has quedado sin conexión" : "Algo ha fallado en este punto"}
      </h1>
      <p className="text-center leading-relaxed text-suave">
        {sinConexion
          ? "Comprueba que tienes internet y vuelve a intentarlo. Tus datos están a salvo."
          : "No es culpa tuya. Vuelve a intentarlo; si sigue pasando, escríbenos a info@gorondia.com."}
      </p>
      <button type="button" onClick={() => retry()} className="btn-primario">
        Volver a intentarlo
      </button>
      {/* <a> y no <Link>: si la web ha fallado, una carga completa es lo más seguro. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a
        href="/"
        className="rounded-xl border-2 border-bosque py-2.5 text-center font-display text-lg font-bold uppercase tracking-wide text-bosque"
      >
        Ir a mis torneos
      </a>
    </main>
  );
}
