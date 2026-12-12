"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";

type Permisos = { administrador: boolean; puede_crear: boolean };

// Muestra qué papel tiene tu cuenta. Los permisos reales los decide la base de datos.
export function RolCuenta() {
  const { user } = useUser();
  const [permisos, setPermisos] = useState<Permisos | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase.rpc("mis_permisos").then(({ data }) => setPermisos((data ?? null) as Permisos | null));
  }, [user]);

  if (!user || !permisos) return null;

  const rol = permisos.administrador ? "Gestor" : permisos.puede_crear ? "Organizador" : "Jugador";
  const texto = permisos.administrador
    ? "Puedes crear torneos y decidir quién más puede hacerlo."
    : permisos.puede_crear
      ? "Puedes crear torneos. Si organizas alguno, lo gestionas desde Mis torneos."
      : "Puedes apuntarte a torneos y jugar, y crear los tuyos pagando cada uno. Si organizas muchos, pide ser organizador en info@gorondia.com.";

  return (
    <section className="tarjeta flex flex-col gap-2">
      <span className="text-xs font-semibold uppercase tracking-[0.12em] text-suave">Tu rol en Rondia</span>
      <span className="flex items-center gap-2.5">
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${permisos.administrador ? "bg-arcilla text-white" : permisos.puede_crear ? "bg-lima text-bosque" : "bg-[#EFE5D6] text-suave"}`}>
          {rol}
        </span>
      </span>
      <p className="text-sm leading-relaxed text-suave">{texto}</p>
      {permisos.administrador && (
        <Link href="/admin/organizadores" className="btn-ajuste self-start">Gestionar organizadores</Link>
      )}
    </section>
  );
}

// Botón solo para el gestor, en el perfil de otro jugador con cuenta: dar o quitar permiso para crear torneos.
export function PermisoOrganizador({ jugadorId, nombre }: { jugadorId: string; nombre: string }) {
  const { user } = useUser();
  const [admin, setAdmin] = useState(false);
  const [es, setEs] = useState<boolean | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    supabase.rpc("mis_permisos").then(({ data }) => {
      const esAdmin = Boolean((data as { administrador?: boolean } | null)?.administrador);
      setAdmin(esAdmin);
      if (esAdmin) supabase.rpc("organizador_de_jugador", { p_jugador: jugadorId }).then(({ data }) => setEs(data === true));
    });
  }, [user, jugadorId]);

  if (!admin || es === null) return null;

  async function alternar() {
    setOcupado(true);
    setError("");
    const { error } = await supabase.rpc("cambiar_organizador_jugador", { p_jugador: jugadorId, p_permitir: !es });
    setOcupado(false);
    if (error) setError(error.message);
    else setEs(!es);
  }

  return (
    <section className="tarjeta flex flex-col gap-2">
      <span className="text-xs font-semibold uppercase tracking-[0.12em] text-suave">Solo gestor</span>
      <p className="text-sm leading-relaxed text-suave">
        {es
          ? `${nombre} puede crear torneos.`
          : `${nombre} no puede crear torneos todavía.`}
      </p>
      <button type="button" onClick={alternar} disabled={ocupado} className={es ? "btn-secundario self-start" : "btn-verde self-start"}>
        {ocupado ? "Guardando…" : es ? "Quitar permiso para crear torneos" : "Dar permiso para crear torneos"}
      </button>
      {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
    </section>
  );
}
