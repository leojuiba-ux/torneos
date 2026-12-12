"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { invitar } from "./api";

// Formulario para añadir jugadores, con sugerencias de tus favoritos.
type Favorito = { id: string; nombre: string; alias: string | null };

function sinTildes(t: string) {
  return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

// Nombre con la parte escrita resaltada (como en el diseño: en color arcilla).
function Resaltado({ texto, buscado }: { texto: string; buscado: string }) {
  const i = sinTildes(texto).indexOf(sinTildes(buscado.trim()));
  if (i < 0 || !buscado.trim()) return <>{texto}</>;
  const f = i + buscado.trim().length;
  return (
    <>
      {texto.slice(0, i)}
      <span className="text-arcilla">{texto.slice(i, f)}</span>
      {texto.slice(f)}
    </>
  );
}

export default function InvitarForm({
  torneoId,
  yaDentro,
  alTerminar,
}: {
  torneoId: string;
  yaDentro: Set<string>;
  alTerminar: () => void;
}) {
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [favoritos, setFavoritos] = useState<Favorito[]>([]);
  const [elegido, setElegido] = useState<Favorito | null>(null);
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    supabase.rpc("mis_favoritos").then(({ data }) => setFavoritos((data ?? []) as Favorito[]));
  }, []);

  const q = sinTildes(nombre.trim());
  const sugerencias =
    q.length === 0
      ? []
      : favoritos
          .filter((f) => !yaDentro.has(f.id) && (sinTildes(f.nombre).includes(q) || sinTildes(f.alias ?? "").includes(q)))
          .slice(0, 5);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError("");
    setAviso("");
    const r = elegido
      ? await invitar(torneoId, elegido.nombre, "", false, elegido.id)
      : await invitar(torneoId, nombre, correo, false);
    setEnviando(false);
    if (r.error) {
      setError(r.error);
      return;
    }
    setAviso(
      r.enviado
        ? elegido
          ? `Añadido. Hemos avisado a ${elegido.nombre} por correo.`
          : `Añadido. Hemos enviado un correo a ${correo}.`
        : r.aviso ?? (!elegido && !correo.trim() ? "Añadido. No se ha enviado nada." : "Añadido.")
    );
    setNombre("");
    setCorreo("");
    setElegido(null);
    alTerminar();
    // El favorito recién añadido ya no se sugiere: se filtra solo con yaDentro.
  }

  return (
    <form onSubmit={enviar} className="tarjeta flex flex-col gap-3">
      <h3 className="titulo-3">Añadir jugador</h3>

      {elegido ? (
        <div className="flex items-center justify-between gap-3 rounded-[10px] bg-lima px-3.5 py-2.5 text-bosque">
          <span className="min-w-0 truncate font-semibold">
            ★ {elegido.nombre}
            {elegido.alias && <span className="font-normal"> @{elegido.alias}</span>}
          </span>
          <button
            type="button"
            onClick={() => {
              setElegido(null);
              setNombre("");
            }}
            className="shrink-0 text-sm font-semibold underline"
          >
            Cambiar
          </button>
        </div>
      ) : (
        <div className="relative">
          <input
            required
            maxLength={60}
            pattern=".*\S.*"
            title="Escribe un nombre"
            autoComplete="off"
            aria-label="Nombre del jugador"
            aria-autocomplete="list"
            aria-expanded={abierto && sugerencias.length > 0}
            value={nombre}
            onChange={(e) => {
              setNombre(e.target.value);
              setAbierto(true);
            }}
            onFocus={() => setAbierto(true)}
            onBlur={() => setAbierto(false)}
            onKeyDown={(e) => e.key === "Escape" && setAbierto(false)}
            placeholder="Nombre"
            className="campo w-full"
          />
          {abierto && sugerencias.length > 0 && (
            <ul
              role="listbox"
              aria-label="Tus favoritos"
              className="absolute left-0 right-0 z-10 mt-1 overflow-hidden rounded-[10px] border border-campo bg-white shadow-md"
            >
              <li className="bg-arena px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-suave">
                Tus favoritos
              </li>
              {sugerencias.map((f) => (
                <li key={f.id} role="option" aria-selected={false}>
                  <button
                    type="button"
                    // mouseDown (y no click) para elegir antes de que el campo pierda el foco
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setElegido(f);
                      setAbierto(false);
                    }}
                    className="flex w-full items-center gap-2.5 border-t px-3.5 py-2.5 text-left hover:bg-[#F4FBD3]"
                  >
                    <span className="text-arcilla" aria-hidden>★</span>
                    <span className="font-semibold">
                      <Resaltado texto={f.nombre} buscado={nombre} />
                    </span>
                    {f.alias && <span className="text-sm text-suave">@{f.alias}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!elegido && (
        <input
          type="email"
          maxLength={254}
          autoComplete="off"
          aria-label="Correo del jugador"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          placeholder="Correo (opcional)"
          className="campo"
        />
      )}
      <button disabled={enviando} className="btn-primario">
        {enviando ? "Añadiendo…" : "Añadir"}
      </button>
      {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
      {aviso && <p className="text-sm text-bosque">{aviso}</p>}
      <p className="text-xs text-suave">
        {elegido
          ? "Tiene cuenta en Rondia: no hace falta su correo. Le llegará un aviso."
          : "El correo es opcional. Si lo pones, le llegará un aviso y podrá entrar con él. Si lo dejas vacío, no se enviará nada a esta persona: tú apuntarás sus resultados."}
      </p>
    </form>
  );
}
