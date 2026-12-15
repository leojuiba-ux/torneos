"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import Cargando from "@/app/components/cargando";
import { nombrePlan } from "@/lib/planes";

type Plan = {
  user_id: string; correo: string; plan: string; torneos_ano: number; usados: number;
  jugadores_ano: number | null; jugadores_usados: number; desde: string; hasta: string | null;
};

const fecha = (d: string) => new Date(d).toLocaleDateString("es-ES");

// Solo el gestor. La comprobación real está en la base de datos: las funciones rechazan a cualquier otra persona.
export default function ClubesPage() {
  const { user, loading } = useUser();
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [lista, setLista] = useState<Plan[]>([]);
  const [correo, setCorreo] = useState("");
  const [torneos, setTorneos] = useState("40");
  const [jugadores, setJugadores] = useState("1000");
  const [sinLimite, setSinLimite] = useState(false);
  const [meses, setMeses] = useState("12");
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function cargar() {
    const { data, error } = await supabase.rpc("listar_planes");
    if (error) return setError(error.message);
    setLista((data ?? []) as Plan[]);
  }

  useEffect(() => {
    if (!user) return;
    supabase.rpc("mis_permisos").then(({ data }) => {
      const esAdmin = Boolean((data as { administrador?: boolean } | null)?.administrador);
      setAdmin(esAdmin);
      if (esAdmin) cargar();
    });
  }, [user]);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMensaje("");
    setOcupado(true);
    const { error } = await supabase.rpc("asignar_plan_club", {
      p_correo: correo,
      p_torneos: Number(torneos),
      p_jugadores: sinLimite ? null : Number(jugadores),
      p_meses: Number(meses),
    });
    setOcupado(false);
    if (error) return setError(error.message);
    setMensaje(`${correo} tiene ahora un plan Wild Card de ${torneos} torneos durante ${meses} meses.`);
    setCorreo("");
    cargar();
  }

  if (loading || (user && admin === null)) return <Cargando />;
  if (!user || !admin)
    return (
      <main className="mx-auto max-w-2xl p-6">
        <p className="mb-4">Esta página es solo para el gestor.</p>
        <Link href="/" className="btn-verde">Ir al inicio</Link>
      </main>
    );

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 p-6 lg:max-w-5xl">
      <Link href="/perfil" className="enlace-volver">Cuenta</Link>
      <h1 className="titulo-1">Planes de club</h1>
      <p className="text-sm leading-relaxed text-suave">
        Da un plan Wild Card a una persona que ya tenga cuenta en Rondia. El plan termina cuando se agota lo primero: los torneos, los
        jugadores o el tiempo. Si ya tenía un plan, este lo sustituye.
      </p>

      <form onSubmit={guardar} className="tarjeta flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Correo del club u organizador
          <input type="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} className="campo" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Torneos
            <input type="number" required min={1} max={1000} value={torneos} onChange={(e) => setTorneos(e.target.value)} className="campo" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Meses de duración
            <input type="number" required min={1} max={60} value={meses} onChange={(e) => setMeses(e.target.value)} className="campo" />
          </label>
        </div>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Jugadores (suma de todos sus torneos)
          <input type="number" required={!sinLimite} disabled={sinLimite} min={1} max={100000} value={jugadores} onChange={(e) => setJugadores(e.target.value)} className="campo disabled:opacity-50" />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={sinLimite} onChange={(e) => setSinLimite(e.target.checked)} className="h-5 w-5 accent-[#14532D]" />
          Sin límite de jugadores
        </label>
        <button type="submit" disabled={ocupado} className="btn-verde self-start">{ocupado ? "Guardando…" : "Dar plan Wild Card"}</button>
        {mensaje && <p className="text-sm font-semibold text-bosque">{mensaje}</p>}
        {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
      </form>

      <h2 className="titulo-2">Planes en vigor</h2>
      {lista.length === 0 ? (
        <p className="text-sm text-suave">Todavía no hay planes contratados ni asignados.</p>
      ) : (
        <ul className="flex flex-col gap-2.5 lg:grid lg:grid-cols-2">
          {lista.map((p) => (
            <li key={p.user_id} className="tarjeta flex flex-col gap-0.5 text-sm">
              <span className="break-all font-semibold">{p.correo}</span>
              <span className="font-display text-lg font-bold uppercase text-bosque">{nombrePlan(p.plan)}</span>
              <span className="text-suave">Torneos: {p.usados} de {p.torneos_ano}</span>
              <span className="text-suave">Jugadores: {p.jugadores_usados}{p.jugadores_ano !== null ? ` de ${p.jugadores_ano}` : " (sin límite)"}</span>
              <span className="text-suave">Desde {fecha(p.desde)}{p.hasta ? ` · hasta ${fecha(p.hasta)}` : ""}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
