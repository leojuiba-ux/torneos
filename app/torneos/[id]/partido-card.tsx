"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { avisarResultado } from "./api";
import AlCalendario from "./al-calendario";
import type { Partido, Torneo } from "./tipos";

function formatearFecha(fecha: string) {
  return new Date(`${fecha}T00:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

export default function PartidoCard({
  partido,
  nombres,
  torneo,
  esMio,
  puedeEditar,
  alGuardar,
}: {
  partido: Partido;
  nombres: Map<string, string>;
  torneo: Torneo;
  esMio: boolean; // soy uno de los dos jugadores (o de las dos parejas)
  puedeEditar: boolean;
  alGuardar: () => void;
}) {
  const nombreA = (partido.jugador_a_id && nombres.get(partido.jugador_a_id)) || "—";
  const nombreB = (partido.jugador_b_id && nombres.get(partido.jugador_b_id)) || "—";
  const setsOrdenados = [...partido.sets_partido].sort((x, y) => x.numero_set - y.numero_set);

  const [abierto, setAbierto] = useState(false);
  const [filas, setFilas] = useState<{ a: string; b: string }[]>(() =>
    Array.from({ length: torneo.sets_por_partido }, (_, i) => ({
      a: setsOrdenados[i] ? String(setsOrdenados[i].juegos_a) : "",
      b: setsOrdenados[i] ? String(setsOrdenados[i].juegos_b) : "",
    }))
  );
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  // Máximo de juegos en un set: a 6 juegos se puede llegar a 7 (7-5 o 7-6).
  const maxJuegos = torneo.juegos_por_set + 1;

  // ¿En qué set se decide el partido? (null = todavía no está decidido)
  // Ejemplo al mejor de 3: quien gana 2 sets gana el partido y el set 3 ya no se juega.
  const necesarios = Math.floor(torneo.sets_por_partido / 2) + 1;
  let decididoEn: number | null = null;
  {
    let setsA = 0;
    let setsB = 0;
    for (let i = 0; i < filas.length; i++) {
      if (filas[i].a === "" || filas[i].b === "") continue;
      const ga = Number(filas[i].a);
      const gb = Number(filas[i].b);
      if (ga > gb) setsA++;
      else if (gb > ga) setsB++;
      if (setsA >= necesarios || setsB >= necesarios) {
        decididoEn = i;
        break;
      }
    }
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    // Comprobamos aquí cada set antes de enviar, para dar un mensaje claro.
    const n = torneo.juegos_por_set;
    for (let i = 0; i < filas.length; i++) {
      if ((decididoEn !== null && i > decididoEn) || filas[i].a === "" || filas[i].b === "") continue;
      const g = Math.max(Number(filas[i].a), Number(filas[i].b));
      const p = Math.min(Number(filas[i].a), Number(filas[i].b));
      const ok = (g === n && p <= Math.max(n - 2, 0)) || (g === n + 1 && (p === n - 1 || p === n));
      if (!ok) {
        setError(
          `Set ${i + 1}: resultado imposible. Con sets a ${n} juegos, gana quien llega a ${n} con 2 de ventaja (${n}-${Math.max(n - 2, 0)} o menos), o ${n + 1}-${n - 1} / ${n + 1}-${n}.`
        );
        return;
      }
    }
    setGuardando(true);
    setError("");
    // Solo se envían los sets hasta que el partido se decide; lo que haya después se ignora.
    const sets = filas
      .filter((f, i) => (decididoEn === null || i <= decididoEn) && f.a !== "" && f.b !== "")
      .map((f) => ({ a: Number(f.a), b: Number(f.b) }));
    const { error } = await supabase.rpc("guardar_resultado", {
      p_partido: partido.id,
      p_sets: sets,
    });
    setGuardando(false);
    if (error) {
      setError(error.message);
      return;
    }
    setAbierto(false);
    alGuardar();
    avisarResultado(partido.id); // el rival recibe un correo (si no lo ha desactivado); si falla, no pasa nada
  }

  const hoy = new Date().toISOString().slice(0, 10);
  const vencido = partido.estado === "pendiente" && partido.fecha_limite !== null && partido.fecha_limite < hoy;

  return (
    <li className={`tarjeta ${abierto ? "border-2 border-bosque" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">
          <Link href={`/jugador/${partido.jugador_a_id}`} className={`hover:underline ${partido.ganador_id === partido.jugador_a_id ? "underline" : ""}`}>{nombreA}</Link>
          <span className="text-suave"> vs </span>
          <Link href={`/jugador/${partido.jugador_b_id}`} className={`hover:underline ${partido.ganador_id === partido.jugador_b_id ? "underline" : ""}`}>{nombreB}</Link>
        </p>
        {partido.estado === "jugado" ? (
          <p className="font-display text-xl font-bold text-bosque">
            {setsOrdenados.map((s) => `${s.juegos_a}-${s.juegos_b}`).join("  ")}
          </p>
        ) : partido.fecha_limite ? (
          <p className={vencido ? "pildora bg-aviso text-arcilla-oscura" : "text-sm text-suave"}>
            {vencido ? "Plazo vencido: " : "Hasta el "}
            {formatearFecha(partido.fecha_limite)}
          </p>
        ) : (
          <p className="text-sm text-suave">Pendiente</p>
        )}
      </div>

      {!abierto && (puedeEditar || (esMio && partido.estado === "pendiente" && partido.fecha_limite)) && (
        <div className="mt-2 flex flex-wrap items-start gap-2">
          {puedeEditar && (
            <button onClick={() => setAbierto(true)} className="enlace-volver">
              {partido.estado === "jugado" ? "Corregir resultado" : "Apuntar resultado"}
            </button>
          )}
          {esMio && partido.estado === "pendiente" && partido.fecha_limite && !torneo.cancelado_en && (
            <AlCalendario
              torneoId={torneo.id}
              torneo={torneo.nombre}
              partido={`${nombreA} vs ${nombreB}`}
              fecha={partido.fecha_limite}
            />
          )}
        </div>
      )}

      {abierto && (
        <form onSubmit={guardar} className="mt-3 flex flex-col gap-3">
          <p className="text-xs text-suave">
            Escribe solo los sets que se han jugado. Cuando alguien gana el partido, los sets que sobran se
            bloquean.
          </p>
          {filas.map((f, i) => {
            const bloqueado = decididoEn !== null && i > decididoEn;
            return (
            <div key={i} className={`flex items-center gap-2 text-sm ${bloqueado ? "opacity-40" : ""}`}>
              <span className="w-12 font-semibold">Set {i + 1}</span>
              <input
                type="number"
                min={0}
                max={maxJuegos}
                aria-label={`Juegos de ${nombreA} en el set ${i + 1}`}
                value={f.a}
                disabled={bloqueado}
                onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))}
                className="campo w-20 p-2"
              />
              <span>{nombreA}</span>
              <span>–</span>
              <input
                type="number"
                min={0}
                max={maxJuegos}
                aria-label={`Juegos de ${nombreB} en el set ${i + 1}`}
                value={f.b}
                disabled={bloqueado}
                onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, b: e.target.value } : x)))}
                className="campo w-20 p-2"
              />
              <span>{nombreB}</span>
              {bloqueado && <span className="text-xs">No hace falta</span>}
            </div>
            );
          })}
          <div className="flex gap-2">
            <button disabled={guardando} className="btn-primario">
              {guardando ? "Guardando…" : "Guardar"}
            </button>
            <button type="button" onClick={() => setAbierto(false)} className="btn-secundario">
              Cancelar
            </button>
          </div>
          {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
        </form>
      )}
    </li>
  );
}
