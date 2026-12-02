"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { EVENTO_CONSENTIMIENTO, guardarConsentimiento, leerConsentimiento } from "@/lib/consentimiento";

// Banner inferior: aparece hasta que eliges. «Rechazar» pesa lo mismo que «Aceptar».
export default function AvisoCookies() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const revisar = () => setVisible(leerConsentimiento() === null);
    revisar();
    window.addEventListener(EVENTO_CONSENTIMIENTO, revisar);
    return () => window.removeEventListener(EVENTO_CONSENTIMIENTO, revisar);
  }, []);

  // En la página de cookies ya se elige allí mismo.
  if (!visible || pathname === "/cookies") return null;

  const boton =
    "block w-full rounded-xl py-2.5 text-center font-display text-lg font-bold uppercase tracking-wide cursor-pointer";

  return (
    <div
      role="dialog"
      aria-label="Aviso de cookies"
      className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-2xl rounded-t-[18px] border-t-[3px] border-bosque bg-white p-5 shadow-[0_-8px_30px_rgba(20,48,31,0.25)]"
    >
      <div className="flex flex-col gap-3">
        <h2 className="titulo-2 !text-[26px]">Tu privacidad</h2>
        <p className="text-sm leading-relaxed text-suave">
          Usamos las cookies imprescindibles para que puedas entrar. Si nos dejas, también usaremos cookies de analítica
          para saber qué mejorar. No cargamos nada más hasta que elijas.
        </p>
        <button type="button" onClick={() => guardarConsentimiento(true)} className={`${boton} bg-arcilla text-white`}>
          Aceptar todas
        </button>
        <button
          type="button"
          onClick={() => guardarConsentimiento(false)}
          className={`${boton} border-2 border-bosque text-bosque`}
        >
          Rechazar las opcionales
        </button>
        <Link href="/cookies" className="text-center text-sm font-semibold text-bosque underline">
          Configurar
        </Link>
        <p className="text-center text-xs text-suave">
          Más información en la{" "}
          <Link href="/cookies" className="underline">
            política de cookies
          </Link>
        </p>
      </div>
    </div>
  );
}
