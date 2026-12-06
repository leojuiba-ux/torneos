import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Inter, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import Cabecera, { CabeceraBase } from "./components/cabecera";
import PuertaPolitica from "./components/puerta-politica";
import Pie from "./components/pie";
import AvisoCookies from "./components/aviso-cookies";
import Analitica from "./components/analitica";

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
const titulo = "Rondia · Organiza tus ligas y torneos amateur";
const descripcion =
  "Calendario, resultados y clasificación en un solo sitio. Crea tu liga o torneo amateur, invita a los jugadores y deja que la tabla se actualice sola.";

// Verificación de Google Search Console y Bing Webmaster Tools: el código se pega en Vercel como variable de entorno.
const verificacionGoogle = process.env.GOOGLE_SITE_VERIFICATION;
const verificacionBing = process.env.BING_SITE_VERIFICATION;

export const metadata: Metadata = {
  metadataBase: new URL(sitio),
  title: { default: titulo, template: "%s · Rondia" },
  description: descripcion,
  applicationName: "Rondia",
  keywords: ["Rondia", "Gorondia", "Ronda", "ligas de tenis", "torneos de tenis amateur", "liga de tenis", "clasificación torneo tenis"],
  alternates: { canonical: "/" },
  icons: { icon: [{ url: "/icon.png", sizes: "512x512", type: "image/png" }] },
  verification: {
    google: verificacionGoogle,
    other: verificacionBing ? { "msvalidate.01": verificacionBing } : undefined,
  },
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

export const viewport: Viewport = { themeColor: "#14532D" };

// Datos estructurados: le dicen a Google qué es Rondia, cuál es su logo y cómo se llama.
const datosEstructurados = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${sitio}/#organizacion`,
      name: "Rondia",
      url: sitio,
      logo: { "@type": "ImageObject", url: `${sitio}/icono-512.png`, width: 512, height: 512 },
      description: descripcion,
    },
    {
      "@type": "WebSite",
      "@id": `${sitio}/#web`,
      url: sitio,
      name: "Rondia",
      alternateName: ["Gorondia"],
      inLanguage: "es",
      publisher: { "@id": `${sitio}/#organizacion` },
    },
    {
      "@type": "SoftwareApplication",
      name: "Rondia",
      applicationCategory: "SportsApplication",
      operatingSystem: "Web",
      url: sitio,
      description: descripcion,
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    },
  ],
};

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
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(datosEstructurados).replace(/</g, "\\u003c") }}
        />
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
        <Suspense fallback={null}>
          <PuertaPolitica>{children}</PuertaPolitica>
        </Suspense>
        <Pie />
        <Suspense fallback={null}>
          <AvisoCookies />
        </Suspense>
        <Analitica />
      </body>
    </html>
  );
}
