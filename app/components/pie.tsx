import Link from "next/link";

// Pie de página con los enlaces legales.
export default function Pie() {
  return (
    <footer className="mt-auto border-t">
      <div className="mx-auto flex max-w-2xl lg:max-w-6xl flex-col gap-2 px-6 py-5 text-[13px] text-suave">
        <nav aria-label="Información legal" className="flex flex-wrap gap-x-4 gap-y-1.5 font-semibold text-bosque">
          <Link href="/aviso-legal">Aviso legal</Link>
          <Link href="/politica">Privacidad</Link>
          <Link href="/cookies">Cookies</Link>
          <Link href="/terminos">Términos y condiciones</Link>
        </nav>
        <span>© 2026 Rondia · Round It · gorondia.com</span>
      </div>
    </footer>
  );
}
