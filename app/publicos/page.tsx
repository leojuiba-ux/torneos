import Link from "next/link";

export default function TorneosPublicos() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-6">
      <h1 className="titulo-1">Torneos públicos</h1>
      <div className="hero flex flex-col items-center gap-3 px-5 py-8 text-center">
        <span className="pildora bg-lima font-semibold text-bosque">Próximamente</span>
        <p className="titulo-hero !text-[2rem]">Encuentra torneos cerca de ti</p>
        <p className="max-w-sm text-sm leading-relaxed text-[#E8EFD8]">
          Aquí verás torneos abiertos, podrás pedir unirte y el organizador aceptará tu solicitud.
        </p>
      </div>
      <Link href="/" className="btn-secundario self-center">Ver mis torneos</Link>
    </main>
  );
}
