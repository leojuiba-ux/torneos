"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import { useConfirmar } from "@/app/components/confirmar";
import Cargando from "@/app/components/cargando";

type Organizador = { user_id: string; correo: string; creado_en: string };

// Solo el gestor puede usar esta página. La comprobación de verdad está en la base de datos:
// aunque alguien abra la página a mano, las funciones rechazan cualquier llamada que no sea del gestor.
export default function OrganizadoresPage() {
  const { user, loading } = useUser();
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [lista, setLista] = useState<Organizador[]>([]);
  const [correo, setCorreo] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const confirmar = useConfirmar();

  async function cargar() {
    const { data, error } = await supabase.rpc("listar_organizadores");
    if (error) {
      setError(error.message);
      return;
    }
    setLista((data ?? []) as Organizador[]);
  }

  useEffect(() => {
    if (!user) return;
    supabase.rpc("mis_permisos").then(({ data }) => {
      const esAdmin = Boolean((data as { administrador?: boolean } | null)?.administrador);
      setAdmin(esAdmin);
      if (esAdmin) cargar();
    });
  }, [user]);

  async function autorizar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMensaje("");
    const { error } = await supabase.rpc("autorizar_organizador", { p_correo: correo });
    if (error) {
      setError(error.message);
      return;
    }
    setMensaje(`${correo} ya puede crear torneos.`);
    setCorreo("");
    cargar();
  }

  async function quitar(id: string, correoQuitado: string) {
    const si = await confirmar({
      titulo: `¿Quitar a ${correoQuitado}?`,
      texto: "Ya no podrá crear torneos nuevos, pero conserva los que ya organiza.",
      aceptar: "Quitar",
      peligro: true,
    });
    if (!si) return;
    setError("");
    setMensaje("");
    const { error } = await supabase.rpc("quitar_organizador", { p_user: id });
    if (error) setError(error.message);
    else {
      setMensaje(`${correoQuitado} ya no puede crear torneos.`);
      cargar();
    }
  }

  if (loading || (user && admin === null)) return <Cargando />;
  if (!user || !admin)
    return (
      <main className="mx-auto max-w-md p-6">
        <p className="mb-4">Esta página no está disponible.</p>
        <Link href="/" className="btn-primario">Volver</Link>
      </main>
    );

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <Link href="/" className="enlace-volver">Mis torneos</Link>
      <h1 className="titulo-1">Organizadores</h1>
      <p className="text-sm leading-relaxed text-suave">
        Solo tú decides quién puede crear torneos. La persona debe tener ya una cuenta confirmada en Rondia. Quien organiza
        un torneo solo puede gestionar los suyos.
      </p>

      <form onSubmit={autorizar} className="tarjeta flex flex-col gap-3">
        <label className="etiqueta">
          Correo de la persona
          <input
            type="email"
            required
            maxLength={254}
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            placeholder="correo@ejemplo.com"
            className="campo"
          />
        </label>
        <button className="btn-primario">Autorizar como organizadora</button>
      </form>

      {error && <p className="caja-aviso text-sm">{error}</p>}
      {mensaje && <p className="text-sm font-semibold text-bosque">{mensaje}</p>}

      <section className="tarjeta flex flex-col gap-2.5">
        <h2 className="titulo-2">Autorizadas ({lista.length})</h2>
        {lista.length === 0 && <p className="text-sm text-suave">Todavía nadie más puede crear torneos.</p>}
        {lista.map((o) => (
          <div key={o.user_id} className="flex items-center justify-between gap-3 border-b pb-2.5 last:border-0">
            <span className="min-w-0 truncate text-sm">{o.correo}</span>
            <button type="button" onClick={() => quitar(o.user_id, o.correo)} className="shrink-0 text-sm font-semibold text-arcilla-oscura underline">
              Quitar
            </button>
          </div>
        ))}
      </section>
    </main>
  );
}
