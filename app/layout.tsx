import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import Cabecera, { CabeceraBase } from "./components/cabecera";
import PuertaPolitica from "./components/puerta-politica";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const barlow = Barlow_Condensed({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "Rondia",
  description: "Organiza tus ligas y torneos amateur",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${inter.variable} ${barlow.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* usePathname necesita un <Suspense> en esta versión de Next (cacheComponents activado). */}
        <Suspense fallback={<CabeceraBase />}>
          <Cabecera />
        </Suspense>
        <Suspense fallback={null}>
          <PuertaPolitica>{children}</PuertaPolitica>
        </Suspense>
      </body>
    </html>
  );
}
