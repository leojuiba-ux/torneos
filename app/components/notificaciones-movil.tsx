"use client";

import Link from "next/link";
import { usePush } from "@/lib/push";

function Campana() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#14532D" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

// Tarjeta para activar o apagar las notificaciones en este móvil (página «Avisos»).
export default function NotificacionesMovil() {
  const { estado, ocupado, error, activar, desactivar } = usePush();
  if (estado === null) return null;

  return (
    <div className="tarjeta flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-lima">
          <Campana />
        </span>
        <span className="flex flex-col gap-0.5">
          <span className="text-sm font-semibold">Notificaciones en este móvil</span>
          <span className="text-[13px] leading-snug text-suave">
            {estado === "activas"
              ? "Activadas. Te avisaremos aquí, como un mensaje de WhatsApp, de los plazos y de los resultados de tus partidos."
              : estado === "apagadas"
                ? "Recibe en la pantalla los mismos avisos que por correo: «Te quedan 2 días para jugar contra Marta», «Tu rival ha apuntado el resultado»…"
                : estado === "bloqueadas"
                  ? "Las tienes bloqueadas para Rondia. Para activarlas, permítelas en los ajustes del móvil o del navegador y vuelve aquí."
                  : estado === "instalar-ios"
                    ? "En iPhone las notificaciones solo funcionan con Rondia instalada en la pantalla de inicio. Instálala y actívalas desde la app."
                    : "Este navegador no permite notificaciones. Prueba con Chrome, Edge, Firefox o Safari, o instala Rondia como app."}
          </span>
        </span>
      </div>
      {estado === "apagadas" && (
        <button type="button" onClick={activar} disabled={ocupado} className="btn-verde">
          {ocupado ? "Activando…" : "Activar notificaciones"}
        </button>
      )}
      {estado === "activas" && (
        <button type="button" onClick={desactivar} disabled={ocupado} className="btn-secundario self-start">
          {ocupado ? "Apagando…" : "Apagar en este móvil"}
        </button>
      )}
      {estado === "instalar-ios" && (
        <Link href="/ajustes/instalar" className="btn-secundario self-start">
          Cómo instalar Rondia
        </Link>
      )}
      {error && <p className="caja-aviso text-sm">{error}</p>}
    </div>
  );
}
