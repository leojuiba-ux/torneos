"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useConfirmar } from "@/app/components/confirmar";
import Avatar from "@/app/components/avatar";
import { llamarApi } from "./api";
import { precioEuros } from "./pagos";
import type { Torneo } from "./tipos";

type Solicitud = { jugador_id: string; nombre: string; foto_url: string | null; ubicacion: string; km: number | null; partidos: number; ganados: number };

// Solo para el organizador de un torneo público: solicitudes, máximo de plazas y cierre de inscripciones.
export default function Inscripciones({ torneo, numJugadores, alCambiar }: { torneo: Torneo; numJugadores: number; alCambiar: () => void }) {
  const confirmar = useConfirmar();
  const [lista, setLista] = useState<Solicitud[]>([]);
  const [max, setMax] = useState(torneo.plazas_max?.toString() ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const cerradas = torneo.inscripciones_cerradas_en !== null;
  const debePagar = torneo.estado === "borrador";

  const cargar = useCallback(async () => {
    const { data } = await supabase.rpc("solicitudes_torneo", { p_torneo: torneo.id });
    setLista((data ?? []) as Solicitud[]);
  }, [torneo.id]);
  useEffect(() => {
    cargar();
  }, [cargar, numJugadores]);

  async function responder(s: Solicitud, aceptar: boolean) {
    if (!aceptar && !(await confirmar({ titulo: `¿Rechazar a ${s.nombre}?`, texto: "No podrá volver a pedir plaza en este torneo.", aceptar: "Rechazar", peligro: true }))) return;
    setOcupado(true);
    setError("");
    const r = await llamarApi("/api/solicitudes", { torneoId: torneo.id, jugadorId: s.jugador_id, aceptar });
    if (r.error) setError(r.error);
    await cargar();
    alCambiar();
    setOcupado(false);
  }

  async function guardarMax() {
    const n = max ? Number(max) : null;
    if (n !== null && (!Number.isInteger(n) || n < Math.max(2, numJugadores) || n > 100)) {
      return setError(`El máximo debe estar entre ${Math.max(2, numJugadores)} y 100.`);
    }
    setError("");
    const { error } = await supabase.from("torneos").update({ plazas_max: n }).eq("id", torneo.id);
    if (error) setError(error.message);
    alCambiar();
  }

  async function cerrar(c: boolean) {
    if (c) {
      const si = await confirmar({
        titulo: "¿Cerrar inscripciones?",
        texto: debePagar
          ? `Sois ${numJugadores}: tendrás que pagar ${precioEuros(numJugadores)} € en 7 días. Si no pagas, el torneo se borra y los inscritos pierden su plaza.`
          : `Sois ${numJugadores}. Dejarán de llegar solicitudes y podrás generar la tabla.`,
        aceptar: "Cerrar inscripciones",
      });
      if (!si) return;
    }
    setOcupado(true);
    setError("");
    const { error } = await supabase.rpc("cerrar_inscripciones", { p_torneo: torneo.id, p_cerrar: c });
    if (error) setError(error.message);
    alCambiar();
    setOcupado(false);
  }

  return (
    <section className="tarjeta mb-6 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="titulo-2">Inscripciones</h2>
        <span className={`pildora font-semibold ${cerradas ? "bg-aviso text-arcilla-oscura" : "bg-lima text-bosque"}`}>{cerradas ? "Cerradas" : "Abiertas"}</span>
      </div>
      <p className="text-sm">
        <strong>{numJugadores}</strong>{torneo.plazas_max ? ` de ${torneo.plazas_max}` : ""} jugadores
        {debePagar && numJugadores >= 2 && <> · precio si cerraras ahora: <strong>{precioEuros(numJugadores)} €</strong></>}
      </p>

      {!cerradas && lista.length === 0 && <p className="text-sm text-suave">No hay solicitudes pendientes.</p>}
      {!cerradas && lista.map((s) => (
        <div key={s.jugador_id} className="flex flex-col gap-2.5 rounded-[12px] border p-3">
          <Link href={`/jugador/${s.jugador_id}`} className="flex items-center gap-3">
            <Avatar url={s.foto_url} nombre={s.nombre} tam={44} />
            <span className="flex min-w-0 flex-col">
              <span className="font-semibold">{s.nombre}</span>
              <span className="text-[13px] text-suave">{s.ubicacion}{s.km ? ` · ≈ ${s.km} km` : ""}</span>
              <span className="text-[13px] text-suave">{s.partidos} partidos jugados · {s.ganados} ganados</span>
            </span>
          </Link>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={ocupado} onClick={() => responder(s, true)} className="btn-verde !py-2 !text-base">Aceptar</button>
            <button type="button" disabled={ocupado} onClick={() => responder(s, false)} className="btn-peligro">Rechazar</button>
          </div>
        </div>
      ))}

      {!cerradas && (
        <label className="etiqueta">
          Máximo de jugadores
          <span className="flex gap-2">
            <input type="number" min={2} max={100} value={max} onChange={(e) => setMax(e.target.value)} placeholder="Sin límite (100)" className="campo min-w-0 flex-1" />
            <button type="button" onClick={guardarMax} className="btn-secundario">Guardar</button>
          </span>
        </label>
      )}
      {cerradas ? (
        <>
          <p className="text-sm text-suave">
            {debePagar ? "Paga el torneo (arriba) para activarlo y generar la tabla." : "Ya puedes generar la tabla (más abajo, en Jugadores)."}
          </p>
          <button type="button" disabled={ocupado} onClick={() => cerrar(false)} className="btn-secundario self-start">Volver a abrir</button>
        </>
      ) : (
        <button type="button" disabled={ocupado || numJugadores < 2} onClick={() => cerrar(true)} className="btn-primario">Cerrar inscripciones</button>
      )}
      {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
    </section>
  );
}
