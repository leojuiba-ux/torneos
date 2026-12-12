"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TEMAS } from "./temas";

// Lista de temas a la izquierda y el contenido a la derecha.
// En pantallas estrechas se ve una cosa u otra: primero la lista y, al elegir un tema, su contenido.
export default function MenuAjustes({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const esIndice = pathname === "/ajustes";
  const actual = esIndice ? "como-funciona" : pathname.split("/")[2];

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="titulo-1 mb-5">Ajustes</h1>
      <div className="flex flex-col gap-5 sm:flex-row sm:gap-6">
        <nav aria-label="Temas de ajustes" className={`${esIndice ? "flex" : "hidden"} flex-col gap-1 sm:flex sm:w-44 sm:shrink-0`}>
          {TEMAS.map((t) => (
            <Link
              key={t.slug}
              href={`/ajustes/${t.slug}`}
              aria-current={actual === t.slug ? "page" : undefined}
              className={`rounded-[10px] px-3 py-2.5 text-[15px] font-semibold active:bg-bosque active:text-white ${
                actual === t.slug
                  ? esIndice
                    ? "text-bosque hover:bg-white sm:bg-bosque sm:text-white sm:hover:bg-bosque"
                    : "bg-bosque text-white"
                  : "text-bosque hover:bg-white"
              }`}
            >
              {t.titulo}
            </Link>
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
