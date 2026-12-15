"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import { llamarApi } from "@/app/torneos/[id]/api";
import { PLANES, WILD_CARD, euros, nombrePlan, precioPorTorneo, type Plan } from "@/lib/planes";

type Cupo = {
  organizador?: boolean; ilimitado?: boolean; anual?: number; usados?: number; restantes?: number; renueva?: string | null; plan?: string | null;
  caducado?: boolean; fin_por?: "tiempo" | "torneos" | "jugadores" | null; jugadores_anual?: number | null; jugadores_usados?: number; jugadores_restantes?: number | null;
};
type Permisos = { administrador?: boolean; lanzamiento_gratis?: boolean; cupo?: Cupo };

const fecha = (d: string) => new Date(d).toLocaleDateString("es-ES");

// Resumen de lo que tiene contratado la persona (solo si ha entrado y es organizadora).
function TuPlan({ cupo }: { cupo: Cupo }) {
  if (!cupo.organizador || cupo.ilimitado) return null;
  const hasta = cupo.renueva ? ` hasta el ${fecha(cupo.renueva)}` : "";
  const motivo =
    cupo.fin_por === "tiempo" ? `Tu plan caducó${cupo.renueva ? ` el ${fecha(cupo.renueva)}` : ""}.`
    : cupo.fin_por === "torneos" ? "Has usado todos los torneos de tu plan."
    : cupo.fin_por === "jugadores" ? "Has usado todos los jugadores de tu plan."
    : null;
  return (
    <section className="tarjeta flex flex-col gap-1">
      <span className="text-xs font-semibold uppercase tracking-[0.12em] text-suave">Tu plan</span>
      <p className="font-display text-xl font-bold uppercase text-bosque">{nombrePlan(cupo.plan)}</p>
      {motivo ? (
        <p className="text-sm leading-relaxed text-suave">{motivo} Puedes renovarlo o ampliarlo abajo, o seguir pagando cada torneo.</p>
      ) : (
        <p className="text-sm leading-relaxed text-suave">
          Te quedan {cupo.restantes ?? 0} de {cupo.anual ?? 0} torneos
          {cupo.jugadores_anual != null ? ` y ${cupo.jugadores_restantes ?? 0} de ${cupo.jugadores_anual} jugadores` : ""}
          {hasta}. El plan termina cuando se agote lo primero.
        </p>
      )}
    </section>
  );
}

function TarjetaPlan({ plan, gratis, conSesion, actual, onComprar, ocupado }: {
  plan: Plan; gratis: boolean; conSesion: boolean; actual: boolean; onComprar: (p: Plan) => void; ocupado: string | null;
}) {
  return (
    <section className={`tarjeta flex flex-col gap-2 ${plan.destacado ? "!border-2 !border-bosque" : ""}`}>
      <span className="flex items-baseline justify-between gap-2">
        <span className="font-display text-2xl font-bold uppercase text-bosque">{plan.nombre}</span>
        {plan.destacado && <span className="rounded-full bg-lima px-2.5 py-0.5 text-xs font-semibold text-bosque">El más elegido</span>}
      </span>
      <p className="text-sm text-suave">{plan.lema}</p>
      <p className="flex items-baseline gap-1.5">
        <span className="font-display text-3xl font-bold text-bosque">{euros(plan.precioCents)}</span>
        <span className="text-sm text-suave">al año</span>
      </p>
      <ul className="flex list-disc flex-col gap-0.5 pl-5 text-sm leading-relaxed">
        <li><strong>{plan.torneos} torneos</strong> al año ({precioPorTorneo(plan)} cada uno)</li>
        <li>Hasta <strong>{plan.jugadores} jugadores</strong> en total entre todos tus torneos</li>
        <li>{plan.ahorro} % de ahorro frente a pagar cada torneo</li>
        <li>Hasta 100 jugadores por torneo sin pagar extra</li>
        <li>Insignia {plan.nombre} en tu perfil</li>
      </ul>
      {actual ? (
        <p className="text-sm font-semibold text-bosque">Es tu plan actual</p>
      ) : !conSesion ? (
        <Link href="/login" className="btn-ajuste self-start">Entra para contratarlo</Link>
      ) : gratis ? (
        <p className="text-sm font-semibold text-suave">Disponible cuando termine el lanzamiento gratuito.</p>
      ) : (
        <button type="button" onClick={() => onComprar(plan)} disabled={ocupado !== null} className="btn-verde self-start">
          {ocupado === plan.slug ? "Abriendo el pago…" : `Contratar ${plan.nombre}`}
        </button>
      )}
    </section>
  );
}

export function TarjetasPlanes() {
  const { user } = useUser();
  const [p, setP] = useState<Permisos | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [resultado, setResultado] = useState<string | null>(null);

  useEffect(() => {
    if (user) supabase.rpc("mis_permisos").then(({ data }) => setP((data ?? null) as Permisos | null));
    queueMicrotask(() => setResultado(new URLSearchParams(window.location.search).get("plan")));
  }, [user]);

  async function comprar(plan: Plan) {
    setOcupado(plan.slug);
    setError("");
    const r = await llamarApi<{ url?: string }>("/api/pagos/plan", { plan: plan.slug });
    if (!r.url) {
      setOcupado(null);
      setError(r.error ?? "No se pudo iniciar el pago.");
      return;
    }
    window.location.href = r.url;
  }

  const gratis = p === null ? true : Boolean(p.lanzamiento_gratis);
  const cupo = p?.cupo;
  const planActual = cupo && !cupo.fin_por ? cupo.plan : null;

  return (
    <>
      {resultado === "ok" && (
        <p className="tarjeta bg-[#F4FBD3] text-sm leading-relaxed">
          <strong>¡Pago recibido!</strong> Tu plan se activa en unos segundos. Si no lo ves, recarga la página.
        </p>
      )}
      {resultado === "cancelado" && <p className="caja-aviso text-sm leading-relaxed">Has cancelado el pago. No se ha cobrado nada.</p>}
      {user && p?.lanzamiento_gratis && (
        <p className="tarjeta bg-[#F4FBD3] text-sm leading-relaxed">
          <strong>Lanzamiento gratuito.</strong> Ahora crear torneos es gratis. Los planes se podrán contratar cuando termine.
        </p>
      )}
      {cupo && <TuPlan cupo={cupo} />}
      <p className="text-sm leading-relaxed">
        Los planes son para quien organiza con frecuencia. Pagas una vez al año y creas los torneos que incluya tu plan, hasta llegar a su bolsa de jugadores: el plan termina cuando se agota lo primero. También puedes
        seguir pagando torneo a torneo.
      </p>
      {PLANES.map((pl) => (
        <TarjetaPlan key={pl.slug} plan={pl} gratis={gratis} conSesion={Boolean(user)} actual={planActual === pl.slug} onComprar={comprar} ocupado={ocupado} />
      ))}
      <section className="tarjeta flex flex-col gap-2 border-dashed">
        <span className="font-display text-2xl font-bold uppercase text-bosque">{WILD_CARD.nombre}</span>
        <p className="text-sm text-suave">{WILD_CARD.lema}</p>
        <p className="text-sm leading-relaxed">
          ¿Te quedas corto con 60 torneos o necesitas algo distinto? Pacta con Rondia el precio y el número de torneos que te encajen.
        </p>
        <a href={`mailto:${WILD_CARD.correo}`} className="btn-ajuste self-start">Escríbenos</a>
      </section>
      <p className="text-sm leading-relaxed text-suave">
        Si se acaban los torneos o los jugadores de tu plan, puedes seguir creando más pagando cada uno aparte. El plan dura un año desde que lo contratas y no se
        renueva solo.
      </p>
      {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
    </>
  );
}
