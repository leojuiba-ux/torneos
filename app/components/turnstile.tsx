"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      remove: (id: string) => void;
    };
  }
}

// Comprobación «no soy un robot» de Cloudflare Turnstile. Solo se usa si hay clave en NEXT_PUBLIC_TURNSTILE_SITE_KEY.
export default function Turnstile({ claveSitio, alResolver }: { claveSitio: string; alResolver: (token: string) => void }) {
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let id: string | undefined;
    let vigente = true;

    function pintar() {
      if (!vigente || !caja.current || !window.turnstile) return;
      id = window.turnstile.render(caja.current, {
        sitekey: claveSitio,
        language: "es",
        callback: (t: string) => alResolver(t),
        "expired-callback": () => alResolver(""),
        "error-callback": () => alResolver(""),
      });
    }

    if (window.turnstile) {
      pintar();
    } else {
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      s.onload = pintar;
      document.head.appendChild(s);
    }
    return () => {
      vigente = false;
      if (id && window.turnstile) window.turnstile.remove(id);
    };
  }, [claveSitio, alResolver]);

  return <div ref={caja} />;
}
