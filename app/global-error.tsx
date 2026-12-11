"use client";

import "./globals.css";
import PantallaError from "./components/pantalla-error";

// Último recurso: si falla hasta el marco de la web (cabecera, layout), se pinta esta página completa.
export default function ErrorGlobal(props: { error: unknown; retry: () => void }) {
  return (
    <html lang="es">
      <body className="min-h-full font-sans antialiased">
        <title>Algo ha fallado · Rondia</title>
        <PantallaError {...props} />
      </body>
    </html>
  );
}
