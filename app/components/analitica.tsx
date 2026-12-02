"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { EVENTO_CONSENTIMIENTO, leerConsentimiento } from "@/lib/consentimiento";

// Google Analytics 4: no se descarga NI se ejecuta nada hasta que la persona acepta las cookies de analítica.
// Se activa poniendo el identificador (G-XXXXXXXXXX) en la variable NEXT_PUBLIC_GA_ID de Vercel.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

export default function Analitica() {
  const [permitida, setPermitida] = useState(false);

  useEffect(() => {
    const leer = () => setPermitida(leerConsentimiento()?.analitica === true);
    leer();
    window.addEventListener(EVENTO_CONSENTIMIENTO, leer);
    return () => window.removeEventListener(EVENTO_CONSENTIMIENTO, leer);
  }, []);

  if (!GA_ID || !permitida) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="ga-inicio" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}', { anonymize_ip: true });`}
      </Script>
    </>
  );
}
