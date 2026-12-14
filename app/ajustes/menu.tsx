"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TEMAS } from "./temas";

const TRAZOS: Record<string, React.ReactNode> = {
  lugar: <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.800 7 12 7 12zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z" />,
  libro: <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 7h6" />,
  copa: <path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 21h8" />,
  club: <path d="M3 21V9l9-6 9 6v12M9 21v-6h6v6" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  pregunta: <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z" />,
  candado: <path d="M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3" />,
  persona: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" />,
  movil: <path d="M8 2h8a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 18h2" />,
};

function Icono({ nombre }: { nombre: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {TRAZOS[nombre]}
    </svg>
  );
}

const GRUPOS = ["Usar Rondia", "Tu cuenta"] as const;

// Móvil: primero la lista de temas (a todo el ancho); al elegir uno se ve su contenido con un botón para volver.
// Ordenador: lista fija a la izquierda y el contenido a la derecha.
export default function MenuAjustes({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const esIndice = pathname === "/ajustes";
  const actual = esIndice ? "como-funciona" : pathname.split("/")[2];

  return (
    <main className="mx-auto w-full max-w-2xl lg:max-w-6xl p-6">
      <h1 className="titulo-1 mb-5">Ajustes</h1>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-8">
        <nav aria-label="Temas de ajustes" className={`${esIndice ? "flex" : "hidden"} w-full flex-col gap-5 sm:sticky sm:top-4 sm:flex sm:w-52 sm:shrink-0 sm:gap-4`}>
          {GRUPOS.map((g) => (
            <div key={g} className="flex flex-col gap-1.5">
              <p className="px-1 text-xs font-semibold uppercase tracking-[0.12em] text-suave sm:px-3">{g}</p>
              <div className="flex flex-col gap-1.5 sm:gap-0.5">
                {TEMAS.filter((t) => t.grupo === g).map((t) => {
                  const activo = actual === t.slug;
                  return (
                    <Link
                      key={t.slug}
                      href={`/ajustes/${t.slug}`}
                      aria-current={activo && !esIndice ? "page" : undefined}
                      className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-left active:bg-bosque active:text-white sm:rounded-[10px] sm:py-2.5 ${
                        activo
                          ? "text-bosque hover:bg-white sm:bg-bosque sm:text-white sm:hover:bg-bosque"
                          : "text-bosque hover:bg-white"
                      } ${esIndice ? "border border-borde bg-white/60 sm:border-0 sm:bg-transparent" : ""} ${activo ? "lg:!bg-bosque" : ""}`}
                    >
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lima/60 text-bosque sm:h-5 sm:w-5 sm:bg-transparent ${activo ? "sm:text-lima" : ""}`}>
                        <Icono nombre={t.icono} />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-[15px] font-semibold leading-tight">{t.titulo}</span>
                        <span className="text-[13px] text-suave group-active:text-white/80 sm:hidden">{t.desc}</span>
                      </span>
                      <svg className="shrink-0 text-suave sm:hidden" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9 6l6 6-6 6" />
                      </svg>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className={`${esIndice ? "hidden" : "flex"} min-w-0 flex-1 flex-col gap-4 sm:flex`}>
          {!esIndice && (
            <Link href="/ajustes" className="enlace-volver sm:hidden">
              Ajustes
            </Link>
          )}
          {children}
        </div>
      </div>
    </main>
  );
}
