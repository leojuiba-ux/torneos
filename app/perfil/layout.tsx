import type { Metadata } from "next";

// Zona privada o personal: título propio y fuera de los buscadores.
export const metadata: Metadata = {
  title: "Mi perfil",
  description: "Tu perfil, tus estadísticas y tu privacidad.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
