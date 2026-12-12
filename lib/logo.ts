// Reduce el logo a 256px y lo recodifica (quita metadatos como la ubicación). Solo PNG/JPG/WebP.
export async function prepararLogo(f: File): Promise<{ blob: Blob; ext: string }> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(f.type)) throw new Error("El logo debe ser PNG, JPG o WebP.");
  if (f.size > 8 * 1024 * 1024) throw new Error("La imagen pesa demasiado (máximo 8 MB).");
  const bmp = await createImageBitmap(f);
  const k = Math.min(1, 256 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.9));
  if (!blob || blob.type !== "image/webp") {
    const png = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
    if (!png) throw new Error("No se ha podido procesar la imagen.");
    return { blob: png, ext: "png" };
  }
  return { blob, ext: "webp" };
}
