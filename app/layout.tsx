import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Inter, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import Cabecera, { CabeceraBase } from "./components/cabecera";
import PuertaPolitica from "./components/puerta-politica";
import Pestanas from "./components/pestanas";
import Pie from "./components/pie";
import AvisoCookies from "./components/aviso-cookies";
import Analitica from "./components/analitica";
import RegistrarApp from "./components/registrar-app";
import { ProveedorConfirmar } from "./components/confirmar";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const barlow = Barlow_Condensed({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const sitio = process.env.NEXT_PUBLIC_SITE_URL ?? "https://gorondia.com";
const titulo = "Rondia · Round It · Organiza tus ligas y torneos amateur";
const descripcion =
  "Calendario, resultados y clasificación en un solo sitio. Crea tu liga o torneo amateur, invita a los jugadores y deja que la tabla se actualice sola.";

export const metadata: Metadata = {
  metadataBase: new URL(sitio),
  title: { default: titulo, template: "%s · Rondia" },
  description: descripcion,
  applicationName: "Rondia",
  // En iPhone/iPad, al añadirla a la pantalla de inicio se abre a pantalla completa con este nombre.
  appleWebApp: { capable: true, title: "Rondia", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: "Rondia",
    title: titulo,
    description: descripcion,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: titulo, description: descripcion },
};

export const viewport: Viewport = { themeColor: "#14532D", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${inter.variable} ${barlow.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Antes de pintar, anota si hay una sesión iniciada para no enseñar la portada de visitante a quien ya entró. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(/(?:^|; )sb-[^=]*-auth-token/.test(document.cookie))document.documentElement.setAttribute('data-sesion','1')}catch(e){}",
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        {/* usePathname necesita un <Suspense> en esta versión de Next (cacheComponents activado). */}
        <Suspense fallback={<CabeceraBase />}>
          <Cabecera />
        </Suspense>
        <ProveedorConfirmar>
          <Suspense fallback={null}>
            <PuertaPolitica>{children}</PuertaPolitica>
          </Suspense>
        </ProveedorConfirmar>
        <Pie />
        <Suspense fallback={null}>
          <Pestanas />
        </Suspense>
        <Suspense fallback={null}>
          <AvisoCookies />
        </Suspense>
        <Analitica />
        <RegistrarApp />
      </body>
    </html>
  );
}
