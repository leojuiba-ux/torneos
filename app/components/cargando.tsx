// Pelota de Rondia (la misma del logo y de la página 404).
export function Pelota({ tam = 40, className = "" }: { tam?: number; className?: string }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 200 200" aria-hidden="true" className={className}>
      <circle cx="100" cy="100" r="92" fill="#D9F24B" stroke="#14532D" strokeWidth="6" />
      <g fill="none" stroke="#14532D" strokeWidth="9" strokeLinecap="round">
        <path d="M 34 52 C 82 80 82 120 34 148" />
        <path d="M 166 52 C 118 80 118 120 166 148" />
      </g>
    </svg>
  );
}

// Pantalla de carga de Rondia: la pelota bota mientras llegan los datos.
// «enLinea» la pinta pequeña dentro de una tarjeta, sin ocupar toda la página.
export default function Cargando({ texto = "Cargando…", enLinea = false }: { texto?: string; enLinea?: boolean }) {
  const contenido = (
    <div role="status" aria-live="polite" className={`flex flex-col items-center ${enLinea ? "gap-1.5 py-2" : "gap-3 py-16"}`}>
      <Pelota tam={enLinea ? 24 : 44} className="animate-bounce motion-reduce:animate-none" />
      <span className={`h-1.5 rounded-full bg-campo/60 ${enLinea ? "w-5" : "w-9"}`} aria-hidden="true" />
      <span className="font-display text-base font-bold uppercase tracking-wide text-bosque">{texto}</span>
    </div>
  );
  if (enLinea) return contenido;
  return <main className="mx-auto w-full max-w-2xl lg:max-w-6xl p-6">{contenido}</main>;
}
