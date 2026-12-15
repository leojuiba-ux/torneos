"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import Cargando from "@/app/components/cargando";
import { NOMBRE_TIPO, PROVINCIAS, nombreProvincia, type TorneoPublico } from "@/lib/provincias";
import { Copa } from "@/app/components/premios";
import { reglas } from "@/lib/deportes";

const RADIOS = [
  { km: 0, texto: "Mi provincia" },
  { km: 100, texto: "100 km" },
  { km: 200, texto: "200 km" },
  { km: 400, texto: "400 km" },
  { km: -1, texto: "Toda España" },
];
const CLAVE = "rondia-filtro-publicos";
const chip = "rounded-full border-[1.5px] px-3.5 py-1.5 text-[13px] font-semibold cursor-pointer";

type Filtro = { modo: "radio" | "provincias"; radio: number; provincias: string[] };

function leerFiltro(): Filtro {
  try {
    const f = JSON.parse(localStorage.getItem(CLAVE) ?? "null") as Filtro | null;
    if (f && Array.isArray(f.provincias)) return f;
  } catch {}
  return { modo: "radio", radio: -1, provincias: [] };
}

export default function TorneosPublicos() {
  const { user, loading } = useUser();
  const [lista, setLista] = useState<TorneoPublico[] | null>(null);
  const [miProvincia, setMiProvincia] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<Filtro>({ modo: "radio", radio: -1, provincias: [] });
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    setFiltro(leerFiltro());
    supabase.rpc("torneos_publicos").then(({ data, error }) => {
      if (error) return setError("No se han podido cargar los torneos. Prueba a recargar la página.");
      setLista(data as TorneoPublico[]);
    });
    supabase.rpc("mi_jugador_id").then(({ data: id }) => {
      if (id) supabase.from("ubicacion_jugador").select("provincia").eq("jugador_id", id).maybeSingle().then(({ data }) => setMiProvincia(data?.provincia ?? null));
    });
  }, [user]);

  function cambiar(f: Filtro) {
    setFiltro(f);
    try {
      localStorage.setItem(CLAVE, JSON.stringify(f));
    } catch {}
  }

  if (loading) return <Cargando />;
  if (!user)
    return (
      <main className="mx-auto max-w-2xl lg:max-w-6xl p-6">
        <p className="mb-4">Entra para ver los torneos públicos.</p>
        <Link href="/login" className="btn-primario">Entrar</Link>
      </main>
    );

  const visibles = (lista ?? []).filter((t) => {
    if (filtro.modo === "provincias") return filtro.provincias.length === 0 || filtro.provincias.includes(t.provincia);
    if (filtro.radio < 0 || !miProvincia) return true;
    return t.provincia === miProvincia || (filtro.radio > 0 && t.km !== null && t.km <= filtro.radio);
  });

  return (
    <main className="mx-auto flex w-full max-w-2xl lg:max-w-6xl flex-col gap-3.5 p-6">
      <h1 className="titulo-1">Torneos públicos</h1>

      <section className="tarjeta flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-1 rounded-[12px] bg-arena p-1">
          {([["radio", "Por distancia"], ["provincias", "Elegir sitios"]] as const).map(([m, t]) => (
            <button key={m} type="button" aria-pressed={filtro.modo === m} onClick={() => cambiar({ ...filtro, modo: m })}
              className={`cursor-pointer rounded-[9px] py-2 text-sm font-semibold ${filtro.modo === m ? "bg-bosque text-white" : "text-suave"}`}>
              {t}
            </button>
          ))}
        </div>
        {filtro.modo === "radio" ? (
          miProvincia ? (
            <>
              <div className="flex flex-wrap gap-2">
                {RADIOS.map((r) => (
                  <button key={r.km} type="button" aria-pressed={filtro.radio === r.km} onClick={() => cambiar({ ...filtro, radio: r.km })}
                    className={`${chip} ${filtro.radio === r.km ? "!border-bosque bg-lima text-bosque" : "bg-white text-suave"}`}>
                    {r.texto}
                  </button>
                ))}
              </div>
              <p className="text-xs text-suave">Distancia aproximada entre provincias, desde {nombreProvincia(miProvincia)}.</p>
            </>
          ) : (
            <p className="text-sm text-suave">
              Para filtrar por distancia, <Link href="/ajustes/ubicacion" className="font-semibold text-bosque underline">pon tu provincia</Link>.
            </p>
          )
        ) : (
          <>
            <select value="" aria-label="Añadir provincia" className="campo"
              onChange={(e) => e.target.value && cambiar({ ...filtro, provincias: [...filtro.provincias, e.target.value] })}>
              <option value="">Añadir provincia…</option>
              {PROVINCIAS.filter(([c]) => !filtro.provincias.includes(c)).map(([c, n]) => <option key={c} value={c}>{n}</option>)}
            </select>
            <div className="flex flex-wrap gap-2">
              {filtro.provincias.map((c) => (
                <button key={c} type="button" onClick={() => cambiar({ ...filtro, provincias: filtro.provincias.filter((x) => x !== c) })}
                  className={`${chip} !border-bosque bg-lima text-bosque`} aria-label={`Quitar ${nombreProvincia(c)}`}>
                  {nombreProvincia(c)} ✕
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      {error && <p className="caja-aviso text-sm">{error}</p>}
      {!lista && !error && <Cargando enLinea />}
      {lista && visibles.length === 0 && (
        <div className="rounded-[14px] border-2 border-dashed border-campo bg-white px-5 py-6 text-center">
          <p className="font-semibold">No hay torneos abiertos aquí</p>
          <p className="mt-1 text-sm text-suave">Amplía la zona o crea el primero.</p>
          <Link href="/torneos/nuevo" className="btn-primario mt-3">Crear torneo</Link>
        </div>
      )}
      {visibles.length > 0 && (
      <div className="flex flex-col gap-3.5 lg:grid lg:grid-cols-3 lg:items-start">
      {visibles.map((t) => {
        const lleno = t.plazas_max !== null && t.inscritos >= t.plazas_max;
        const etiqueta = t.soy_organizador ? "Lo organizas" : t.mi_estado === "dentro" ? "Estás dentro" : t.mi_estado === "pendiente" ? "Solicitud enviada" : lleno ? "Completo" : null;
        return (
          <Link key={t.id} href={`/publicos/${t.id}`} className="flex flex-col gap-2 rounded-[14px] border bg-white p-4 hover:bg-white/60">
            <span className="flex items-start gap-2.5">
              {t.logo_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={t.logo_url} alt="" className="h-10 w-10 shrink-0 rounded-lg border bg-white object-contain" />
              )}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[17px] font-semibold">{t.nombre}</span>
                <span className="text-[13px] text-suave">{[t.municipio, nombreProvincia(t.provincia)].filter(Boolean).join(", ")}</span>
              </span>
              {t.km !== null && <span className="pildora whitespace-nowrap bg-[#EFE5D6] font-semibold text-suave">{t.km === 0 ? "Tu provincia" : `≈ ${t.km} km`}</span>}
            </span>
            <span className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
              <span className="rounded-full bg-[#EFE5D6] px-2.5 py-1 text-suave">{reglas(t.deporte).nombre}</span>
              <span className="rounded-full bg-[#EFE5D6] px-2.5 py-1 text-suave">{NOMBRE_TIPO[t.tipo]}</span>
              {t.modalidad === "dobles" && <span className="rounded-full bg-[#EFE5D6] px-2.5 py-1 text-suave">Dobles</span>}
              <span className="rounded-full bg-lima px-2.5 py-1 text-bosque">{t.inscritos}{t.plazas_max ? ` / ${t.plazas_max}` : ""} jugadores</span>
              {t.premios && <span className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-bosque px-2.5 py-0.5 text-bosque"><Copa className="h-3.5 w-3.5" />Premios</span>}
              {etiqueta && <span className="ml-auto rounded-full bg-bosque px-2.5 py-1 text-white">{etiqueta}</span>}
            </span>
          </Link>
        );
      })}
      </div>
      )}
    </main>
  );
}
