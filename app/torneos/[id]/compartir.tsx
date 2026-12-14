"use client";

import { reglas } from "@/lib/deportes";
import { useState } from "react";

// Botón «Compartir»: abre el menú de compartir del móvil (WhatsApp, Telegram…) con el enlace al torneo.
// En ordenadores sin ese menú, abre WhatsApp Web con el mensaje ya escrito.
export default function Compartir({ torneoId, nombre, deporte }: { torneoId: string; nombre: string; deporte: string }) {
  const [copiado, setCopiado] = useState(false);

  async function compartir() {
    const url = `${window.location.origin}/torneos/${torneoId}`;
    const texto = `Así va «${nombre}» (${reglas(deporte).nombre}) en Rondia: clasificación y partidos`;
    if (navigator.share) {
      try {
        await navigator.share({ title: nombre, text: texto, url });
      } catch {
        /* la persona cerró el menú: no pasa nada */
      }
      return;
    }
    const ventana = window.open(`https://wa.me/?text=${encodeURIComponent(`${texto}\n${url}`)}`, "_blank", "noopener");
    if (!ventana) {
      // Si el navegador bloquea la ventana, al menos dejamos el enlace copiado.
      await navigator.clipboard?.writeText(url).catch(() => {});
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    }
  }

  return (
    <button
      type="button"
      onClick={compartir}
      className="inline-flex items-center gap-1.5 rounded-[10px] bg-lima px-3 py-1.5 font-display text-base font-bold uppercase text-bosque"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v12" />
        <path d="M7.5 7.5 12 3l4.5 4.5" />
        <path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" />
      </svg>
      {copiado ? "Enlace copiado" : "Compartir"}
    </button>
  );
}
