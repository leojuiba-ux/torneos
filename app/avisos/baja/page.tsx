"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Cargando from "@/app/components/cargando";

// Enlace «Dejar de recibir avisos» de los correos: funciona sin iniciar sesión.
// Abrir el enlace no cambia nada; hay que pulsar el botón (así los antivirus de correo no te dan de baja sin querer).
export default function BajaPage() {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido />
    </Suspense>
  );
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function Contenido() {
  const token = useSearchParams().get("t") ?? "";
  const [estado, setEstado] = useState<"inicio" | "enviando" | "hecho" | "error">("inicio");

  async function darDeBaja() {
    setEstado("enviando");
    const { data, error } = await supabase.rpc("baja_avisos", { p_token: token });
    setEstado(error || data !== true ? "error" : "hecho");
  }

  const valido = UUID.test(token);

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1 className="titulo-1">Avisos por correo</h1>
      {!valido || estado === "error" ? (
        <>
          <p className="caja-aviso text-sm">Este enlace no es válido o ya no funciona. Puedes cambiar tus avisos desde tu perfil.</p>
          <Link href="/perfil/avisos" className="btn-verde self-start">Ir a mis avisos</Link>
        </>
      ) : estado === "hecho" ? (
        <>
          <p className="tarjeta text-sm leading-relaxed">
            Listo: no te enviaremos más avisos de plazos, resultados, resúmenes ni de tu plan. Los correos necesarios (el código para entrar
            y las invitaciones a un torneo) seguirán llegando.
          </p>
          <p className="text-sm text-suave">Si cambias de idea, puedes volver a activarlos en la pestaña Cuenta, sección Avisos y notificaciones.</p>
          <Link href="/" className="btn-verde self-start">Ir a Rondia</Link>
        </>
      ) : (
        <>
          <p className="text-sm leading-relaxed text-suave">
            ¿Quieres dejar de recibir los avisos de plazos, resultados y resúmenes semanales de Rondia?
          </p>
          <button type="button" onClick={darDeBaja} disabled={estado === "enviando"} className="btn-primario self-start">
            {estado === "enviando" ? "Un momento…" : "Dejar de recibir avisos"}
          </button>
        </>
      )}
    </main>
  );
}
