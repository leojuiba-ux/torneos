"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useConfirmar } from "@/app/components/confirmar";
import { llamarApi } from "./api";
import type { Torneo } from "./tipos";

// Cancelar (con código por correo), reactivar o borrar el torneo. Solo la ve el organizador.
export default function ZonaPeligro({ torneo, alCambiar }: { torneo: Torneo; alCambiar: () => void }) {
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [escrito, setEscrito] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const cancelado = torneo.cancelado_en !== null;

  const [pidiendo, setPidiendo] = useState<"no" | "pedido">("no");
  const [codigo, setCodigo] = useState("");
  const confirmar = useConfirmar();

  const llamar = (cuerpo: object) => llamarApi("/api/torneos/cancelar", { torneoId: torneo.id, ...cuerpo });

  async function pedirCodigo() {
    setOcupado(true);
    setError("");
    const r = await llamar({ accion: "pedir" });
    setOcupado(false);
    if (r.error) return setError(r.error);
    setPidiendo("pedido");
  }

  async function confirmarCancelacion() {
    setOcupado(true);
    setError("");
    const r = await llamar({ accion: "confirmar", codigo: codigo.trim() });
    setOcupado(false);
    if (r.error) return setError(r.error);
    setPidiendo("no");
    setCodigo("");
    alCambiar();
  }

  async function reactivar() {
    const si = await confirmar({
      titulo: "¿Reactivar el torneo?",
      texto: "Se podrán volver a apuntar resultados.",
      aceptar: "Reactivar",
    });
    if (!si) return;
    setOcupado(true);
    setError("");
    const { error } = await supabase.from("torneos").update({ cancelado_en: null }).eq("id", torneo.id);
    setOcupado(false);
    if (error) return setError(error.message);
    alCambiar();
  }

  async function borrar() {
    setOcupado(true);
    setError("");
    const { error } = await supabase.from("torneos").delete().eq("id", torneo.id);
    if (error) {
      setOcupado(false);
      setError(error.message);
      return;
    }
    router.push("/");
  }

  return (
    <section className="mb-8 zona-peligro">
      <div className="mb-4">
        <h3 className="titulo-3 mb-1 text-arcilla-oscura">{cancelado ? "Reactivar torneo" : "Cancelar torneo"}</h3>
        <p className="mb-2 text-sm text-suave">
          {cancelado
            ? "El torneo vuelve a estar activo y se pueden apuntar resultados otra vez."
            : "El torneo queda congelado: se conservan jugadores, partidos y resultados, pero no se podrán apuntar más resultados ni añadir jugadores. Es reversible: puedes reactivarlo cuando quieras."}
        </p>
        {cancelado ? (
          <button onClick={reactivar} disabled={ocupado} className="btn-secundario">
            Reactivar torneo
          </button>
        ) : pidiendo === "no" ? (
          <button onClick={pedirCodigo} disabled={ocupado} className="btn-secundario">
            {ocupado ? "Enviando código…" : "Cancelar torneo…"}
          </button>
        ) : (
          <div className="flex flex-col gap-2">
            <label className="etiqueta">
              Te hemos enviado un código de 6 cifras a tu correo. Escríbelo para confirmar:
              <input
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                className="campo mt-1 w-full"
              />
            </label>
            <div className="flex gap-2">
              <button onClick={confirmarCancelacion} disabled={ocupado || codigo.length !== 6} className="btn-primario">
                {ocupado ? "Comprobando…" : "Cancelar el torneo"}
              </button>
              <button onClick={() => { setPidiendo("no"); setCodigo(""); setError(""); }} className="btn-secundario">
                Volver
              </button>
            </div>
          </div>
        )}
      </div>

      {torneo.pagado_en ? (
        <p className="text-sm text-suave">
          Los torneos pagados no se pueden borrar: si ya no los necesitas, cancélalos. Para cualquier otra cosa, escribe a info@gorondia.com.
        </p>
      ) : (
      <div>
        <h3 className="titulo-3 mb-1 text-arcilla-oscura">Borrar torneo para siempre</h3>
        <p className="mb-2 text-sm text-suave">
          Se eliminan el torneo, sus jugadores inscritos, todos los partidos y todos los resultados.{" "}
          <strong>No se puede deshacer.</strong> Si solo quieres dejar de usarlo, es mejor cancelarlo.
        </p>
        {!confirmando ? (
          <button
            onClick={() => setConfirmando(true)}
            className="btn-primario"
          >
            Borrar torneo…
          </button>
        ) : (
          <div className="flex flex-col gap-2">
            <label className="etiqueta">
              Para confirmar, escribe el nombre del torneo: <strong>{torneo.nombre}</strong>
              <input
                value={escrito}
                onChange={(e) => setEscrito(e.target.value)}
                className="campo mt-1 w-full"
                autoComplete="off"
              />
            </label>
            <div className="flex gap-2">
              <button
                onClick={borrar}
                disabled={ocupado || escrito.trim() !== torneo.nombre.trim()}
                className="btn-primario"
              >
                {ocupado ? "Borrando…" : "Borrar definitivamente"}
              </button>
              <button
                onClick={() => {
                  setConfirmando(false);
                  setEscrito("");
                }}
                className="btn-secundario"
              >
                No borrar
              </button>
            </div>
          </div>
        )}
      </div>
      )}
      {error && <p className="mt-3 text-sm text-arcilla-oscura">{error}</p>}
    </section>
  );
}
