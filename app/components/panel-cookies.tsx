"use client";

import { useEffect, useState } from "react";
import { EVENTO_CONSENTIMIENTO, guardarConsentimiento, leerConsentimiento } from "@/lib/consentimiento";

// Panel de elección de cookies de la página /cookies (el mismo que se abre desde «Configurar»).
export default function PanelCookies() {
  const [analitica, setAnalitica] = useState(false);
  const [guardado, setGuardado] = useState(false);

  useEffect(() => {
    const leer = () => setAnalitica(leerConsentimiento()?.analitica === true);
    leer();
    window.addEventListener(EVENTO_CONSENTIMIENTO, leer);
    return () => window.removeEventListener(EVENTO_CONSENTIMIENTO, leer);
  }, []);

  function guardar(valor: boolean) {
    guardarConsentimiento(valor);
    setAnalitica(valor);
    setGuardado(true);
    setTimeout(() => setGuardado(false), 2500);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="tarjeta flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-[15px] font-semibold">Imprescindibles</span>
            <span className="text-[13px] leading-snug text-suave">
              Mantienen tu sesión abierta y protegen la web. Sin ellas no puedes entrar.
            </span>
          </div>
          <span className="whitespace-nowrap text-xs font-semibold text-suave">Siempre activas</span>
        </div>
        <div className="h-px bg-borde" />
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span id="et-analitica" className="text-[15px] font-semibold">Analítica</span>
            <span className="text-[13px] leading-snug text-suave">
              Nos cuentan, sin saber quién eres, qué páginas se visitan y dónde se atascan las personas. Solo se cargan
              si las activas.
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={analitica}
            aria-labelledby="et-analitica"
            onClick={() => setAnalitica((a) => !a)}
            className={`relative h-[26px] w-[46px] flex-none rounded-full ${analitica ? "bg-bosque" : "bg-campo"}`}
          >
            <span
              className={`absolute top-[3px] h-5 w-5 rounded-full bg-white transition-all ${analitica ? "right-[3px]" : "left-[3px]"}`}
            />
          </button>
        </div>
      </div>
      <button type="button" onClick={() => guardar(analitica)} className="btn-primario">
        Guardar mi elección
      </button>
      <button
        type="button"
        onClick={() => guardar(true)}
        className="rounded-xl border-2 border-bosque py-2.5 text-center font-display text-lg font-bold uppercase tracking-wide text-bosque"
      >
        Aceptar todas
      </button>
      <p role="status" className="min-h-5 text-sm font-semibold text-bosque">
        {guardado ? "Elección guardada ✓" : ""}
      </p>
    </div>
  );
}
