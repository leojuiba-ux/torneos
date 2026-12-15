"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Perfil } from "@/lib/perfil";
import { BotonFavorito } from "./favoritos";
import Avatar from "./avatar";
import { InsigniasDe } from "./insignias";

const NOMBRES_BLOQUE: Record<string, string> = {
  resumen: "sus números",
  torneos: "sus torneos",
  historial: "su historial",
  cara_a_cara: "su cara a cara",
};

function Cifra({ valor, texto }: { valor: string | number; texto: string }) {
  return (
    <div className="flex-1 text-center">
      <div className="font-display text-[34px] font-bold leading-none text-bosque">{valor}</div>
      <div className="text-xs text-suave">{texto}</div>
    </div>
  );
}

// La base de datos solo la devuelve si la privacidad de esa persona lo permite.
function Ubicacion({ jugadorId }: { jugadorId: string }) {
  const [texto, setTexto] = useState<string | null>(null);
  useEffect(() => {
    supabase.rpc("ubicacion_visible", { p_jugador: jugadorId }).then(({ data }) => setTexto((data as string | null) ?? null));
  }, [jugadorId]);
  return texto ? <p className="tarjeta text-sm lg:col-span-2"><span className="text-suave">Juega en</span> <strong>{texto}</strong></p> : null;
}

function fechaCorta(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

// Pinta un perfil (el tuyo o el de otra persona) mostrando solo los bloques que la base de datos ha dejado pasar.
export default function PerfilVista({ perfil, sinCabecera = false }: { perfil: Perfil; sinCabecera?: boolean }) {
  const desde = perfil.miembro_desde
    ? new Date(perfil.miembro_desde).toLocaleDateString("es-ES", { month: "long", year: "numeric" })
    : "";
  const ocultos = (perfil.bloques_ocultos ?? []).map((b) => NOMBRES_BLOQUE[b]).filter(Boolean);
  const r = perfil.resumen;

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start">
      {!sinCabecera && (
        <div className="hero flex items-center gap-4 lg:col-span-2">
          <Avatar url={perfil.foto_url} nombre={perfil.nombre} tam={72} />
          <div className="min-w-0">
            {perfil.alias && (
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-lima">@{perfil.alias}</p>
            )}
            <h1 className="titulo-hero">{perfil.nombre}</h1>
            {perfil.es_yo && desde && <p className="mt-2 text-[13px] text-[#E8EFD8]">Jugando desde {desde}</p>}
          </div>
        </div>
      )}

      {perfil.id && <Ubicacion jugadorId={perfil.id} />}

      {perfil.id && <InsigniasDe jugadorId={perfil.id} esYo={perfil.es_yo} />}

      {!perfil.es_yo && perfil.id && <BotonFavorito jugadorId={perfil.id} nombre={perfil.nombre ?? "este jugador"} />}

      {r && (
        <section className="tarjeta flex flex-col gap-3">
          <h2 className="titulo-2">{perfil.es_yo ? "Mis números" : "Sus números"}</h2>
          {r.partidos === 0 ? (
            <p className="text-sm text-suave">Todavía no hay partidos jugados.</p>
          ) : (
            <>
              <div className="flex">
                <Cifra valor={r.partidos} texto="Partidos" />
                <Cifra valor={r.ganados} texto="Ganados" />
                <Cifra valor={`${r.porcentaje ?? 0}%`} texto="Victorias" />
              </div>
              <div className="flex">
                <Cifra valor={`${r.sets_ganados}–${r.sets_perdidos}`} texto="Sets" />
                <Cifra valor={`${r.juegos_ganados}–${r.juegos_perdidos}`} texto="Juegos" />
              </div>
            </>
          )}
        </section>
      )}

      {perfil.torneos && (
        <section className="tarjeta flex flex-col gap-2.5">
          <h2 className="titulo-2">Torneos</h2>
          {perfil.torneos.length === 0 && <p className="text-sm text-suave">Todavía no juega ningún torneo.</p>}
          {perfil.torneos.map((t, i) => (
            <div key={i} className="flex items-center justify-between gap-2">
              <span className="flex flex-col">
                <span className="font-semibold">{t.nombre}</span>
                <span className="text-[13px] text-suave">
                  {t.organizacion ? `${t.organizacion} · ` : ""}
                  {t.jugados > 0 ? `${t.posicion}.º` : "Sin partidos aún"}
                </span>
              </span>
              <span
                className={`pildora font-semibold ${t.campeon ? "bg-lima text-bosque" : "bg-borde text-suave"}`}
              >
                {t.campeon ? "Campeón" : t.finalizado ? "Terminado" : "En juego"}
              </span>
            </div>
          ))}
        </section>
      )}

      {perfil.historial && (
        <section className="tarjeta flex flex-col gap-2.5">
          <h2 className="titulo-2">Últimos partidos</h2>
          {perfil.historial.length === 0 && <p className="text-sm text-suave">Todavía no hay partidos jugados.</p>}
          {perfil.historial.map((p, i) => (
            <div key={i} className="flex items-center justify-between gap-2">
              <span>
                <span className="font-semibold">{p.rival}</span>{" "}
                <span className="text-suave">
                  · {p.torneo}
                  {p.fecha ? ` · ${fechaCorta(p.fecha)}` : ""}
                </span>
              </span>
              <span className={`whitespace-nowrap font-display text-lg font-bold ${p.gane ? "text-bosque" : "text-arcilla"}`}>
                {p.marcador} {p.gane ? "✓" : "✗"}
              </span>
            </div>
          ))}
        </section>
      )}

      {perfil.cara_a_cara && (
        <section className="tarjeta flex flex-col gap-2.5">
          <h2 className="titulo-2">Cara a cara</h2>
          {perfil.cara_a_cara.length === 0 && <p className="text-sm text-suave">Todavía no hay rivales.</p>}
          {perfil.cara_a_cara.map((c, i) => (
            <div key={i} className="flex justify-between gap-2">
              <span className="font-semibold">{c.rival}</span>
              <span>
                {c.ganados} {c.ganados === 1 ? "ganado" : "ganados"} · {c.perdidos}{" "}
                {c.perdidos === 1 ? "perdido" : "perdidos"}
              </span>
            </div>
          ))}
        </section>
      )}

      {!perfil.es_yo && ocultos.length > 0 && (
        <div className="tarjeta flex flex-col gap-1.5 bg-[#FBF1E3]">
          <span className="text-sm font-semibold">{perfil.nombre} mantiene en privado el resto</span>
          <span className="text-[13px] text-suave">
            {ocultos.join(", ").replace(/^./, (c) => c.toUpperCase())}.
          </span>
        </div>
      )}
    </div>
  );
}

export function PerfilPrivado() {
  return (
    <div className="tarjeta flex flex-col items-center gap-1.5 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-borde font-display text-[28px] font-bold text-suave">
        ?
      </span>
      <h2 className="titulo-2">Este perfil es privado</h2>
      <p className="text-sm leading-relaxed text-suave">
        No hay nada que mostrar. Si juegas en un torneo con esta persona, podrás ver lo que ella permita.
      </p>
    </div>
  );
}
