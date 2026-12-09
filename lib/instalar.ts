"use client";

import { useSyncExternalStore } from "react";

// El navegador avisa una sola vez, al cargar, de que la web se puede instalar (evento «beforeinstallprompt»).
// Ese aviso se guarda aquí para poder usarlo más tarde, cuando la persona pulse «Instalar» en Ajustes.

type AvisoInstalacion = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let aviso: AvisoInstalacion | null = null;
let instalada = false;
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((o) => o());

export function escucharInstalacion() {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // sin esto, Chrome enseña su propia barra en cualquier momento
    aviso = e as AvisoInstalacion;
    avisar();
  });
  window.addEventListener("appinstalled", () => {
    aviso = null;
    instalada = true;
    avisar();
  });
}

export async function instalar() {
  if (!aviso) return false;
  await aviso.prompt();
  const { outcome } = await aviso.userChoice;
  aviso = null;
  avisar();
  return outcome === "accepted";
}

export type EstadoInstalacion = "app" | "boton" | "ios" | "manual";

function leerEstado(): EstadoInstalacion {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone || instalada) return "app";
  if (aviso) return "boton";
  const ua = navigator.userAgent;
  const esIOS = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  return esIOS ? "ios" : "manual";
}

// Devuelve cómo se puede instalar en este dispositivo:
// "app" ya se está usando instalada · "boton" el navegador permite instalar con un botón ·
// "ios" hay que usar Compartir → Añadir a pantalla de inicio · "manual" desde el menú del navegador.
export function useInstalacion(): EstadoInstalacion | null {
  return useSyncExternalStore(
    (cb) => {
      oyentes.add(cb);
      return () => oyentes.delete(cb);
    },
    leerEstado,
    () => null,
  );
}
