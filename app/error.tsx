"use client";

import PantallaError from "./components/pantalla-error";

// Se enseña cuando una página falla. La cabecera y el pie de Rondia siguen visibles.
export default function ErrorPagina(props: { error: unknown; retry: () => void }) {
  return <PantallaError {...props} />;
}
