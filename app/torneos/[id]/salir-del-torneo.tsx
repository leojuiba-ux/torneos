"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useConfirmar } from "@/app/components/confirmar";

// Tarjeta para que un jugador abandone el torneo (solo si aún no ha jugado).
export default function SalirDelTorneo({ torneoId, yaHaJugado, cuadroHecho }: { torneoId: string; yaHaJugado: boolean; cuadroHecho: boolean }) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const confirmar = useConfirmar();

  async function salir() {
    const si = await confirmar({
      titulo: "¿Salir del torneo?",
      texto: "Se borrarán tus partidos pendientes y tus rivales dejarán de tenerlos. Para volver a entrar, el organizador tendrá que invitarte otra vez.",
      aceptar: "Salir",
      peligro: true,
    });
    if (!si) return;
    setOcupado(true);
    setError("");
    const { error } = await supabase.rpc("salir_del_torneo", { p_torneo: torneoId });
    if (error) {
      setOcupado(false);
      setError(error.message);
      return;
    }
    router.push("/");
  }

  return (
    <section className="tarjeta mb-8 flex flex-col gap-2.5">
      <h3 className="titulo-3">Salir del torneo</h3>
      {cuadroHecho ? (
        <p className="text-sm leading-relaxed text-suave">
          En una eliminatoria el cuadro ya está hecho y no se puede salir. Si hay algún problema, habla con el
          organizador.
        </p>
      ) : yaHaJugado ? (
        <p className="text-sm leading-relaxed text-suave">
          Ya has jugado un partido, así que no puedes salir del torneo. Si hay algún problema, habla con el
          organizador.
        </p>
      ) : (
        <>
          <p className="text-sm leading-relaxed text-suave">
            Puedes salir mientras no hayas jugado ningún partido. Se borrarán tus partidos pendientes y tus
            rivales dejarán de tenerlos. Si cambias de idea, el organizador tendrá que volver a invitarte.
          </p>
          <button onClick={salir} disabled={ocupado} className="btn-secundario self-start">
            {ocupado ? "Saliendo…" : "Salir del torneo"}
          </button>
        </>
      )}
      {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
    </section>
  );
}
