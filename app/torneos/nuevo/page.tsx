"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";

export default function NuevoTorneoPage() {
  const router = useRouter();
  const { user, loading } = useUser();
  const [nombre, setNombre] = useState("");
  const [organizacion, setOrganizacion] = useState("");
  const [sets, setSets] = useState("3");
  const [juegos, setJuegos] = useState("6");
  const [fechaInicio, setFechaInicio] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (nombre.trim().length < 2) {
      setError("El nombre del torneo debe tener al menos 2 letras.");
      return;
    }
    setGuardando(true);
    setError("");

    const { data, error } = await supabase
      .from("torneos")
      .insert({
        nombre: nombre.trim(),
        organizacion: organizacion.trim() || null,
        deporte: "tenis",
        creado_por: user.id, // la regla de seguridad exige que sea tu propio usuario
        fecha_inicio: fechaInicio || null,
        sets_por_partido: Number(sets),
        juegos_por_set: Number(juegos),
      })
      .select("id")
      .single();

    if (error || !data) {
      setError(error?.message ?? "No se ha podido crear el torneo");
      setGuardando(false);
      return;
    }
    router.push(`/torneos/${data.id}`);
  }

  if (loading) return <main className="mx-auto max-w-md p-6">Cargando…</main>;

  if (!user) {
    return (
      <main className="mx-auto max-w-md p-6">
        <p className="mb-4">Para crear un torneo tienes que entrar primero.</p>
        <Link href="/login" className="btn-primario">
          Entrar
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md p-6">
      <Link href="/" className="enlace-volver">← Mis torneos</Link>
      <h1 className="titulo-1 mb-4 mt-2">Nuevo torneo</h1>

      <form onSubmit={crear} className="flex flex-col gap-4">
        <label className="etiqueta">
          Nombre
          <input
            required
            minLength={2}
            maxLength={80}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Liga de enero"
            className="campo"
          />
        </label>

        <label className="etiqueta">
          Organización o club (opcional)
          <input
            maxLength={80}
            value={organizacion}
            onChange={(e) => setOrganizacion(e.target.value)}
            placeholder="Club de Tenis Cocentaina"
            className="campo"
          />
          <span className="text-xs font-normal text-suave">
            Se mostrará en la cabecera del torneo, en tu lista y en el correo de invitación.
          </span>
        </label>

        <label className="etiqueta">
          Partidos al mejor de
          <select value={sets} onChange={(e) => setSets(e.target.value)} className="campo">
            <option value="1">1 set</option>
            <option value="3">3 sets</option>
            <option value="5">5 sets</option>
          </select>
        </label>

        <label className="etiqueta">
          Juegos por set
          <input
            type="number"
            min={1}
            max={10}
            required
            value={juegos}
            onChange={(e) => setJuegos(e.target.value)}
            className="campo"
          />
        </label>

        <label className="etiqueta">
          Fecha de inicio (opcional)
          <input
            type="date"
            value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)}
            className="campo"
          />
        </label>

        <button disabled={guardando} className="btn-primario">
          {guardando ? "Creando…" : "Crear torneo"}
        </button>
        {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
      </form>
    </main>
  );
}
