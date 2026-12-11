"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useConfirmar } from "@/app/components/confirmar";
import type { Torneo } from "./tipos";

// Crea todos los partidos (liga) o el cuadro (eliminatoria). Después ya no se pueden añadir jugadores.
export default function GenerarCalendario({
  torneo,
  numJugadores,
  alTerminar,
}: {
  torneo: Torneo;
  numJugadores: number;
  alTerminar: () => void;
}) {
  const torneoId = torneo.id;
  const eliminatoria = torneo.tipo === "eliminatoria";
  const [primerPlazo, setPrimerPlazo] = useState("");
  const [dias, setDias] = useState("7");
  const [error, setError] = useState("");
  const [generando, setGenerando] = useState(false);
  const confirmar = useConfirmar();

  async function generar(e: React.FormEvent) {
    e.preventDefault();
    const si = await confirmar({
      titulo: eliminatoria ? "¿Generar el cuadro?" : "¿Generar el calendario?",
      texto: eliminatoria
        ? "Después ya no podrás añadir más jugadores ni cambiar los emparejamientos."
        : "Después ya no podrás añadir más jugadores.",
      aceptar: "Generar",
    });
    if (!si) return;
    setGenerando(true);
    setError("");
    const { error } = await supabase.rpc("generar_calendario", {
      p_torneo: torneoId,
      p_primer_plazo: primerPlazo || null,
      p_dias_por_ronda: Number(dias),
    });
    setGenerando(false);
    if (error) {
      setError(error.message);
      return;
    }
    alTerminar();
  }

  return (
    <form onSubmit={generar} className="tarjeta flex flex-col gap-3">
      <h3 className="titulo-3">{eliminatoria ? "Generar cuadro" : "Generar calendario"}</h3>
      {eliminatoria && (
        <p className="text-sm leading-relaxed text-suave">
          {torneo.eliminatoria_sorteo
            ? "Los emparejamientos se sortearán al azar."
            : "Los emparejamientos seguirán el orden en que añadiste a los jugadores: el primero se mide con el último."}{" "}
          Si no sois 4, 8, 16… jugadores, los primeros pasan directamente a la siguiente ronda.
          {torneo.tercer_puesto && numJugadores < 4 && " El partido por el tercer puesto necesita al menos 4 jugadores."}
        </p>
      )}
      <label className="etiqueta">
        Fecha límite de la primera ronda (opcional)
        <input
          type="date"
          value={primerPlazo}
          onChange={(e) => setPrimerPlazo(e.target.value)}
          className="campo"
        />
      </label>
      <label className="etiqueta">
        Días entre rondas
        <input
          type="number"
          min={1}
          required
          value={dias}
          onChange={(e) => setDias(e.target.value)}
          className="campo"
        />
      </label>
      {torneo.modalidad === "dobles" && (
        <p className="text-sm leading-relaxed text-suave">
          Las parejas se sortean al azar al generar. Hace falta un número par de jugadores, con un mínimo de 4.
          {numJugadores % 2 === 1 && (
            <span className="block font-semibold text-arcilla-oscura">
              Ahora sois {numJugadores}. Añade a una persona más antes de generar.
            </span>
          )}
        </p>
      )}
      <button
        disabled={generando || (torneo.modalidad === "dobles" && (numJugadores < 4 || numJugadores % 2 === 1))}
        className="btn-verde"
      >
        {generando ? "Generando…" : eliminatoria ? "Generar cuadro" : "Generar partidos"}
      </button>
      {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
    </form>
  );
}
