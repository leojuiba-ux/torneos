import type { Metadata } from "next";

// Zona privada o personal: título propio y fuera de los buscadores.
export const metadata: Metadata = {
  title: "Perfil de jugador",
  description: "Perfil público de un jugador de Rondia.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
