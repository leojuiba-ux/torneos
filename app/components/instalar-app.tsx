"use client";

import { useState } from "react";
import { instalar, useInstalacion } from "@/lib/instalar";

// Pelota de Rondia sobre su cuadrado verde, igual que el icono de la app.
export function IconoApp({ tam = 64 }: { tam?: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 200 200" aria-hidden="true" className="flex-none drop-shadow-sm">
      <rect width="200" height="200" rx="46" fill="#14532D" stroke="#D9F24B" strokeOpacity=".35" strokeWidth="6" />
      <circle cx="100" cy="100" r="62" fill="#D9F24B" />
      <g fill="none" stroke="#14532D" strokeWidth="8" strokeLinecap="round">
        <path d="M 46 62 C 86 84 86 116 46 138" />
        <path d="M 154 62 C 114 84 114 116 154 138" />
      </g>
    </svg>
  );
}

function Compartir() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#14532D" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-label="Compartir" className="inline -mt-1">
      <path d="M12 3v12" />
      <path d="M7.5 7.5 12 3l4.5 4.5" />
      <path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" />
    </svg>
  );
}

function Pasos({ pasos }: { pasos: React.ReactNode[] }) {
  return (
    <ol className="flex flex-col gap-2.5">
      {pasos.map((p, i) => (
        <li key={i} className="tarjeta flex items-center gap-3">
          <span className="font-display text-2xl font-bold text-arcilla">{i + 1}</span>
          <span className="text-sm leading-relaxed">{p}</span>
        </li>
      ))}
    </ol>
  );
}

// Explica cómo instalar Rondia según el dispositivo y, si el navegador lo permite, lo instala con un botón.
export default function InstalarApp() {
  const estado = useInstalacion();
  const [rechazada, setRechazada] = useState(false);

  return (
    <>
      <div className="hero relative flex items-center gap-4 overflow-hidden">
        <div aria-hidden="true" className="absolute inset-y-0 right-10 w-[3px] bg-arena/10" />
        <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-[3px] bg-arena/10" />
        <IconoApp tam={64} />
        <div className="relative flex flex-col gap-1.5">
          <span className="titulo-2 text-arena">Rondia en tu móvil</span>
          <span className="flex flex-wrap gap-1.5">
            {["Pantalla completa", "Abre al instante", "Sin tienda de apps"].map((t) => (
              <span key={t} className="rounded-full bg-lima px-2.5 py-0.5 text-xs font-semibold text-bosque">{t}</span>
            ))}
          </span>
        </div>
      </div>

      {estado === "app" && (
        <div className="tarjeta flex items-center gap-3">
          <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-lima">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#14532D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12.5 10 17l9-10" />
            </svg>
          </span>
          <p className="text-sm leading-relaxed">
            <strong>Ya tienes Rondia instalada.</strong> La encontrarás junto al resto de aplicaciones de tu dispositivo.
          </p>
        </div>
      )}

      {estado === "boton" && (
        <div className="flex flex-col gap-2">
          <button type="button" className="btn-primario w-full" onClick={async () => setRechazada(!(await instalar()))}>
            Instalar Rondia
          </button>
          {rechazada && <p className="text-center text-sm text-suave">Sin problema. Puedes instalarla más tarde desde aquí.</p>}
        </div>
      )}

      {estado === "ios" && (
        <Pasos
          pasos={[
            <>Abre gorondia.com en <strong>Safari</strong>.</>,
            <>Pulsa el botón <strong>Compartir</strong> <Compartir /> de la barra de abajo.</>,
            <>Elige <strong>Añadir a pantalla de inicio</strong> y pulsa <strong>Añadir</strong>.</>,
          ]}
        />
      )}

      {estado === "manual" && (
        <Pasos
          pasos={[
            <>Abre gorondia.com en <strong>Chrome</strong>, <strong>Edge</strong> o <strong>Samsung Internet</strong>.</>,
            <>Abre el menú del navegador (los tres puntos) y pulsa <strong>Instalar aplicación</strong> o <strong>Añadir a pantalla de inicio</strong>.</>,
            <>En el ordenador también puedes pulsar el icono de instalar a la derecha de la barra de direcciones.</>,
          ]}
        />
      )}
    </>
  );
}
