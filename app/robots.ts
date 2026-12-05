import type { MetadataRoute } from "next";

const sitio = process.env.NEXT_PUBLIC_SITE_URL ?? "https://gorondia.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/perfil", "/torneos", "/jugador", "/u/", "/buscar", "/login", "/avisos"],
    },
    sitemap: `${sitio}/sitemap.xml`,
  };
}
