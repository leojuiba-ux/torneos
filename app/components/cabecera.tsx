"use client";

import Link from "next/link";
import { useUser } from "@/lib/use-user";

export default function Cabecera() {
  const { user, loading } = useUser();

  return (
    <header className="border-b border-borde">
      <div className="mx-auto flex max-w-2xl lg:max-w-6xl items-center gap-2.5 px-6 py-3">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide text-bosque">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" width={32} height={32} className="rounded-lg" />
          Rondia
          <span className="hidden border-l border-borde pl-2 text-xs font-semibold normal-case tracking-widest text-suave sm:inline">Round It</span>
        </Link>

        {!loading && (
          <div className="ml-auto flex items-center gap-2">
            {!user && (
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
      <div className="mx-auto flex max-w-2xl lg:max-w-6xl items-center px-6 py-3">
        <span className="flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide text-bosque">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" width={32} height={32} className="rounded-lg" />
          Rondia
        </span>
      </div>
    </header>
  );
}
