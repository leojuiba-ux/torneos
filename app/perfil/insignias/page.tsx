"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import Cargando from "@/app/components/cargando";
import { cargarInsignias } from "@/app/components/insignias";
import { GRUPOS_INSIGNIAS, INSIGNIAS, type InsigniaGanada } from "@/lib/insignias";

export default function InsigniasPage() {
  const { user, loading } = useUser();
  const [ganadas, setGanadas] = useState<InsigniaGanada[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    supabase.rpc("ver_mi_perfil").then(({ data }) => {
      const id = (data as { id?: string } | null)?.id;
      if (!id) return setGanadas([]);
      cargarInsignias(id).then(setGanadas);
    });
  }, [user]);

  async function visibilidad(slug: string | null, visible: boolean) {
    setError("");
    const antes = ganadas;
    setGanadas((g) => (g ?? []).map((i) => (slug === null || i.slug === slug ? { ...i, visible } : i)));
    const { error } = await supabase.rpc("cambiar_visibilidad_insignia", { p_slug: slug, p_visible: visible });
    if (error) {
      setGanadas(antes);
      setError(error.message);
    }
  }

  if (loading) return <Cargando />;
  if (!user)
    return (
      <main className="mx-auto max-w-2xl p-6">
        <p className="mb-4">Entra para ver tus insignias.</p>
        <Link href="/login" className="btn-primario">Entrar</Link>
      </main>
    );
  if (ganadas === null) return <Cargando />;

  const tengo = new Map(ganadas.map((i) => [i.slug, i]));

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 p-6 lg:max-w-5xl">
      <Link href="/perfil" className="enlace-volver">Cuenta</Link>
      <h1 className="titulo-1">Insignias</h1>
      <p className="text-sm leading-relaxed text-suave">
        Las insignias se consiguen jugando y organizando. Tú decides cuáles ven los demás en tu perfil: solo se enseñan a quien
        puede ver tu perfil y solo las que dejes visibles.
      </p>
      <p className="text-sm font-semibold">
        {ganadas.length} de {INSIGNIAS.length} conseguidas
      </p>
      {ganadas.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ajuste" onClick={() => visibilidad(null, true)}>Mostrar todas</button>
          <button type="button" className="btn-ajuste" onClick={() => visibilidad(null, false)}>Ocultar todas</button>
        </div>
      )}
      {error && <p className="caja-aviso text-sm">{error}</p>}

      {GRUPOS_INSIGNIAS.map((g) => (
        <section key={g.id} className="flex flex-col gap-2.5">
          <h2 className="titulo-2">{g.titulo}</h2>
          <ul className="flex flex-col gap-2.5 lg:grid lg:grid-cols-2">
            {INSIGNIAS.filter((i) => i.grupo === g.id).map((i) => {
              const g2 = tengo.get(i.slug);
              return (
                <li key={i.slug} className={`tarjeta flex items-center gap-3 ${g2 ? "" : "opacity-60"}`}>
                  <span className={`text-3xl ${g2 ? "" : "grayscale"}`} aria-hidden="true">{i.icono}</span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="font-semibold text-bosque">{i.nombre}</span>
                    <span className="text-[13px] leading-snug text-suave">{i.texto}</span>
                    {g2 && <span className="text-xs text-suave">Conseguida el {new Date(g2.obtenida_en).toLocaleDateString("es-ES")}</span>}
                  </span>
                  {g2 ? (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={g2.visible}
                      aria-label={`Mostrar ${i.nombre} en mi perfil`}
                      onClick={() => visibilidad(i.slug, !g2.visible)}
                      className={`relative h-[26px] w-[46px] shrink-0 rounded-full transition-colors ${g2.visible ? "bg-bosque" : "bg-campo"}`}
                    >
                      <span className={`absolute top-[3px] h-5 w-5 rounded-full bg-white transition-all ${g2.visible ? "right-[3px]" : "left-[3px]"}`} />
                    </button>
                  ) : (
                    <span className="shrink-0 text-xs font-semibold text-suave">Por conseguir</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}
