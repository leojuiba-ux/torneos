import Link from "next/link";

export default function Cabecera() {
  return (
    <header className="border-b border-borde">
      <div className="mx-auto flex max-w-2xl items-center px-6 py-3">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl font-bold uppercase tracking-wide text-bosque">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" width={32} height={32} className="rounded-lg" />
          Rondia
        </Link>
      </div>
    </header>
  );
}
