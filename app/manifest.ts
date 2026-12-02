import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rondia",
    short_name: "Rondia",
    description: "Organiza tus ligas y torneos amateur",
    start_url: "/",
    display: "standalone",
    background_color: "#FFF6EC",
    theme_color: "#14532D",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icono-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
