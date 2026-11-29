"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";

type TorneoResumen = {
  id: string;
  nombre: string;
  deporte: string;
  creado_por: string;
  cancelado_en: string | null;
  organizacion: string | null;
};

export default function Home() {
  const { user, loading } = useUser();
  const [torneos, setTorneos] = useState<TorneoResumen[] | null>(null);

  useEffect(() => {
    if (!user) return;
    // Gracias a las reglas de seguridad, solo llegan los torneos que organizas o en los que juegas.
    supabase
      .from("torneos")
      .select("id, nombre, deporte, creado_por, cancelado_en, organizacion")
      .order("creado_en", { ascending: false })
      .then(({ data }) => setTorneos((data ?? []) as TorneoResumen[]));
  }, [user]);

  if (loading) return <main className="mx-auto max-w-2xl p-6">Cargando…</main>;

  if (!user) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <div className="hero mb-6 flex flex-col gap-3 p-6">
          <h1 className="titulo-hero">Tu liga, sin perseguir a nadie</h1>
          <p className="text-base leading-relaxed">
            Calendario, resultados y clasificación en un solo sitio. Se acabaron los mensajes de WhatsApp.
          </p>
        </div>
        <Link href="/login" className="btn-primario mb-6 block">
          Entrar
        </Link>
        <ol className="flex flex-col gap-2 text-sm text-suave">
          <li><strong className="text-bosque">1.</strong> El organizador crea el torneo y añade a los jugadores.</li>
          <li><strong className="text-bosque">2.</strong> A cada jugador le llega un correo con su código.</li>
          <li><strong className="text-bosque">3.</strong> Cada uno apunta sus resultados y la tabla se actualiza sola.</li>
        </ol>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="titulo-1">Mis torneos</h1>
        <Link href="/torneos/nuevo" className="btn-primario">
          Crear torneo
        </Link>
      </div>

      {torneos === null && <p>Cargando…</p>}
      {torneos !== null && torneos.length === 0 && (
        <p>Todavía no tienes torneos. Crea uno o espera a que te inviten.</p>
      )}

      <ul className="flex flex-col gap-3">
        {torneos?.map((t) => (
          <li key={t.id}>
            <Link
              href={`/torneos/${t.id}`}
              className="tarjeta flex items-center justify-between hover:bg-white/60"
            >
              <span className="flex flex-col gap-0.5">
                <span className={`font-semibold ${t.cancelado_en ? "line-through text-suave" : ""}`}>{t.nombre}</span>
                {t.organizacion && <span className="text-sm text-suave">{t.organizacion}</span>}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  t.cancelado_en
                    ? "bg-aviso text-arcilla-oscura"
                    : t.creado_por === user.id
                      ? "bg-lima text-bosque"
                      : "bg-borde text-suave"
                }`}
              >
                {t.cancelado_en ? "Cancelado" : t.creado_por === user.id ? "Organizador" : "Jugador"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
