"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

// Clasificación en directo: Supabase avisa en cuanto alguien apunta un resultado, entra un jugador
// o cambia el torneo, y la página vuelve a cargar los datos sola (sin tener que recargar).
// Las reglas de seguridad siguen aplicando: solo llegan cambios de torneos en los que estás.
export function useEnDirecto(torneoId: string, activo: boolean, recargar: () => void) {
  const [conectado, setConectado] = useState(false);
  const recargarRef = useRef(recargar);
  useEffect(() => {
    recargarRef.current = recargar;
  }, [recargar]);

  useEffect(() => {
    if (!activo) return;
    let espera: ReturnType<typeof setTimeout> | undefined;
    // Si llegan varios cambios seguidos (un resultado toca partido + siguiente ronda), se recarga una sola vez.
    const pedirRecarga = () => {
      clearTimeout(espera);
      espera = setTimeout(() => recargarRef.current(), 400);
    };

    const canal = supabase
      .channel(`torneo-${torneoId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "partidos", filter: `torneo_id=eq.${torneoId}` }, pedirRecarga)
      .on("postgres_changes", { event: "*", schema: "public", table: "participantes", filter: `torneo_id=eq.${torneoId}` }, pedirRecarga)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "torneos", filter: `id=eq.${torneoId}` }, pedirRecarga)
      .subscribe((estado) => setConectado(estado === "SUBSCRIBED"));

    // Al volver a la app desde otra (el móvil corta la conexión en segundo plano), se recarga por si acaso.
    const alVolver = () => document.visibilityState === "visible" && pedirRecarga();
    document.addEventListener("visibilitychange", alVolver);

    return () => {
      clearTimeout(espera);
      document.removeEventListener("visibilitychange", alVolver);
      supabase.removeChannel(canal);
      setConectado(false);
    };
  }, [torneoId, activo]);

  return conectado;
}
