"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import PerfilVista, { PerfilPrivado } from "@/app/components/perfil-vista";
import type { Perfil } from "@/lib/perfil";
import Cargando from "@/app/components/cargando";

// useParams necesita un <Suspense> alrededor en esta versión de Next (cacheComponents activado).
export default function PerfilPublicoPage() {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido />
    </Suspense>
  );
}

function Contenido() {
  const { alias } = useParams<{ alias: string }>();
  const [perfil, setPerfil] = useState<Perfil | null>(null);

  useEffect(() => {
    supabase.rpc("ver_perfil_por_alias", { p_alias: decodeURIComponent(alias) }).then(({ data }) => setPerfil(data as Perfil));
  }, [alias]);

  return (
    <main className="mx-auto flex max-w-2xl lg:max-w-5xl flex-col gap-4 p-6">
      <Link href="/" className="enlace-volver">Rondia</Link>
      {perfil === null ? <Cargando enLinea /> : perfil.disponible ? <PerfilVista perfil={perfil} /> : <PerfilPrivado />}
    </main>
  );
}
