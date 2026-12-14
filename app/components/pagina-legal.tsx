import Link from "next/link";

// Marco común de las páginas legales: título, fecha y secciones con el mismo estilo.
export function PaginaLegal({ titulo, aviso, children }: { titulo: string; aviso?: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex max-w-2xl lg:max-w-3xl flex-col gap-3 p-6">
      <Link href="/" className="enlace-volver">Rondia</Link>
      <h1 className="titulo-1">{titulo}</h1>
      {aviso && <p className="text-xs text-suave">{aviso}</p>}
      {children}
    </main>
  );
}

export function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <>
      <h2 className="titulo-3 mt-2">{titulo}</h2>
      <div className="flex flex-col gap-2 text-sm leading-relaxed">{children}</div>
    </>
  );
}
