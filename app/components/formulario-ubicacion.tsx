"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { PROVINCIAS } from "@/lib/provincias";

export function VentajasUbicacion() {
  const puntos = [
    ["Torneos cerca de ti", "En Públicos salen primero los de tu zona y puedes filtrar por distancia."],
    ["Poder pedir plaza", "Para unirte a un torneo público, el organizador necesita saber de dónde eres."],
    ["Tú decides quién la ve", "Por defecto nadie. Solo la ve el organizador si pides unirte a su torneo."],
  ];
  return (
    <ul className="flex flex-col gap-3">
      {puntos.map(([t, d]) => (
        <li key={t} className="flex gap-3">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-lima text-sm font-bold text-bosque" aria-hidden="true">✓</span>
          <span className="flex flex-col">
            <span className="text-sm font-semibold">{t}</span>
            <span className="text-[13px] leading-snug text-suave">{d}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

// Provincia (y municipio opcional). Se usa en la primera pantalla y en Ajustes → Ubicación.
export default function FormularioUbicacion({ textoGuardar = "Guardar", alGuardar }: { textoGuardar?: string; alGuardar?: () => void }) {
  const [provincia, setProvincia] = useState("");
  const [municipio, setMunicipio] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    supabase.rpc("mi_jugador_id").then(({ data: id }) => {
      if (!id) return;
      supabase.from("ubicacion_jugador").select("provincia, municipio").eq("jugador_id", id).maybeSingle().then(({ data }) => {
        setProvincia(data?.provincia ?? "");
        setMunicipio(data?.municipio ?? "");
      });
    });
  }, []);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setMensaje("");
    const { error } = await supabase.rpc("guardar_ubicacion", { p_provincia: provincia || null, p_municipio: municipio });
    setGuardando(false);
    if (error) return setMensaje("No se ha podido guardar. Inténtalo de nuevo.");
    setMensaje("Guardado ✓");
    alGuardar?.();
  }

  return (
    <form onSubmit={guardar} className="flex flex-col gap-3">
      <label className="etiqueta">
        Provincia
        <select value={provincia} onChange={(e) => { setProvincia(e.target.value); setMensaje(""); }} className="campo">
          <option value="">Elige tu provincia</option>
          {PROVINCIAS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
        </select>
      </label>
      <label className="etiqueta">
        Municipio (opcional)
        <input maxLength={60} value={municipio} onChange={(e) => { setMunicipio(e.target.value); setMensaje(""); }} placeholder="Cocentaina" className="campo" />
        <span className="text-xs font-normal text-suave">Nunca pedimos tu dirección ni usamos el GPS.</span>
      </label>
      <button disabled={guardando} className="btn-primario">{guardando ? "Guardando…" : textoGuardar}</button>
      {mensaje && <p className="text-sm font-semibold text-bosque">{mensaje}</p>}
    </form>
  );
}
