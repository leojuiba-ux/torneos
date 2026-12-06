"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import PerfilVista, { PerfilPrivado } from "@/app/components/perfil-vista";
import type { Perfil } from "@/lib/perfil";
import { PermisoOrganizador } from "@/app/components/rol-cuenta";

// useParams necesita un <Suspense> alrededor en esta versión de Next (cacheComponents activado).
export default function JugadorPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-2xl p-6">Cargando…</main>}>
      <Contenido />
    </Suspense>
  );
}

function Contenido() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, loading } = useUser();
  const [perfil, setPerfil] = useState<Perfil | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase.rpc("ver_perfil", { p_jugador: id }).then(({ data }) => setPerfil(data as Perfil));
  }, [id, user]);

  if (loading) return <main className="mx-auto max-w-2xl p-6">Cargando…</main>;
  if (!user)
    return (
      <main className="mx-auto max-w-2xl p-6">
        <p className="mb-4">Entra para ver este perfil.</p>
        <Link href="/login" className="btn-primario">Entrar</Link>
      </main>
    );

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 p-6">
      <button type="button" onClick={() => router.back()} className="enlace-volver self-start">← Volver</button>
      {perfil === null ? <p>Cargando…</p> : perfil.disponible ? <PerfilVista perfil={perfil} /> : <PerfilPrivado />}
      {id && perfil?.disponible && !perfil.es_yo && <PermisoOrganizador jugadorId={id} nombre={perfil.nombre ?? ""} />}
    </main>
  );
}
