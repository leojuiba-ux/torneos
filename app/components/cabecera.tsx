"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import type { Perfil } from "@/lib/perfil";
import { useInstalacion } from "@/lib/instalar";

export default function Cabecera() {
  const { user, loading } = useUser();
  const pathname = usePathname();
  const [inicial, setInicial] = useState("");
  const [foto, setFoto] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const instalacion = useInstalacion();

  // La inicial sale del nombre de la ficha de jugador (se vuelve a pedir al cambiar de pantalla, por si lo has editado).
  useEffect(() => {
    if (!user) return;
    supabase.rpc("ver_mi_perfil").then(({ data }) => {
      setFoto((data as Perfil | null)?.foto_url ?? null);
      const nombre = (data as Perfil | null)?.nombre ?? user.email ?? "";
      setInicial(nombre.trim().charAt(0).toUpperCase());
    });
  }, [user, pathname]);

  useEffect(() => {
    setAbierto(false);
  }, [pathname]);

  useEffect(() => {
    function fuera(e: MouseEvent) {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false);
    }
    document.addEventListener("mousedown", fuera);
    return () => document.removeEventListener("mousedown", fuera);
  }, []);

  async function cerrarSesion() {
    await supabase.auth.signOut({ scope: "local" });
    window.location.href = "/";
  }

  const opcion = "block px-4 py-2.5 text-[15px] font-semibold hover:bg-arena";

  return (
    <header className="border-b border-borde">
      <div className="mx-auto flex max-w-2xl items-center gap-2.5 px-6 py-3">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide text-bosque">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" width={32} height={32} className="rounded-lg" />
          Rondia
          <span className="hidden border-l border-borde pl-2 text-xs font-semibold normal-case tracking-widest text-suave sm:inline">Round It</span>
        </Link>

        {!loading && (
          <div className="ml-auto flex items-center gap-2">
            {user ? (
              <>
                <Link
                  href="/ajustes"
                  aria-current={pathname.startsWith("/ajustes") ? "page" : undefined}
                  className="btn-nav"
                >
                  Ajustes
                </Link>
                <Link
                  href="/buscar"
                  aria-label="Buscar jugador"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-campo bg-white"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#14532D" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                    <circle cx="10.5" cy="10.5" r="6.5" />
                    <path d="M15.5 15.5 L21 21" />
                  </svg>
                </Link>
                <div ref={caja} className="relative">
                  <button
                    type="button"
                    aria-label="Mi cuenta"
                    aria-expanded={abierto}
                    onClick={() => setAbierto((a) => !a)}
                    className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-bosque font-display text-xl font-bold text-lima"
                  >
                    {foto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={foto} alt="" className="h-full w-full object-cover" />
                    ) : (
                      inicial || "·"
                    )}
                  </button>
                  {abierto && (
                    <div className="absolute right-0 top-11 z-10 w-60 overflow-hidden rounded-xl border bg-white py-1.5 shadow-md">
                      <Link href="/perfil" className={opcion}>Mi perfil</Link>
                      <Link href="/perfil/estadisticas" className={opcion}>Estadísticas</Link>
                      <Link href="/perfil/privacidad" className={opcion}>Privacidad</Link>
                      <Link href="/perfil/avisos" className={opcion}>Avisos y notificaciones</Link>
                      <Link href="/perfil/cuenta" className={opcion}>Mi cuenta</Link>
                      {instalacion && instalacion !== "app" && (
                        <Link href="/ajustes/instalar" className={opcion}>Instalar la app</Link>
                      )}
                      <button type="button" onClick={cerrarSesion} className={`${opcion} w-full border-t text-left text-suave`}>
                        Cerrar sesión
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <Link href="/login" className="text-sm font-semibold text-bosque">
                Entrar
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

// Cabecera mínima mientras se carga la completa (solo el logo).
export function CabeceraBase() {
  return (
    <header className="border-b border-borde">
      <div className="mx-auto flex max-w-2xl items-center px-6 py-3">
        <span className="flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide text-bosque">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" width={32} height={32} className="rounded-lg" />
          Rondia
        </span>
      </div>
    </header>
  );
}
