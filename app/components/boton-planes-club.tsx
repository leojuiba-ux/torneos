"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";

// Solo lo ve el gestor, en su perfil: entrada aparte para dar planes a clubes (no se mezcla con los cobros).
export default function BotonPlanesClub() {
  const { user } = useUser();
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    if (user) supabase.rpc("mis_permisos").then(({ data }) => setAdmin(Boolean((data as { administrador?: boolean } | null)?.administrador)));
  }, [user]);
  if (!admin) return null;
  return (
    <section className="tarjeta flex flex-col gap-2">
      <span className="text-xs font-semibold uppercase tracking-[0.12em] text-suave">Solo gestor</span>
      <p className="text-sm leading-relaxed text-suave">
        Da un plan Wild Card a un club o a un organizador: tú eliges los torneos, los jugadores y la duración. No pasa por Stripe.
      </p>
      <Link href="/admin/clubes" className="btn-ajuste self-start">Añadir plan de club</Link>
    </section>
  );
}
