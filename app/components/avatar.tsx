// Foto redonda; si no hay, la inicial del nombre.
export default function Avatar({ url, nombre, tam = 64 }: { url?: string | null; nombre?: string | null; tam?: number }) {
  const estilo = { width: tam, height: tam };
  if (url)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" style={estilo} className="shrink-0 rounded-full bg-white object-cover" />;
  return (
    <span
      style={{ ...estilo, fontSize: tam * 0.5 }}
      className="flex shrink-0 items-center justify-center rounded-full bg-lima font-display font-bold text-bosque"
      aria-hidden="true"
    >
      {(nombre ?? "").trim().charAt(0).toUpperCase() || "·"}
    </span>
  );
}
