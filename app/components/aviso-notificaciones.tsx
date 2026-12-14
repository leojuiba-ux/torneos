"use client";

import { useState } from "react";
import { usePush } from "@/lib/push";
import { useInstalacion } from "@/lib/instalar";
import { IconoApp } from "./instalar-app";

const CLAVE = "rondia-aviso-notificaciones-cerrado";

// Tarjeta encima de «Mis torneos» que, con la app ya instalada, invita a activar las notificaciones.
// Al cerrarla no vuelve a salir (se pueden activar siempre desde Perfil → Avisos).
export default function AvisoNotificaciones() {
  const instalacion = useInstalacion();
  const { estado, ocupado, error, activar } = usePush();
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

  if (cerrado || instalacion !== "app" || estado !== "apagadas") return null;

  return (
    <div className="mx-auto w-full max-w-2xl lg:max-w-6xl px-6 pt-6">
      <div className="hero flex items-center gap-3 p-3.5">
        <IconoApp tam={44} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="font-display text-lg font-bold uppercase leading-tight">Activa los avisos</span>
          <span className="text-[13px] leading-snug text-arena/80">
            {error || "Que no se te pase ningún partido: plazos y resultados en tu pantalla."}
          </span>
        </div>
        <button type="button" onClick={activar} disabled={ocupado} className="rounded-[10px] bg-lima px-3 py-2 font-display text-base font-bold uppercase text-bosque">
          {ocupado ? "…" : "Activar"}
        </button>
        <button type="button" onClick={cerrar} aria-label="Cerrar aviso" className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-arena/70 hover:text-arena">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
