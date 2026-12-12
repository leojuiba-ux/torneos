"use client";

import { useEffect, useRef, useState } from "react";

const S = 240; // tamaño de la vista previa
const SALIDA = 256; // tamaño final de la foto

// Ajusta una foto dentro de un círculo: se arrastra para encuadrar y el deslizador acerca o aleja.
export default function EditorFoto({
  archivo,
  alCancelar,
  alGuardar,
}: {
  archivo: File;
  alCancelar: () => void;
  alGuardar: (blob: Blob, ext: string) => Promise<void>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const img = useRef<ImageBitmap | null>(null);
  const [listo, setListo] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const arrastre = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    let vivo = true;
    createImageBitmap(archivo)
      .then((b) => {
        if (!vivo) return;
        img.current = b;
        setListo(true);
      })
      .catch(() => vivo && setError("No se ha podido leer la imagen."));
    return () => {
      vivo = false;
    };
  }, [archivo]);

  function limitar(o: { x: number; y: number }, z: number) {
    const b = img.current!;
    const k = (S / Math.min(b.width, b.height)) * z;
    const mx = Math.max(0, (b.width * k - S) / 2);
    const my = Math.max(0, (b.height * k - S) / 2);
    return { x: Math.min(mx, Math.max(-mx, o.x)), y: Math.min(my, Math.max(-my, o.y)) };
  }

  function pintar(c: HTMLCanvasElement, lado: number) {
    const b = img.current;
    if (!b) return;
    const f = lado / S;
    const k = (S / Math.min(b.width, b.height)) * zoom * f;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, lado, lado);
    ctx.drawImage(b, lado / 2 + off.x * f - (b.width * k) / 2, lado / 2 + off.y * f - (b.height * k) / 2, b.width * k, b.height * k);
  }

  useEffect(() => {
    if (listo && canvas.current) pintar(canvas.current, S);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo, zoom, off]);

  async function guardar() {
    setGuardando(true);
    setError("");
    try {
      const c = document.createElement("canvas");
      c.width = c.height = SALIDA;
      pintar(c, SALIDA);
      let blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.88));
      let ext = "webp";
      if (!blob || blob.type !== "image/webp") {
        blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
        ext = "png";
      }
      if (!blob) throw new Error("No se ha podido procesar la imagen.");
      await alGuardar(blob, ext);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se ha podido guardar la foto.");
      setGuardando(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Ajustar foto">
      <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl bg-white p-5">
        <h2 className="titulo-3">Ajusta tu foto</h2>
        <div className="relative" style={{ width: S, height: S }}>
          <canvas
            ref={canvas}
            width={S}
            height={S}
            className="touch-none cursor-grab rounded-full"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              arrastre.current = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y };
            }}
            onPointerMove={(e) => {
              const a = arrastre.current;
              if (!a || !img.current) return;
              setOff(limitar({ x: a.ox + e.clientX - a.x, y: a.oy + e.clientY - a.y }, zoom));
            }}
            onPointerUp={() => (arrastre.current = null)}
            onPointerCancel={() => (arrastre.current = null)}
          />
          <span className="pointer-events-none absolute inset-0 rounded-full ring-4 ring-bosque" />
        </div>
        <label className="etiqueta w-full">
          Zoom
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(e) => {
              const z = Number(e.target.value);
              setZoom(z);
              if (img.current) setOff((o) => limitar(o, z));
            }}
            className="w-full accent-[#14532D]"
          />
        </label>
        <p className="text-xs text-suave">Arrastra la foto para encuadrarla dentro del círculo.</p>
        {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
        <div className="flex w-full gap-2">
          <button type="button" onClick={alCancelar} disabled={guardando} className="btn-secundario flex-1">Cancelar</button>
          <button type="button" onClick={guardar} disabled={!listo || guardando} className="btn-verde flex-1">
            {guardando ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  );
}
