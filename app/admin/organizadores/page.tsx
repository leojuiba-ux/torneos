"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import { useConfirmar } from "@/app/components/confirmar";
import Cargando from "@/app/components/cargando";

type Organizador = { user_id: string; correo: string; creado_en: string; torneos_ano: number; usados: number; renueva: string | null };

// Solo el gestor puede usar esta página. La comprobación de verdad está en la base de datos:
// aunque alguien abra la página a mano, las funciones rechazan cualquier llamada que no sea del gestor.
export default function OrganizadoresPage() {
  const { user, loading } = useUser();
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [lista, setLista] = useState<Organizador[]>([]);
  const [correo, setCorreo] = useState("");
  const [cupoNuevo, setCupoNuevo] = useState("10");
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
    const { error } = await supabase.rpc("autorizar_organizador", { p_correo: correo, p_torneos_ano: Number(cupoNuevo) });
    if (error) {
      setError(error.message);
      return;
    }
    setMensaje(`${correo} ya puede crear hasta ${cupoNuevo} torneos al año.`);
    setCorreo("");
    cargar();
  }

  async function cambiarCupo(o: Organizador) {
    const v = window.prompt(`Torneos al año para ${o.correo}:`, String(o.torneos_ano));
    if (v === null) return;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0 || n > 1000) return setError("Pon un número entero entre 0 y 1000.");
    const renovar = window.confirm("¿Empezar un año nuevo ahora (poner los torneos usados a 0)?\nAceptar = sí, Cancelar = mantener el periodo actual.");
    setError("");
    setMensaje("");
    const { error } = await supabase.rpc("cambiar_cupo_organizador", { p_user: o.user_id, p_torneos_ano: n, p_renovar: renovar });
    if (error) setError(error.message);
    else {
      setMensaje(`Cupo de ${o.correo}: ${n} al año.`);
      cargar();
    }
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
        <label className="etiqueta">
          Torneos que puede crear al año
          <input type="number" required min={0} max={1000} value={cupoNuevo} onChange={(e) => setCupoNuevo(e.target.value)} className="campo" />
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
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm">{o.correo}</span>
              <span className="text-xs text-suave">
                {o.usados} de {o.torneos_ano} torneos este año{o.renueva ? ` · se renueva el ${new Date(o.renueva).toLocaleDateString("es-ES")}` : ""}
              </span>
            </span>
            <span className="flex shrink-0 gap-3">
              <button type="button" onClick={() => cambiarCupo(o)} className="text-sm font-semibold text-bosque underline">
                Cupo
              </button>
              <button type="button" onClick={() => quitar(o.user_id, o.correo)} className="text-sm font-semibold text-arcilla-oscura underline">
                Quitar
              </button>
            </span>
          </div>
        ))}
      </section>
    </main>
  );
}
