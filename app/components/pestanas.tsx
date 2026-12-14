"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import type { Perfil } from "@/lib/perfil";

const PESTANAS = [
  { href: "/", texto: "Mis torneos", icono: "copa", activa: (r: string) => r === "/" || r.startsWith("/torneos") },
  { href: "/publicos", texto: "Públicos", icono: "mundo", activa: (r: string) => r.startsWith("/publicos") },
  { href: "/buscar", texto: "Buscar", icono: "lupa", activa: (r: string) => r.startsWith("/buscar") || r.startsWith("/jugador") || r.startsWith("/u/") },
  { href: "/perfil", texto: "Cuenta", icono: "persona", activa: (r: string) => r.startsWith("/perfil") },
  { href: "/ajustes", texto: "Ajustes", icono: "ajustes", activa: (r: string) => r.startsWith("/ajustes") },
] as const;

const TRAZOS = {
  copa: <path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 21h8M10 18h4" />,
  mundo: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.500 5.600 12 3z" />,
  lupa: <path d="M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 21 21" />,
  persona: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" />,
  ajustes: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2.2" />
      <circle cx="9" cy="17" r="2.2" />
    </>
  ),
};

// Barra de pestañas fija abajo. Solo para quien ha entrado.
export default function Pestanas() {
  const { user } = useUser();
  const pathname = usePathname();
  const [foto, setFoto] = useState<string | null>(null);

  // La foto de «Cuenta» se vuelve a pedir al cambiar de pantalla, por si la has cambiado.
  useEffect(() => {
    if (!user) return;
    supabase.rpc("ver_mi_perfil").then(({ data }) => setFoto((data as Perfil | null)?.foto_url ?? null));
  }, [user, pathname]);

  if (!user) return null;

  return (
    <>
      {/* Hueco para que la barra no tape el final de la página. */}
      <div aria-hidden="true" className="h-[calc(4.75rem+env(safe-area-inset-bottom))] shrink-0 lg:hidden" />
      <nav
        aria-label="Secciones principales"
        className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-2xl rounded-t-[20px] border border-b-0 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(20,48,31,0.10)] lg:absolute lg:bottom-auto lg:left-auto lg:right-[max(1.5rem,calc(50%-34.5rem))] lg:top-0 lg:m-0 lg:w-[34rem] lg:border-0 lg:bg-transparent lg:shadow-none"
      >
        <ul className="grid grid-cols-5 px-2 pb-1.5 pt-2 lg:flex lg:justify-end lg:gap-1 lg:px-0 lg:py-2.5">
          {PESTANAS.map((p) => {
            const activa = p.activa(pathname);
            return (
              <li key={p.href}>
                <Link href={p.href} aria-current={activa ? "page" : undefined} className="group flex flex-col items-center gap-1 lg:flex-row lg:gap-0.5">
                  <span
                    className={`flex h-8 w-12 lg:w-9 items-center justify-center rounded-full transition-colors ${
                      activa ? "bg-bosque text-lima" : "text-suave group-hover:bg-arena group-hover:text-bosque"
                    }`}
                  >
                    {p.icono === "persona" && foto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={foto} alt="" className={`h-6 w-6 rounded-full object-cover ${activa ? "ring-2 ring-lima" : ""}`} />
                    ) : (
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        {TRAZOS[p.icono]}
                      </svg>
                    )}
                  </span>
                  <span className={`text-[11.5px] leading-tight ${activa ? "font-bold text-bosque" : "font-medium text-suave"}`}>{p.texto}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
