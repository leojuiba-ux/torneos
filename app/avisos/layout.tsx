import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Avisos por correo",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
