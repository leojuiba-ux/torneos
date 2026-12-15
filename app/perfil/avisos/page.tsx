"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import NotificacionesMovil from "@/app/components/notificaciones-movil";
import Cargando from "@/app/components/cargando";

type Avisos = { plazos: boolean; resultados: boolean; resumen: boolean; organizo: boolean };

function Interruptor({ activo, alCambiar, etiqueta }: { activo: boolean; alCambiar: () => void; etiqueta: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={etiqueta}
      onClick={alCambiar}
      className={`relative h-[26px] w-[46px] shrink-0 rounded-full transition-colors ${activo ? "bg-bosque" : "bg-campo"}`}
    >
      <span className={`absolute top-[3px] h-5 w-5 rounded-full bg-white transition-all ${activo ? "right-[3px]" : "left-[3px]"}`} />
    </button>
  );
}

export default function AvisosPage() {
  const { user, loading } = useUser();
  const [a, setA] = useState<Avisos | null>(null);
  const [error, setError] = useState("");
  const [tienePlan, setTienePlan] = useState(false);
  const [avisoPlan, setAvisoPlan] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase.rpc("mis_permisos").then(({ data }) => {
      const c = (data as { cupo?: { organizador?: boolean; ilimitado?: boolean } } | null)?.cupo;
      if (c?.organizador && !c.ilimitado) {
        setTienePlan(true);
        supabase.rpc("mi_aviso_plan").then(({ data }) => setAvisoPlan(data !== false));
      }
    });
    supabase.rpc("mis_avisos").then(({ data, error }) => {
      if (error) setError(error.message);
      else setA(((data ?? []) as Avisos[])[0] ?? null);
    });
  }, [user]);

  async function cambiar(campo: "plazos" | "resultados" | "resumen") {
    if (!a) return;
    const nuevo = { ...a, [campo]: !a[campo] };
    setA(nuevo); // se ve al instante; si falla, se deshace
    setError("");
    const { error } = await supabase.rpc("guardar_avisos", {
      p_plazos: nuevo.plazos, p_resultados: nuevo.resultados, p_resumen: nuevo.resumen,
    });
    if (error) {
      setA(a);
      setError(error.message);
    }
  }

  async function cambiarPlan() {
    const nuevo = !avisoPlan;
    setAvisoPlan(nuevo);
    setError("");
    const { error } = await supabase.rpc("guardar_aviso_plan", { p_activo: nuevo });
    if (error) {
      setAvisoPlan(!nuevo);
      setError(error.message);
    }
  }

  if (loading) return <Cargando />;
  if (!user)
    return (
      <main className="mx-auto max-w-2xl lg:max-w-5xl p-6">
        <p className="mb-4">Entra para cambiar tus avisos.</p>
        <Link href="/login" className="btn-primario">Entrar</Link>
      </main>
    );

  const filas: { campo: "plazos" | "resultados" | "resumen"; titulo: string; texto: string }[] = [
    { campo: "plazos", titulo: "Recordatorios de plazo", texto: "Dos días antes de que venza un partido tuyo, y un aviso si el plazo se pasa." },
    { campo: "resultados", titulo: "Resultados de mis partidos", texto: "Cuando tu rival apunta un resultado, para que lo confirmes o lo corrijas." },
    { campo: "resumen", titulo: "Resumen semanal de mis torneos", texto: "Solo si organizas: cada lunes, cómo va cada torneo y qué partidos van retrasados." },
  ];

  return (
    <main className="mx-auto flex max-w-2xl lg:max-w-5xl flex-col gap-4 p-6">
      <Link href="/perfil" className="enlace-volver">Cuenta</Link>
      <h1 className="titulo-1">Avisos</h1>
      <p className="text-sm leading-relaxed text-suave">
        Te avisamos solo cuando hace falta para que el torneo no se pare. Puedes apagar lo que no quieras: lo que elijas aquí vale
        para los correos y para las notificaciones del móvil.
      </p>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
      <div className="flex flex-col gap-4">
      <NotificacionesMovil />

      <div className="tarjeta flex flex-col gap-3.5">
        {a === null && !error && <Cargando enLinea />}
        {a &&
          filas.map((f, i) => (
            <div key={f.campo} className={`flex items-center justify-between gap-3.5 ${i < filas.length - 1 ? "border-b pb-3.5" : ""}`}>
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold">{f.titulo}</span>
                <span className="text-[13px] leading-snug text-suave">{f.texto}</span>
              </span>
              <Interruptor activo={a[f.campo]} alCambiar={() => cambiar(f.campo)} etiqueta={f.titulo} />
            </div>
          ))}
        {a && tienePlan && (
          <div className="flex items-center justify-between gap-3.5 border-t pt-3.5">
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold">Avisos de mi plan</span>
              <span className="text-[13px] leading-snug text-suave">Un correo cuando tu plan está a punto de terminar (por fecha, torneos o jugadores) y cuando termina.</span>
            </span>
            <Interruptor activo={avisoPlan} alCambiar={cambiarPlan} etiqueta="Avisos de mi plan" />
          </div>
        )}
      </div>
      {error && <p className="caja-aviso text-sm">{error}</p>}

      </div>
      <div className="flex flex-col gap-4">
      <div className="tarjeta flex flex-col gap-1.5 bg-[#FBF1E3]">
        <span className="text-[13px] font-semibold">Todo viene activado</span>
        <span className="text-[13px] leading-relaxed text-suave">
          Cada correo lleva abajo un enlace «Dejar de recibir avisos» que lo apaga sin tener que entrar. Un correo como máximo al
          día por torneo.
        </span>
      </div>
      <p className="text-xs leading-relaxed text-suave">
        Los correos de entrada (el código para acceder) y la invitación a un torneo no se pueden apagar: son necesarios para usar Rondia.
      </p>
      </div>
      </div>
    </main>
  );
}
