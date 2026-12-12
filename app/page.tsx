"use client";

import Link from "next/link";
import { useUser } from "@/lib/use-user";
import MisTorneos from "./components/mis-torneos";
import AvisoInstalar from "./components/aviso-instalar";
import AvisoNotificaciones from "./components/aviso-notificaciones";
import Cargando from "@/app/components/cargando";

function Landing() {
  return (
    <main className="mx-auto max-w-2xl p-6">
      <div className="hero mb-6 flex flex-col gap-3 p-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-lima">Round It</p>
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

export default function Home() {
  const { user, loading } = useUser();

  // Mientras se comprueba la sesión: el visitante ya ve la presentación (se pinta con el propio HTML);
  // quien ya entró ve «Cargando…» (la clase solo-sesion se activa antes de pintar si hay sesión).
  if (loading) {
    return (
      <>
        <div className="solo-visitante"><Landing /></div>
        <div className="solo-sesion"><Cargando /></div>
      </>
    );
  }
  if (!user) return <Landing />;
  return (
    <>
      <AvisoInstalar />
      <AvisoNotificaciones />
      <MisTorneos userId={user.id} />
    </>
  );
}
