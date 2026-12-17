"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useConfirmar } from "@/app/components/confirmar";
import PartidoCard from "./partido-card";
import { reglas } from "@/lib/deportes";
import type { FilaClasificacion, Partido, Torneo } from "./tipos";

type FilaGrupo = FilaClasificacion & { grupo: number };
const signo = (n: number) => (n > 0 ? `+${n}` : n);
const letra = (g: number) => String.fromCharCode(64 + g);

// Fase de grupos: una tabla y los partidos de cada grupo, y (organizador) el botón para generar la fase final.
export default function FaseGrupos({
  torneo,
  partidos,
  nombres,
  esOrganizador,
  miJugadorId,
  hayFinal,
  alGuardar,
}: {
  torneo: Torneo;
  partidos: Partido[];
  nombres: Map<string, string>;
  esOrganizador: boolean;
  miJugadorId: string | null;
  hayFinal: boolean;
  alGuardar: () => void;
}) {
  const confirmar = useConfirmar();
  const dobleLiga = torneo.tipo === "doble_liga";
  const [filas, setFilas] = useState<FilaGrupo[]>([]);
  const [plazo, setPlazo] = useState("");
  const [dias, setDias] = useState("7");
  const [error, setError] = useState("");
  const [generando, setGenerando] = useState(false);

  const delGrupo = partidos.filter((p) => p.grupo !== null);
  const huella = delGrupo.map((p) => `${p.id}${p.estado}${p.ganador_id}`).join();
  useEffect(() => {
    supabase
      .from("clasificacion_grupos")
      .select("*")
      .eq("torneo_id", torneo.id)
      .order("grupo")
      .order("posicion")
      .then(({ data }) => setFilas((data ?? []) as FilaGrupo[]));
  }, [torneo.id, huella]);

  const grupos = [...new Set(delGrupo.map((p) => p.grupo as number))].sort((a, b) => a - b);
  const terminados = delGrupo.every((p) => p.estado === "jugado");
  const clasifican = torneo.clasifican_por_grupo ?? 2;

  async function generarFinal(e: React.FormEvent) {
    e.preventDefault();
    const si = await confirmar({
      titulo: dobleLiga ? "¿Generar la liga final?" : "¿Generar la fase final?",
      texto: dobleLiga ? `Pasan los ${clasifican} primeros de cada grupo y juegan una liga entre ellos. Después no se podrá cambiar.` : `Pasan los ${clasifican} primeros de cada grupo. Después no se podrán cambiar los cruces.`,
      aceptar: "Generar",
    });
    if (!si) return;
    setGenerando(true);
    setError("");
    const { error } = await supabase.rpc("generar_fase_final", {
      p_torneo: torneo.id,
      p_primer_plazo: plazo || null,
      p_dias: Number(dias),
    });
    setGenerando(false);
    if (error) return setError(error.message);
    alGuardar();
  }

  return (
    <>
      <h2 className="titulo-2 mb-2">{dobleLiga ? "Primera fase: dos ligas" : "Fase de grupos"}</h2>
      {grupos.map((g) => {
        const tabla = filas.filter((f) => f.grupo === g);
        return (
          <section key={g} className="mb-6">
            <h3 className="titulo-3 mb-2">Grupo {letra(g)}</h3>
            <div className="tarjeta mb-3 overflow-x-auto py-2">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="py-2 pr-3 text-xs font-normal text-suave">#</th>
                    <th className="py-2 pr-3 text-xs font-normal text-suave">Jugador</th>
                    <th className="py-2 pr-3 text-xs font-normal text-suave" title="Partidos jugados">PJ</th>
                    <th className="py-2 pr-3 text-xs font-normal text-suave" title="Ganados">G</th>
                    <th className="py-2 pr-3 text-xs font-normal text-suave">Pts</th>
                    <th className="py-2 pr-3 text-xs font-normal text-suave" title="Diferencia de sets">Sets</th>
                    <th className="py-2 text-xs font-normal text-suave" title={`Diferencia de ${reglas(torneo.deporte).unidad}`}>{reglas(torneo.deporte).unidad === "juegos" ? "Juegos" : "Tantos"}</th>
                  </tr>
                </thead>
                <tbody>
                  {tabla.map((f) => (
                    <tr key={f.jugador_id} className={`border-b last:border-0 ${f.posicion <= clasifican ? "bg-lima/30" : ""}`}>
                      <td className="py-2.5 pr-3 font-bold">{f.posicion}</td>
                      <td className="py-2.5 pr-3 font-semibold">
                        <Link href={`/jugador/${f.jugador_id}`} className="hover:underline">{f.nombre_pareja ?? f.nombre}</Link>
                      </td>
                      <td className="py-2.5 pr-3">{f.jugados}</td>
                      <td className="py-2.5 pr-3">{f.ganados}</td>
                      <td className="py-2.5 pr-3 font-bold">{f.puntos}</td>
                      <td className="py-2.5 pr-3">{signo(f.dif_sets)}</td>
                      <td className="py-2.5">{signo(f.dif_juegos)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="flex flex-col gap-3">
              {delGrupo
                .filter((p) => p.grupo === g)
                .map((p) => {
                  const esMio = miJugadorId !== null && (p.jugador_a_id === miJugadorId || p.jugador_b_id === miJugadorId);
                  return (
                    <PartidoCard
                      key={p.id}
                      partido={p}
                      nombres={nombres}
                      torneo={torneo}
                      esMio={esMio}
                      puedeEditar={!torneo.cancelado_en && !hayFinal && (esOrganizador || esMio)}
                      alGuardar={alGuardar}
                    />
                  );
                })}
            </ul>
          </section>
        );
      })}
      <p className="mb-6 text-xs text-suave">Resaltados: los {clasifican} primeros de cada grupo pasan a la {dobleLiga ? "liga final" : "fase final"}.</p>

      {esOrganizador && !hayFinal && !torneo.cancelado_en && (
        <form onSubmit={generarFinal} className="tarjeta mb-8 flex flex-col gap-3">
          <h3 className="titulo-3">{dobleLiga ? "Generar liga final" : "Generar fase final"}</h3>
          {!terminados && <p className="text-sm text-suave">Podrás generarla cuando se hayan jugado todos los partidos de grupos.</p>}
          <label className="etiqueta">
            {dobleLiga ? "Fecha límite de la primera jornada (opcional)" : "Fecha límite de la primera ronda (opcional)"}
            <input type="date" value={plazo} onChange={(e) => setPlazo(e.target.value)} className="campo" />
          </label>
          <label className="etiqueta">
            {dobleLiga ? "Días entre jornadas" : "Días entre rondas"}
            <input type="number" min={1} required value={dias} onChange={(e) => setDias(e.target.value)} className="campo" />
          </label>
          <button disabled={!terminados || generando} className="btn-verde">
            {generando ? "Generando…" : dobleLiga ? "Generar liga final" : "Generar fase final"}
          </button>
          {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
        </form>
      )}
    </>
  );
}
