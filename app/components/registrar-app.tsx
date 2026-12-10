"use client";

import { useEffect } from "react";
import { escucharInstalacion } from "@/lib/instalar";

// Activa el service worker (necesario para instalar Rondia como app y para la pantalla sin conexión)
// y empieza a escuchar el aviso del navegador de que la web se puede instalar.
export default function RegistrarApp() {
  useEffect(() => {
    escucharInstalacion();
    // En local (npm run dev) no se registra, para que no guarde archivos mientras programas.
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}
