"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import { NIVELES, type Nivel, type Perfil, type Privacidad } from "@/lib/perfil";
import Cargando from "@/app/components/cargando";

const BLOQUES: { clave: keyof Privacidad; titulo: string; ayuda: string }[] = [
  { clave: "perfil", titulo: "Que existe mi perfil", ayuda: "Si es privado, ni siquiera se encuentra tu alias." },
  { clave: "ubicacion", titulo: "Mi ubicación", ayuda: "Provincia y municipio. Si pides unirte a un torneo, su organizador la ve igualmente." },
  { clave: "resumen", titulo: "Mis números", ayuda: "Partidos, victorias, sets y juegos." },
  { clave: "torneos", titulo: "Mis torneos", ayuda: "Dónde has jugado y cómo quedaste." },
  { clave: "historial", titulo: "Historial de partidos", ayuda: "Cada partido con su marcador." },
  { clave: "cara_a_cara", titulo: "Cara a cara", ayuda: "Tu balance contra cada rival." },
];

// Qué vería alguien según tu configuración (sin preguntar a la base de datos: es la misma regla).
function vista(p: Privacidad, quien: "companero" | "desconocido") {
  const ok = (n: Nivel) => n === "publico" || (quien === "companero" && n === "companeros");
  if (!ok(p.perfil)) return null;
  return BLOQUES.filter((b) => b.clave !== "perfil" && ok(p[b.clave] ?? "yo")).map((b) => b.titulo);
}

export default function PrivacidadPage() {
  const { user, loading } = useUser();
  const [p, setP] = useState<Privacidad | null>(null);
  const [jugadorId, setJugadorId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [quien, setQuien] = useState<"companero" | "desconocido">("desconocido");

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from("privacidad_jugador").select("*").maybeSingle(),
      supabase.rpc("ver_mi_perfil"),
    ]).then(([pr, me]) => {
      setP(pr.data as Privacidad | null);
      setJugadorId((me.data as Perfil | null)?.id ?? null);
    });
  }, [user]);

  async function cambiar(clave: keyof Privacidad, valor: Nivel) {
    if (!p || !jugadorId) return;
    const anterior = p;
    setP({ ...p, [clave]: valor });
    setError("");
    const { error } = await supabase.from("privacidad_jugador").update({ [clave]: valor }).eq("jugador_id", jugadorId);
    if (error) {
      setP(anterior);
      setError(error.message);
    }
  }

  if (loading) return <Cargando />;
  if (!user)
    return (
      <main className="mx-auto max-w-2xl lg:max-w-5xl p-6">
        <Link href="/login" className="btn-primario">Entrar</Link>
      </main>
    );
  if (!p) return <Cargando />;

  const visto = vista(p, quien);

  return (
    <main className="mx-auto flex max-w-2xl lg:max-w-5xl flex-col gap-4 p-6">
      <Link href="/perfil" className="enlace-volver">Cuenta</Link>
      <h1 className="titulo-1">Privacidad</h1>
      <p className="text-sm leading-relaxed text-suave">
        Por defecto todo es privado: solo lo ves tú. Elige qué puede ver cada persona. Tu correo nunca se muestra, salvo
        al organizador que te invita a su torneo.
      </p>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
      <div className="tarjeta flex flex-col gap-3.5">
        {BLOQUES.map((b) => (
          <div key={b.clave} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={`sel-${b.clave}`} className="text-sm font-semibold">{b.titulo}</label>
              <select
                id={`sel-${b.clave}`}
                value={p[b.clave]}
                onChange={(e) => cambiar(b.clave, e.target.value as Nivel)}
                className="rounded-[10px] border border-campo bg-arena px-2.5 py-1.5 text-[13px] font-semibold"
              >
                {NIVELES.map((n) => (
                  <option key={n.valor} value={n.valor}>{n.texto}</option>
                ))}
              </select>
            </div>
            <span className="text-xs text-suave">{b.ayuda}</span>
          </div>
        ))}
        {error && <p className="caja-aviso text-sm">{error}</p>}
      </div>

      <div className="flex flex-col gap-4">
      <div className="tarjeta flex flex-col gap-2">
        <span className="text-sm font-semibold">Las tres opciones</span>
        <span className="text-[13px] leading-relaxed text-suave">
          <b>Solo yo:</b> nadie más lo ve.<br />
          <b>Mis compañeros:</b> quien haya compartido algún torneo contigo.<br />
          <b>Cualquiera:</b> toda persona con tu enlace.
        </span>
      </div>

      <div className="hero flex flex-col gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.1em] text-lima">
          Así te ve {quien === "desconocido" ? "un desconocido" : "un compañero"}
        </span>
        {visto === null ? (
          <span className="text-sm leading-relaxed text-[#E8EFD8]">
            «Este perfil es privado.» Nadie ve tu nombre, tus números ni tus torneos.
          </span>
        ) : (
          <span className="text-sm leading-relaxed text-[#E8EFD8]">
            Ve tu nombre{p.perfil === "publico" ? " y tu alias" : ""}
            {visto.length > 0 ? `, y además: ${visto.join(", ").toLowerCase()}.` : ". El resto está en privado."}
          </span>
        )}
        <button
          type="button"
          onClick={() => setQuien(quien === "desconocido" ? "companero" : "desconocido")}
          className="self-start rounded-[10px] border-2 border-lima px-3.5 py-2 text-sm font-semibold text-lima"
        >
          Ver como {quien === "desconocido" ? "compañero" : "desconocido"}
        </button>
      </div>

      <p className="text-xs leading-relaxed text-suave">
        Aunque tu perfil sea privado, en la clasificación de un torneo tus compañeros siempre verán tu nombre y los
        resultados de ese torneo. Es parte de jugar una liga.
      </p>
      </div>
      </div>
    </main>
  );
}
