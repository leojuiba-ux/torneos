import Link from "next/link";

export const metadata = {
  title: "Página no encontrada",
  robots: { index: false, follow: false },
};

// 404 a medida: la pelota de tenis hace de «0».
export default function NoEncontrada() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 p-6">
      <div className="hero relative flex flex-col items-center gap-2.5 overflow-hidden px-5 pb-6 pt-7 text-center">
        <div aria-hidden="true" className="absolute inset-x-0 top-1/2 h-[3px] bg-arena/20" />
        <div aria-hidden="true" className="absolute inset-y-0 left-1/2 w-[3px] bg-arena/10" />
        <div className="relative flex items-center gap-1.5" role="img" aria-label="Error 404">
          <span className="font-display text-[110px] font-bold leading-none">4</span>
          <svg width="96" height="96" viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="92" fill="#D9F24B" />
            <g fill="none" stroke="#14532D" strokeWidth="9" strokeLinecap="round">
              <path d="M 34 52 C 82 80 82 120 34 148" />
              <path d="M 166 52 C 118 80 118 120 166 148" />
            </g>
          </svg>
          <span className="font-display text-[110px] font-bold leading-none">4</span>
        </div>
        <span className="relative text-xs font-semibold uppercase tracking-[0.1em] text-lima">Pelota fuera</span>
      </div>
      <h1 className="titulo-1 text-center">Esta página se ha ido fuera de la pista</h1>
      <p className="text-center leading-relaxed text-suave">
        No encontramos lo que buscabas. Puede que el enlace esté mal escrito o que la página ya no exista.
      </p>
      <Link href="/" className="btn-primario">Volver al inicio</Link>
      <Link
        href="/"
        className="rounded-xl border-2 border-bosque py-2.5 text-center font-display text-lg font-bold uppercase tracking-wide text-bosque"
      >
        Ir a mis torneos
      </Link>
    </main>
  );
}
