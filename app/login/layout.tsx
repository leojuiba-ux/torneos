import type { Metadata } from "next";

// Zona privada o personal: título propio y fuera de los buscadores.
export const metadata: Metadata = {
  title: "Entrar",
  description: "Entra a Rondia con tu correo y un código. Sin contraseñas.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
