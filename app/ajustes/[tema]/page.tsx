import { notFound } from "next/navigation";
import { Ayuda, Cancelaciones, ComoFunciona, Cuenta, Instalar, Planes, Privacidad, Torneos, Ubicacion } from "../contenido";
import { TEMAS } from "../temas";

const VISTAS = {
  "como-funciona": ComoFunciona,
  torneos: Torneos,
  planes: Planes,
  cancelaciones: Cancelaciones,
  ayuda: Ayuda,
  ubicacion: Ubicacion,
  privacidad: Privacidad,
  cuenta: Cuenta,
  instalar: Instalar,
} as const;

export function generateStaticParams() {
  return TEMAS.map((t) => ({ tema: t.slug }));
}

export default async function Page({ params }: { params: Promise<{ tema: string }> }) {
  const { tema } = await params;
  const Vista = VISTAS[tema as keyof typeof VISTAS];
  if (!Vista) notFound();
  return <Vista />;
}
