"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";

// Notificaciones en el móvil desde el navegador (Web Push).
// En iPhone/iPad solo funcionan con Rondia instalada en la pantalla de inicio (iOS 16.4 o posterior).

export type EstadoPush =
  | "activas" // este móvil ya recibe avisos
  | "apagadas" // se pueden activar con un botón
  | "bloqueadas" // la persona dijo «No permitir»: hay que cambiarlo en los ajustes del móvil
  | "instalar-ios" // iPhone sin la app instalada: primero hay que instalarla
  | "no-disponible"; // navegador sin notificaciones

const CLAVE_PUBLICA = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function esIOS() {
  const ua = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

function aBytes(base64: string) {
  const relleno = "=".repeat((4 - (base64.length % 4)) % 4);
  const bin = atob((base64 + relleno).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function registro() {
  // El service worker se registra al abrir la web (registrar-app.tsx); esperamos a que esté listo.
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<null>((r) => setTimeout(() => r(null), 5000)),
  ]);
}

async function leerEstado(): Promise<EstadoPush> {
  const soporta = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && !!CLAVE_PUBLICA;
  if (!soporta) return esIOS() ? "instalar-ios" : "no-disponible";
  if (Notification.permission === "denied") return "bloqueadas";
  const reg = await registro();
  const sub = await reg?.pushManager.getSubscription();
  return sub && Notification.permission === "granted" ? "activas" : "apagadas";
}

async function llamar(metodo: "POST" | "DELETE", cuerpo: object) {
  const { data } = await supabase.auth.getSession();
  const r = await fetch("/api/push", {
    method: metodo,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
    body: JSON.stringify(cuerpo),
  });
  if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "No se pudo guardar.");
}

export function usePush() {
  const [estado, setEstado] = useState<EstadoPush | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let vivo = true;
    leerEstado().then((e) => vivo && setEstado(e)).catch(() => vivo && setEstado("no-disponible"));
    return () => {
      vivo = false;
    };
  }, []);

  const activar = useCallback(async () => {
    setOcupado(true);
    setError("");
    try {
      // El permiso se pide justo al pulsar el botón: los navegadores no dejan pedirlo de otra forma.
      const permiso = await Notification.requestPermission();
      if (permiso !== "granted") {
        setEstado(permiso === "denied" ? "bloqueadas" : "apagadas");
        return;
      }
      const reg = await registro();
      if (!reg) throw new Error("La app todavía se está preparando. Vuelve a intentarlo en unos segundos.");
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(CLAVE_PUBLICA) }));
      await llamar("POST", sub.toJSON());
      setEstado("activas");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron activar.");
    } finally {
      setOcupado(false);
    }
  }, []);

  const desactivar = useCallback(async () => {
    setOcupado(true);
    setError("");
    try {
      const reg = await registro();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await llamar("DELETE", { endpoint: sub.endpoint }).catch(() => {});
        await sub.unsubscribe();
      }
      setEstado("apagadas");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron desactivar.");
    } finally {
      setOcupado(false);
    }
  }, []);

  return { estado, ocupado, error, activar, desactivar };
}
