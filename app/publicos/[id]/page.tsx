"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import Cargando from "@/app/components/cargando";
import { useConfirmar } from "@/app/components/confirmar";
import { llamarApi } from "@/app/torneos/[id]/api";
import { NOMBRE_TIPO, nombreProvincia, type TorneoPublico } from "@/lib/provincias";
import { AvisoPremios, ListaPremios } from "@/app/components/premios";
import { reglas, textoFormato } from "@/lib/deportes";

export default function Page() {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido />
    </Suspense>
  );
}

function Contenido() {
  const { id } = useParams<{ id: string }>();
  const { user, loading } = useUser();
  const confirmar = useConfirmar();
  const [t, setT] = useState<TorneoPublico | null | undefined>(undefined);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    const { data } = await supabase.rpc("torneos_publicos", { p_torneo: id });
    setT((data as TorneoPublico[] | null)?.[0] ?? null);
  }, [id]);
  useEffect(() => {
    if (user) cargar();
  }, [user, cargar]);

  async function pedir() {
    const si = await confirmar({
      titulo: "¿Pedir unirte?",
      texto: "El organizador verá tu nombre, tu foto, tu provincia y municipio y cuántos partidos has jugado y ganado. No verá tu correo.",
      aceptar: "Enviar solicitud",
    });
    if (!si) return;
    setOcupado(true);
    setError("");
    const r = await llamarApi("/api/solicitudes", { torneoId: id });
    if (r.error) setError(r.error);
    await cargar();
    setOcupado(false);
  }

  async function retirar() {
    setOcupado(true);
    await supabase.rpc("retirar_solicitud", { p_torneo: id });
    await cargar();
    setOcupado(false);
  }

  if (loading) return <Cargando />;
  if (!user)
    return (
      <main className="mx-auto max-w-2xl lg:max-w-5xl p-6">
        <p className="mb-4">Entra para ver este torneo.</p>
        <Link href="/login" className="btn-primario">Entrar</Link>
      </main>
    );
  if (t === undefined) return <Cargando />;

  if (t === null)
    return (
      <main className="mx-auto flex max-w-2xl lg:max-w-5xl flex-col gap-4 p-6">
        <Link href="/publicos" className="enlace-volver">Públicos</Link>
        <p>Este torneo no existe o ya no es público.</p>
      </main>
    );

  const lleno = t.plazas_max !== null && t.inscritos >= t.plazas_max;
  const datos: [string, string][] = [
    ["Dónde", [t.lugar, t.municipio, nombreProvincia(t.provincia)].filter(Boolean).join(", ") + (t.km ? ` (≈ ${t.km} km)` : "")],
    ["Organiza", [t.organizador, t.organizacion].filter(Boolean).join(" · ") || "—"],
    ["Deporte", reglas(t.deporte).nombre],
    ["Formato", `${NOMBRE_TIPO[t.tipo]}${t.modalidad === "dobles" ? " · Dobles" : ""}`],
    ["Partidos", textoFormato(t.deporte, t.sets_por_partido, t.juegos_por_set)],
    ["Empieza", t.fecha_inicio ? new Date(`${t.fecha_inicio}T00:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "long" }) : "Sin fecha"],
    ["Plazas", t.plazas_max ? `${t.inscritos} de ${t.plazas_max}` : `${t.inscritos} apuntados (sin límite)`],
  ];

  return (
    <main className="mx-auto flex max-w-2xl lg:max-w-5xl flex-col gap-4 p-6">
      <Link href="/publicos" className="enlace-volver">Públicos</Link>
      <div className="hero">
        <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-lima">Torneo público</p>
        <h1 className="titulo-hero">{t.nombre}</h1>
      </div>
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
      <div className="flex flex-col gap-4">
      <dl className="tarjeta flex flex-col divide-y !py-1">
        {datos.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2.5 text-sm">
            <dt className="text-suave">{k}</dt>
            <dd className="text-right font-semibold">{v}</dd>
          </div>
        ))}
      </dl>
      {t.premios && (
        <section className="tarjeta flex flex-col gap-3">
          <h2 className="titulo-3">Premios</h2>
          <ListaPremios premios={t.premios} />
          <AvisoPremios />
        </section>
      )}
      </div>
      <div className="flex flex-col gap-4">
      {t.soy_organizador || t.mi_estado === "dentro" ? (
        <Link href={`/torneos/${t.id}`} className="btn-verde">{t.soy_organizador ? "Gestionar torneo" : "Ver el torneo"}</Link>
      ) : t.mi_estado === "pendiente" ? (
        <div className="tarjeta flex flex-col items-center gap-2 bg-[#F4FBD3] text-center">
          <p className="font-semibold">Solicitud enviada</p>
          <p className="text-sm text-suave">Te avisaremos cuando el organizador responda.</p>
          <button type="button" onClick={retirar} disabled={ocupado} className="btn-secundario">Retirar solicitud</button>
        </div>
      ) : t.mi_estado === "rechazada" ? (
        <p className="caja-aviso text-sm">El organizador no ha aceptado tu solicitud.</p>
      ) : !t.abierto ? (
        <p className="caja-aviso text-sm">Las inscripciones están cerradas.</p>
      ) : lleno ? (
        <p className="caja-aviso text-sm">El torneo está completo.</p>
      ) : (
        <button type="button" onClick={pedir} disabled={ocupado} className="btn-primario">{ocupado ? "Enviando…" : "Pedir unirme"}</button>
      )}
      {error && <p className="caja-aviso text-sm">{error}</p>}

      <p className="text-xs leading-relaxed text-suave">
        Vas a jugar con personas que quizá no conoces: queda en sitios públicos o clubes y, si eres menor, ve acompañado y avisa a tu familia.
        Rondia no comprueba la identidad de nadie.{" "}
        <a href={`mailto:info@gorondia.com?subject=Denunciar torneo ${t.id}`} className="font-semibold underline">Denunciar este torneo</a>
      </p>
      </div>
      </div>
    </main>
  );
}
