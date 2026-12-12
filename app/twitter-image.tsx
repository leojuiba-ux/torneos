import { ImageResponse } from "next/og";

export const alt = "Rondia: tu liga, sin perseguir a nadie";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Intenta descargar la tipografía de marca (Barlow Condensed) al construir la imagen; si no puede, usa la de por defecto.
async function cargarFuente(): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch("https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700", {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1",
        },
      })
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    return await (await fetch(url)).arrayBuffer();
  } catch {
    return null;
  }
}

export default async function Imagen() {
  const fuente = await cargarFuente();
  const f = fuente ? "Barlow" : "sans-serif";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#14532D", fontFamily: f }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 312, height: 6, background: "rgba(255,246,236,0.10)", display: "flex" }} />
        <div style={{ position: "absolute", left: 744, top: 0, bottom: 0, width: 6, background: "rgba(255,246,236,0.08)", display: "flex" }} />
        <div style={{ position: "absolute", right: -90, top: 55, display: "flex" }}>
          <svg width="520" height="520" viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="96" fill="#D9F24B" />
            <path d="M 30 50 C 80 80 80 120 30 150" fill="none" stroke="#14532D" strokeWidth="8" strokeLinecap="round" />
            <path d="M 170 50 C 120 80 120 120 170 150" fill="none" stroke="#14532D" strokeWidth="8" strokeLinecap="round" />
          </svg>
        </div>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", padding: "64px 70px", width: "100%", height: "100%" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <svg width="76" height="76" viewBox="0 0 200 200">
              <rect width="200" height="200" rx="46" fill="#D9F24B" />
              <circle cx="100" cy="100" r="62" fill="#14532D" />
              <path d="M 46 62 C 86 84 86 116 46 138" fill="none" stroke="#D9F24B" strokeWidth="8" strokeLinecap="round" />
              <path d="M 154 62 C 114 84 114 116 154 138" fill="none" stroke="#D9F24B" strokeWidth="8" strokeLinecap="round" />
            </svg>
            <div style={{ display: "flex", marginLeft: 18, fontSize: 64, fontWeight: 700, letterSpacing: 3, color: "#FFF6EC" }}>RONDIA · ROUND IT</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", maxWidth: 700 }}>
            <div style={{ display: "flex", fontSize: 112, lineHeight: 0.95, fontWeight: 700, color: "#FFF6EC" }}>TU LIGA, SIN PERSEGUIR A NADIE</div>
            <div style={{ display: "flex", marginTop: 20, fontSize: 32, lineHeight: 1.35, color: "#E8EFD8", fontFamily: "sans-serif" }}>
              Calendario, resultados y clasificación en un solo sitio.
            </div>
            <div style={{ display: "flex", marginTop: 20, fontSize: 28, fontWeight: 700, letterSpacing: 2, color: "#D9F24B" }}>GORONDIA.COM</div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: fuente ? [{ name: "Barlow", data: fuente, weight: 700, style: "normal" }] : undefined,
    }
  );
}
