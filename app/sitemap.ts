import type { MetadataRoute } from "next";

const sitio = process.env.NEXT_PUBLIC_SITE_URL ?? "https://gorondia.com";

// Solo las páginas públicas e indexables. Las privadas (perfil, torneos…) no deben aparecer en buscadores.
export default function sitemap(): MetadataRoute.Sitemap {
  const paginas: [string, number][] = [
    ["/", 1],
    ["/aviso-legal", 0.3],
    ["/politica", 0.3],
    ["/cookies", 0.3],
    ["/terminos", 0.3],
  ];
  const hoy = new Date();
  return paginas.map(([ruta, prioridad]) => ({ url: `${sitio}${ruta}`, lastModified: hoy, priority: prioridad }));
}
