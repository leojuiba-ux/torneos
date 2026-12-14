"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import PerfilVista from "@/app/components/perfil-vista";
import type { Perfil } from "@/lib/perfil";
import Cargando from "@/app/components/cargando";

export default function EstadisticasPage() {
  const { user, loading } = useUser();
  const [perfil, setPerfil] = useState<Perfil | null>(null);

  useEffect(() => {
    if (user) supabase.rpc("ver_mi_perfil").then(({ data }) => setPerfil(data as Perfil));
  }, [user]);

  if (loading) return <Cargando />;
  if (!user)
    return (
      <main className="mx-auto max-w-2xl lg:max-w-5xl p-6">
        <p className="mb-4">Entra para ver tus estadísticas.</p>
        <Link href="/login" className="btn-primario">Entrar</Link>
      </main>
    );
  if (!perfil) return <Cargando />;

  return (
    <main className="mx-auto flex max-w-2xl lg:max-w-5xl flex-col gap-4 p-6">
      <Link href="/perfil" className="enlace-volver">Cuenta</Link>
      <h1 className="titulo-1">Estadísticas</h1>
      <PerfilVista perfil={perfil} sinCabecera />
    </main>
  );
}
