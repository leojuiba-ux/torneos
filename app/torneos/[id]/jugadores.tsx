"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useConfirmar } from "@/app/components/confirmar";
import { invitar } from "./api";
import InvitarForm from "./invitar-form";
import GenerarCalendario from "./generar-calendario";
import type { CorreoJugador, MiembroPareja, Participante, Torneo } from "./tipos";

// Sección «Jugadores»: la lista, y para el organizador, añadir/quitar jugadores y generar el calendario.
export default function Jugadores({
  torneo,
  participantes,
  miembros,
  correos,
  esOrganizador,
  calendarioGenerado,
  alCambiar,
}: {
  torneo: Torneo;
  participantes: Participante[];
  miembros: MiembroPareja[];
  correos: Map<string, CorreoJugador>;
  esOrganizador: boolean;
  calendarioGenerado: boolean;
  alCambiar: () => void;
}) {
  const confirmar = useConfirmar();
  const [error, setError] = useState("");
  const esDobles = torneo.modalidad === "dobles";
  const editable = esOrganizador && !calendarioGenerado && !torneo.cancelado_en;

  async function quitarJugador(jugadorId: string, nombre: string) {
    const si = await confirmar({
      titulo: `¿Quitar a ${nombre}?`,
      texto: "Dejará de estar en este torneo. Puedes volver a añadirlo mientras no generes el calendario.",
      aceptar: "Quitar",
      peligro: true,
    });
    if (!si) return;
    setError("");
    const { error } = await supabase.from("participantes").delete().eq("torneo_id", torneo.id).eq("jugador_id", jugadorId);
    if (error) return setError(error.message);
    alCambiar();
  }

  return (
    <section className="mb-8">
      <h2 className="titulo-2 mb-2">Jugadores ({participantes.length})</h2>
      {participantes.length > 0 && (
        <div className="tarjeta mb-4 py-1 text-sm">
          {participantes.map((p) => {
            const correo = correos.get(p.jugador_id);
            const pareja = esDobles ? miembros.find((m) => m.jugador_id === p.jugador_id)?.parejas?.nombre : null;
            return (
              <div key={p.jugador_id} className="border-b py-3 last:border-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">
                    <Link href={`/jugador/${p.jugador_id}`} className="hover:underline">{p.jugadores?.nombre}</Link>
                  </p>
                  {editable && (
                    <button type="button" onClick={() => quitarJugador(p.jugador_id, p.jugadores?.nombre ?? "este jugador")} className="btn-nav">
                      Quitar
                    </button>
                  )}
                </div>
                {pareja && <p className="text-xs text-suave">Pareja: {pareja}</p>}
                {esOrganizador && correo && correo.correo.endsWith("@rondia.invalid") && (
                  <p className="text-xs text-suave">Sin correo · tú apuntas sus resultados</p>
                )}
                {esOrganizador && p.jugadores && correo && !correo.correo.endsWith("@rondia.invalid") && (
                  <p className="text-suave">
                    {correo.correo}
                    {editable && torneo.estado !== "borrador" && (
                      <BotonReenviar torneoId={torneo.id} nombre={p.jugadores.nombre} correo={correo.correo} />
                    )}
                    {correo.correo_rebotado && (
                      <span className="block font-semibold text-arcilla-oscura" title={correo.rebote_motivo ?? ""}>
                        ⚠ Este correo no existe o no recibe mensajes. Revísalo.
                      </span>
                    )}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
      {error && <p className="mb-4 caja-aviso text-sm">{error}</p>}

      {editable && (
        <div className="flex flex-col gap-4">
          <InvitarForm torneoId={torneo.id} yaDentro={new Set(participantes.map((p) => p.jugador_id))} alTerminar={alCambiar} />
          {participantes.length >= 2 && torneo.estado !== "borrador" && !(torneo.publico && !torneo.inscripciones_cerradas_en) && (
            <GenerarCalendario torneo={torneo} numJugadores={participantes.length} alTerminar={alCambiar} />
          )}
        </div>
      )}
    </section>
  );
}

function BotonReenviar({ torneoId, nombre, correo }: { torneoId: string; nombre: string; correo: string }) {
  const [estado, setEstado] = useState<"" | "enviando" | "ok" | string>("");
  async function reenviar() {
    setEstado("enviando");
    const r = await invitar(torneoId, nombre, correo, true);
    setEstado(r.error ? `Error: ${r.error}` : r.enviado ? "ok" : `Error: ${r.aviso ?? "no enviado"}`);
  }
  return (
    <>
      {" · "}
      <button onClick={reenviar} disabled={estado === "enviando"} className="font-semibold text-bosque">
        {estado === "enviando" ? "Enviando…" : estado === "ok" ? "Enviado ✓" : "Reenviar correo"}
      </button>
      {estado.startsWith("Error") && <span className="text-arcilla-oscura"> {estado}</span>}
    </>
  );
}
