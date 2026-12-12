import type { MetadataRoute } from "next";

// Ficha de la app: lo que lee el móvil o el ordenador al instalar Rondia (nombre, icono, colores, accesos directos).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Rondia",
    short_name: "Rondia",
    description: "Round It · Organiza tus ligas y torneos amateur",
    lang: "es",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#FFF6EC",
    theme_color: "#14532D",
    categories: ["sports"],
    prefer_related_applications: false,
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icono-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // Versión a sangre (sin esquinas redondeadas) para que Android la recorte en círculo o en su forma sin cortar la bola.
      { src: "/icono-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icono-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // Al mantener pulsado el icono de la app aparecen estos accesos directos.
    shortcuts: [
      { name: "Mis torneos", url: "/", icons: [{ src: "/icono-192.png", sizes: "192x192" }] },
      { name: "Crear torneo", url: "/torneos/nuevo", icons: [{ src: "/icono-192.png", sizes: "192x192" }] },
      { name: "Mi perfil", url: "/perfil", icons: [{ src: "/icono-192.png", sizes: "192x192" }] },
    ],
  };
}
