"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import Cargando from "@/app/components/cargando";
import { prepararLogo } from "@/lib/logo";
import { AvisoLanzamiento } from "@/app/components/lanzamiento";

export default function NuevoTorneoPage() {
  const router = useRouter();
  const { user, loading } = useUser();
  const [nombre, setNombre] = useState("");
  const [organizacion, setOrganizacion] = useState("");
  const [sets, setSets] = useState("3");
  const [juegos, setJuegos] = useState("6");
  const [fechaInicio, setFechaInicio] = useState("");
  const [tipo, setTipo] = useState<"liga" | "eliminatoria" | "grupos">("liga");
  const [modalidad, setModalidad] = useState<"individual" | "dobles">("individual");
  const [sorteo, setSorteo] = useState(true);
  const [tercerPuesto, setTercerPuesto] = useState(false);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  // null = comprobando; false = sin permiso para crear torneos todavía.
  const [puedeCrear, setPuedeCrear] = useState<boolean | null>(null);
  const [gratis, setGratis] = useState(false);
  const [cupo, setCupo] = useState<{ ilimitado: boolean; restantes: number; anual: number; renueva: string | null } | null>(null);
  const sinCupo = cupo !== null && cupo.restantes <= 0 && !gratis;
  const [logo, setLogo] = useState<{ blob: Blob; ext: string; vista: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase.rpc("mis_permisos").then(({ data }) => {
      const d = data as { puede_crear?: boolean; lanzamiento_gratis?: boolean; cupo?: { organizador: boolean; ilimitado: boolean; restantes: number; anual: number; renueva: string | null } } | null;
      setPuedeCrear(Boolean(d?.puede_crear));
      setGratis(Boolean(d?.lanzamiento_gratis));
      if (d?.cupo?.organizador && !d.cupo.ilimitado) setCupo(d.cupo);
    });
  }, [user]);

  async function elegirLogo(f: File | undefined) {
    setError("");
    if (!f) return setLogo(null);
    try {
      const l = await prepararLogo(f);
      setLogo({ ...l, vista: URL.createObjectURL(l.blob) });
    } catch (err) {
      setLogo(null);
      setError(err instanceof Error ? err.message : "No se ha podido usar esa imagen.");
    }
  }

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (nombre.trim().length < 2) {
      setError("El nombre del torneo debe tener al menos 2 letras.");
      return;
    }
    setGuardando(true);
    setError("");

    let logoUrl: string | null = null;
    if (logo) {
      const ruta = `${user.id}/${crypto.randomUUID()}.${logo.ext}`;
      const { error: errLogo } = await supabase.storage.from("logos").upload(ruta, logo.blob, { contentType: logo.blob.type });
      if (errLogo) {
        setError("No se ha podido subir el logo: " + errLogo.message);
        setGuardando(false);
        return;
      }
      logoUrl = supabase.storage.from("logos").getPublicUrl(ruta).data.publicUrl;
    }

    const { data, error } = await supabase
      .from("torneos")
      .insert({
        nombre: nombre.trim(),
        organizacion: organizacion.trim() || null,
        deporte: "tenis",
        creado_por: user.id, // la regla de seguridad exige que sea tu propio usuario
        fecha_inicio: fechaInicio || null,
        sets_por_partido: Number(sets),
        juegos_por_set: Number(juegos),
        tipo,
        logo_url: logoUrl,
        modalidad,
        estado: (puedeCrear && !sinCupo) || gratis ? "activo" : "borrador", // quien no es organizador crea un borrador que se paga al final
        eliminatoria_sorteo: tipo !== "liga" ? sorteo : true,
        tercer_puesto: tipo !== "liga" ? tercerPuesto : false,
      })
      .select("id")
      .single();

    if (error || !data) {
      setError(error?.message ?? "No se ha podido crear el torneo");
      setGuardando(false);
      return;
    }
    router.push(`/torneos/${data.id}`);
  }

  if (loading) return <Cargando />;

  if (!user) {
    return (
      <main className="mx-auto max-w-md p-6">
        <p className="mb-4">Para crear un torneo tienes que entrar primero.</p>
        <Link href="/login" className="btn-primario">
          Entrar
        </Link>
      </main>
    );
  }

  if (puedeCrear === null) return <Cargando />;

  return (
    <main className="mx-auto max-w-md p-6">
      <Link href="/" className="enlace-volver">Mis torneos</Link>
      <h1 className="titulo-1 mb-4 mt-2">Nuevo torneo</h1>
      {gratis && <div className="mb-4"><AvisoLanzamiento /></div>}
      {cupo && !gratis && (
        <p className={`mb-4 text-sm leading-relaxed ${cupo.restantes > 0 ? "tarjeta" : "caja-aviso"}`}>
          {cupo.restantes > 0
            ? `Te quedan ${cupo.restantes} de ${cupo.anual} torneos este año${cupo.renueva ? ` (se renueva el ${new Date(cupo.renueva).toLocaleDateString("es-ES")})` : ""}.`
            : `Has usado los ${cupo.anual} torneos de tu plan. Puedes seguir creando torneos: este se queda como borrador y lo pagas aparte (10 € hasta 16 jugadores). Para ampliar tu plan escribe a info@gorondia.com.`}
        </p>
      )}
      {!puedeCrear && !sinCupo && !gratis && (
        <p className="tarjeta mb-4 text-sm leading-relaxed">
          Configura el torneo y añade a tus jugadores sin pagar nada. Cuando lo tengas listo, podrás pagarlo para activarlo:
          10 € hasta 16 jugadores, 15 € hasta 26, 20 € hasta 36 y +5 € por cada 10 jugadores más. Si no lo pagas, se queda
          en Borradores 30 días y después se borra. ¿Organizas muchos torneos? Pide ser organizador escribiendo a
          info@gorondia.com.
        </p>
      )}

      <form onSubmit={crear} className="flex flex-col gap-4">
        <label className="etiqueta">
          Nombre
          <input
            required
            minLength={2}
            maxLength={80}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Liga de enero"
            className="campo"
          />
        </label>

        <label className="etiqueta">
          Organización o club (opcional)
          <input
            maxLength={80}
            value={organizacion}
            onChange={(e) => setOrganizacion(e.target.value)}
            placeholder="Club de Tenis Cocentaina"
            className="campo"
          />
          <span className="text-xs font-normal text-suave">
            Se mostrará en la cabecera del torneo, en tu lista y en el correo de invitación.
          </span>
        </label>

        <label className="etiqueta">
          Logo (opcional)
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => elegirLogo(e.target.files?.[0])} className="campo" />
          <span className="text-xs font-normal text-suave">PNG, JPG o WebP. Se mostrará en la cabecera del torneo y en tu lista.</span>
          {logo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={logo.vista} alt="Vista previa del logo" className="mt-1 h-16 w-16 rounded-lg border object-contain" />}
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="etiqueta mb-1">Modalidad</legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {(
              [
                ["individual", "Individual", "Cada jugador compite solo."],
                ["dobles", "Dobles", "Las parejas se sortean al generar el cuadro o el calendario."],
              ] as const
            ).map(([valor, titulo, texto]) => (
              <label
                key={valor}
                className={`flex cursor-pointer flex-col gap-1 rounded-[12px] border-2 p-3.5 ${
                  modalidad === valor ? "border-bosque bg-[#F4FBD3]" : "border-borde bg-white/50"
                }`}
              >
                <span className="flex items-center gap-2 font-semibold">
                  <input
                    type="radio"
                    name="modalidad"
                    value={valor}
                    checked={modalidad === valor}
                    onChange={() => setModalidad(valor)}
                    className="h-4 w-4 accent-[#14532D]"
                  />
                  {titulo}
                </span>
                <span className="text-[13px] leading-snug text-suave">{texto}</span>
              </label>
            ))}
          </div>
          {modalidad === "dobles" && (
            <span className="text-xs text-suave">
              Hace falta un número par de jugadores, con un mínimo de 4. Cada pareja aparece como una sola fila en la clasificación.
            </span>
          )}
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="etiqueta mb-1">Tipo de torneo</legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {(
              [
                ["liga", "Liga", "Todos juegan contra todos. Gana quien suma más puntos."],
                ["eliminatoria", "Eliminatoria", "Quien pierde, queda fuera. Se juega por rondas hasta la final."],
                ["grupos", "Grupos + eliminatoria", "Primero se juega por grupos; los mejores de cada uno pasan a la eliminatoria."],
              ] as const
            ).map(([valor, titulo, texto]) => (
              <label
                key={valor}
                className={`flex cursor-pointer flex-col gap-1 rounded-[12px] border-2 p-3.5 ${
                  tipo === valor ? "border-bosque bg-[#F4FBD3]" : "border-borde bg-white/50"
                }`}
              >
                <span className="flex items-center gap-2 font-semibold">
                  <input
                    type="radio"
                    name="tipo"
                    value={valor}
                    checked={tipo === valor}
                    onChange={() => setTipo(valor)}
                    className="h-4 w-4 accent-[#14532D]"
                  />
                  {titulo}
                </span>
                <span className="text-[13px] leading-snug text-suave">{texto}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {tipo !== "liga" && (
          <div className="flex flex-col gap-3 rounded-[14px] bg-[#FBF1E3] p-4">
            <fieldset className="flex flex-col gap-2">
              <legend className="etiqueta mb-1">Orden de los emparejamientos</legend>
              <label className="flex items-center gap-2 text-sm">
                <input type="radio" name="orden" checked={sorteo} onChange={() => setSorteo(true)} className="h-4 w-4 accent-[#14532D]" />
                Sorteo equilibrado (usa el nivel interno de cada jugador, sin mostrarlo)
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="radio" name="orden" checked={!sorteo} onChange={() => setSorteo(false)} className="h-4 w-4 accent-[#14532D]" />
                En el orden en que los añadí
              </label>
            </fieldset>
            <label className="flex items-start gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={tercerPuesto}
                onChange={(e) => setTercerPuesto(e.target.checked)}
                className="mt-0.5 h-5 w-5 accent-[#14532D]"
              />
              <span>
                Partido por el tercer puesto
                <span className="block text-[13px] text-suave">Lo juegan los que pierden las semifinales.</span>
              </span>
            </label>
            <p className="text-[13px] leading-relaxed text-suave">
              {tipo === "grupos"
                ? "El número de grupos y de clasificados por grupo lo eliges al generar el calendario."
                : "Si no sois 4, 8, 16… jugadores, algunos pasan directamente a la siguiente ronda (los primeros del orden)."}
            </p>
          </div>
        )}

        <label className="etiqueta">
          Partidos al mejor de
          <select value={sets} onChange={(e) => setSets(e.target.value)} className="campo">
            <option value="1">1 set</option>
            <option value="3">3 sets</option>
            <option value="5">5 sets</option>
          </select>
        </label>

        <label className="etiqueta">
          Juegos por set
          <input
            type="number"
            min={1}
            max={10}
            required
            value={juegos}
            onChange={(e) => setJuegos(e.target.value)}
            className="campo"
          />
        </label>

        <label className="etiqueta">
          Fecha de inicio (opcional)
          <input
            type="date"
            value={fechaInicio}
            onChange={(e) => setFechaInicio(e.target.value)}
            className="campo"
          />
        </label>

        <button disabled={guardando} className="btn-primario">
          {guardando ? "Creando…" : (puedeCrear && !sinCupo) || gratis ? "Crear torneo" : "Crear borrador"}
        </button>
        <p className="text-xs text-suave">El tipo no se puede cambiar una vez creado el torneo.</p>
        {error && <p className="text-sm text-arcilla-oscura">{error}</p>}
      </form>
    </main>
  );
}
