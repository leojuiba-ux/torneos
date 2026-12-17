"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import { useConfirmar } from "@/app/components/confirmar";

type Permisos = { administrador?: boolean; lanzamiento_gratis?: boolean };

function usePermisos() {
  const { user } = useUser();
  const [p, setP] = useState<Permisos | null>(null);
  useEffect(() => {
    if (user) supabase.rpc("mis_permisos").then(({ data }) => setP((data ?? null) as Permisos | null));
  }, [user]);
  return { p, setP };
}

// Aviso para cualquier persona con sesión: ahora mismo crear torneos es gratis.
export function AvisoLanzamiento() {
  const { p } = usePermisos();
  if (!p?.lanzamiento_gratis) return null;
  return (
    <p className="tarjeta bg-[#F4FBD3] text-sm leading-relaxed">
      <strong>Lanzamiento gratuito.</strong> Durante el lanzamiento, crear torneos es gratis. Más adelante tendrán el precio de la tabla.
    </p>
  );
}

// Solo lo ve el gestor: activa o desactiva el lanzamiento gratuito.
export function InterruptorLanzamiento() {
  const { p, setP } = usePermisos();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const confirmar = useConfirmar();
  if (!p?.administrador) return null;
  const activo = Boolean(p.lanzamiento_gratis);

  async function cambiar() {
    const si = await confirmar(
      activo
        ? {
            titulo: "¿Lanzar el pago?",
            texto: "Desde ahora los torneos de jugadores se pagarán con Stripe y los planes Suplente, Titular y Crack se podrán contratar. Comprueba que Stripe está en modo real.",
            aceptar: "Lanzar el pago",
            peligro: true,
          }
        : {
            titulo: "¿Volver al lanzamiento gratuito?",
            texto: "Los torneos nuevos volverán a ser gratis y los planes dejarán de poder contratarse.",
            aceptar: "Volver a gratis",
          }
    );
    if (!si) return;
    setOcupado(true);
    setError("");
    const { error } = await supabase.rpc("cambiar_lanzamiento_gratis", { p_activo: !activo });
    setOcupado(false);
    if (error) return setError(error.message);
    setP({ ...p, lanzamiento_gratis: !activo });
  }

  return (
    <section className="tarjeta flex flex-col gap-2">
      <span className="text-xs font-semibold uppercase tracking-[0.12em] text-suave">Solo gestor</span>
      <p className="text-sm font-semibold">Lanzamiento gratuito: {activo ? "ACTIVADO" : "DESACTIVADO"}</p>
      <p className="text-sm leading-relaxed text-suave">
        {activo
          ? "Los torneos nuevos de cualquier persona se activan sin pagar (hasta 100 jugadores) y los planes Suplente, Titular y Crack aún no se pueden contratar. Los borradores que ya existan siguen pidiendo pago."
          : "Los torneos nuevos de jugadores se crean como borrador y se pagan con Stripe, y los planes Suplente, Titular y Crack ya se pueden contratar. Asegúrate de tener Stripe en modo real."}
      </p>
      <button type="button" onClick={cambiar} disabled={ocupado} className="btn-ajuste self-start">
        {ocupado ? "Guardando…" : activo ? "Lanzar el pago" : "Volver al lanzamiento gratuito"}
      </button>
      {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
    </section>
  );
}
