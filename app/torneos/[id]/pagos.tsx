"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useConfirmar } from "@/app/components/confirmar";
import { llamarApi } from "./api";
import type { Torneo } from "./tipos";

export function AmpliarTorneo({ torneo, numJugadores, esperando }: { torneo: Torneo; numJugadores: number; esperando: boolean }) {
  const max = torneo.max_jugadores as number;
  const opciones = [1, 2, 3, 4].map((k) => max + 10 * k).filter((t) => t <= 100);
  const [tope, setTope] = useState(opciones[0] ?? max);
  const [abierto, setAbierto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  async function pagar() {
    setOcupado(true);
    setError("");
    const r = await llamarApi<{ url?: string }>("/api/pagos/ampliar", { torneoId: torneo.id, tope });
    if (!r.url) {
      setOcupado(false);
      setError(r.error ?? "No se pudo iniciar el pago.");
      return;
    }
    window.location.href = r.url;
  }

  if (opciones.length === 0) return null;
  return (
    <section className="mb-6 tarjeta">
      <p className="text-sm">
        Tu pago cubre hasta <strong>{max}</strong> jugadores · apuntados: <strong>{numJugadores}</strong>
      </p>
      {esperando && <p className="mt-2 caja-aviso text-sm">Estamos confirmando tu pago… el nuevo límite aparecerá en unos segundos.</p>}
      {!abierto ? (
        <button type="button" onClick={() => setAbierto(true)} className="btn-secundario mt-2">
          Ampliar jugadores
        </button>
      ) : (
        <div className="mt-3 flex flex-col gap-2">
          <label className="etiqueta">
            Ampliar hasta
            <select value={tope} onChange={(e) => setTope(Number(e.target.value))} className="campo">
              {opciones.map((t) => (
                <option key={t} value={t}>
                  {t} jugadores · +{precioEuros(t) - precioEuros(max)} €
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-2">
            <button type="button" onClick={pagar} disabled={ocupado} className="btn-primario">
              {ocupado ? "Abriendo el pago…" : "Pagar la diferencia"}
            </button>
            <button type="button" onClick={() => setAbierto(false)} className="btn-secundario">
              Cancelar
            </button>
          </div>
          {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
        </div>
      )}
    </section>
  );
}

// El precio mostrado es orientativo: el que se cobra lo calcula el servidor con los jugadores apuntados.
export function precioEuros(n: number) {
  return n <= 16 ? 10 : 10 + 5 * Math.ceil((n - 16) / 10);
}

export function PagarTorneo({ torneo, numJugadores, esperandoPago }: { torneo: Torneo; numJugadores: number; esperandoPago: boolean }) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [descartando, setDescartando] = useState(false);
  const confirmar = useConfirmar();

  // En un torneo público se paga cuando ya se han cerrado las inscripciones.
  const sinCerrar = torneo.publico && !torneo.inscripciones_cerradas_en;

  async function pagar() {
    setOcupado(true);
    setError("");
    const r = await llamarApi<{ url?: string }>("/api/pagos/crear-sesion", { torneoId: torneo.id });
    if (!r.url) {
      setOcupado(false);
      setError(r.error ?? "No se pudo iniciar el pago.");
      return;
    }
    window.location.href = r.url;
  }

  async function descartar() {
    const si = await confirmar({
      titulo: "¿Descartar el borrador?",
      texto: "Se borrará este torneo y los jugadores que hayas añadido.",
      aceptar: "Descartar",
      peligro: true,
    });
    if (!si) return;
    setDescartando(true);
    const { error } = await supabase.from("torneos").delete().eq("id", torneo.id);
    if (error) {
      setDescartando(false);
      setError(error.message);
      return;
    }
    router.push("/");
  }

  const caduca = torneo.borrador_expira
    ? new Date(torneo.borrador_expira).toLocaleString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })
    : null;

  if (esperandoPago) {
    return <p className="mb-6 caja-aviso text-sm">Estamos confirmando tu pago… En unos segundos el torneo se activará solo.</p>;
  }
  return (
    <section className="mb-6 tarjeta">
      <h2 className="titulo-2 mb-1">Torneo sin activar</h2>
      <p className="mb-3 text-sm leading-relaxed text-suave">
        Configura el torneo y añade a tus jugadores. Cuando estés listo, págalo para activarlo: entonces podrás generar el
        calendario y se enviarán las invitaciones. {caduca && <>Si no lo pagas, se borrará el {caduca}.</>}
      </p>
      <p className="mb-3 text-sm">
        Jugadores apuntados: <strong>{numJugadores}</strong>
        {numJugadores >= 2 && (
          <>
            {" · "}Precio: <strong>{precioEuros(numJugadores)} €</strong>
          </>
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        <button onClick={pagar} disabled={ocupado || numJugadores < 2 || sinCerrar} className="btn-primario">
          {ocupado ? "Abriendo el pago…" : "Pagar y activar el torneo"}
        </button>
        <button onClick={descartar} disabled={descartando} className="btn-secundario">
          Descartar borrador
        </button>
      </div>
      {sinCerrar && <p className="mt-2 text-xs font-semibold text-suave">Torneo público: podrás pagar cuando cierres las inscripciones.</p>}
      {numJugadores < 2 && <p className="mt-2 text-xs text-suave">Añade al menos 2 jugadores para poder pagar.</p>}
      <p className="mt-3 text-xs text-suave">
        10 € hasta 16 jugadores · 15 € hasta 26 · 20 € hasta 36 · +5 € por cada 10 más. ¿Organizas muchos torneos? Pide ser
        organizador en info@gorondia.com.
      </p>
      {error && <p className="mt-2 text-sm text-arcilla-oscura">{error}</p>}
    </section>
  );
}
