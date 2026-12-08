import type { Metadata } from "next";
import MenuAjustes from "./menu";

export const metadata: Metadata = {
  title: "Ajustes",
  description: "Todo lo que necesitas saber para usar Rondia.",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <MenuAjustes>{children}</MenuAjustes>;
}
