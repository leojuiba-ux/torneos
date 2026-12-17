"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/lib/use-user";
import Cargando from "@/app/components/cargando";
import { prepararLogo } from "@/lib/logo";
import { PROVINCIAS } from "@/lib/provincias";
import { precioEuros } from "@/app/torneos/[id]/pagos";
import { AvisoLanzamiento } from "@/app/components/lanzamiento";
import { Copa, EditorPremios } from "@/app/components/premios";
import { limpiarPremios, type Premio } from "@/lib/premios";
import { DEPORTES, LISTA_DEPORTES, reglas, type Deporte } from "@/lib/deportes";

export default function NuevoTorneoPage() {
  const router = useRouter();
  const { user, loading } = useUser();
  const [nombre, setNombre] = useState("");
  const [organizacion, setOrganizacion] = useState("");
  const [deporte, setDeporte] = useState<Deporte>("tenis");
  const [sets, setSets] = useState("3");
  const [juegos, setJuegos] = useState("6");
  const [fechaInicio, setFechaInicio] = useState("");
  const [tipo, setTipo] = useState<"liga" | "eliminatoria" | "grupos" | "doble_liga">("liga");
  const [modalidad, setModalidad] = useState<"individual" | "dobles">("individual");
  const [sorteo, setSorteo] = useState(true);
  const [tercerPuesto, setTercerPuesto] = useState(false);
  const [error, setError] = useState("");
  const [premios, setPremios] = useState<Premio[]>([]);
  const [verPremios, setVerPremios] = useState(false);
  const [guardando, setGuardando] = useState(false);
  // null = comprobando; false = sin permiso para crear torneos todavía.
  const [puedeCrear, setPuedeCrear] = useState<boolean | null>(null);
  const [gratis, setGratis] = useState(false);
  const [cupo, setCupo] = useState<{ ilimitado: boolean; restantes: number; anual: number; renueva: string | null; caducado?: boolean; fin_por?: "tiempo" | "torneos" | "jugadores" | null } | null>(null);
  const sinCupo = cupo !== null && cupo.restantes <= 0 && !gratis;
  const [publico, setPublico] = useState(false);
  const [provincia, setProvincia] = useState("");
  const [municipio, setMunicipio] = useState("");
  const [lugar, setLugar] = useState("");
  const [plazas, setPlazas] = useState("16");
  const [sinLimite, setSinLimite] = useState(false);
  const [logo, setLogo] = useState<{ blob: Blob; ext: string; vista: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase.rpc("mis_permisos").then(({ data }) => {
      const d = data as { puede_crear?: boolean; lanzamiento_gratis?: boolean; cupo?: { organizador: boolean; ilimitado: boolean; restantes: number; anual: number; renueva: string | null; caducado?: boolean; fin_por?: "tiempo" | "torneos" | "jugadores" | null } } | null;
      setPuedeCrear(Boolean(d?.puede_crear));
      setGratis(Boolean(d?.lanzamiento_gratis));
      if (d?.cupo?.organizador && !d.cupo.ilimitado) setCupo(d.cupo);
    });
  }, [user]);

  // Cada deporte trae su marcador habitual; después se puede cambiar.
  function elegirDeporte(d: Deporte) {
    setDeporte(d);
    setSets(String(DEPORTES[d].setsDefecto));
    setJuegos(String(DEPORTES[d].meta));
  }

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
    const max = publico && !sinLimite ? Number(plazas) : null;
    if (publico && !provincia) return setError("Un torneo público necesita la provincia.");
    if (max !== null && (!Number.isInteger(max) || max < 2 || max > 100)) return setError("El máximo de jugadores debe estar entre 2 y 100.");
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
        deporte,
        creado_por: user.id, // la regla de seguridad exige que sea tu propio usuario
        fecha_inicio: fechaInicio || null,
        sets_por_partido: Number(sets),
        juegos_por_set: Number(juegos),
        tipo,
        logo_url: logoUrl,
        modalidad,
        estado: (puedeCrear && !sinCupo) || gratis ? "activo" : "borrador", // quien no es organizador crea un borrador que se paga al final
        eliminatoria_sorteo: tipo === "eliminatoria" || tipo === "grupos" ? sorteo : true,
        tercer_puesto: tipo === "eliminatoria" || tipo === "grupos" ? tercerPuesto : false,
        premios: verPremios ? limpiarPremios(premios, tipo === "liga" || tipo === "doble_liga" || tercerPuesto) : null,
        ...(publico
          ? { publico: true, provincia, municipio: municipio.trim() || null, lugar: lugar.trim() || null, plazas_max: max }
          : {}),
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
      <main className="mx-auto w-full max-w-md p-6">
        <p className="mb-4">Para crear un torneo tienes que entrar primero.</p>
        <Link href="/login" className="btn-primario">
          Entrar
        </Link>
      </main>
    );
  }

  if (puedeCrear === null) return <Cargando />;

  return (
    <main className="mx-auto w-full max-w-md p-6 lg:max-w-4xl">
      <Link href="/" className="enlace-volver">Mis torneos</Link>
      <h1 className="titulo-1 mb-4 mt-2">Nuevo torneo</h1>
      {gratis && <div className="mb-4"><AvisoLanzamiento /></div>}
      {cupo && !gratis && (
        <p className={`mb-4 text-sm leading-relaxed ${cupo.restantes > 0 ? "tarjeta" : "caja-aviso"}`}>
          {cupo.restantes > 0
            ? `Te quedan ${cupo.restantes} de ${cupo.anual} torneos este año${cupo.renueva ? ` (hasta el ${new Date(cupo.renueva).toLocaleDateString("es-ES")})` : ""}.`
            : <>
                {cupo.fin_por === "tiempo" ? "Tu plan ha caducado." : cupo.fin_por === "jugadores" ? "Has usado todos los jugadores de tu plan." : `Has usado los ${cupo.anual} torneos de tu plan.`} Puedes seguir creando torneos: este se queda como borrador y lo pagas aparte (10 € hasta 16 jugadores).{" "}
                <Link href="/ajustes/planes" className="font-semibold underline">Ver planes</Link>
              </>}
        </p>
      )}
      {!puedeCrear && !sinCupo && !gratis && (
        <p className="tarjeta mb-4 text-sm leading-relaxed">
          Configura el torneo y reúne a tus jugadores sin pagar nada. Cuando lo tengas listo, podrás pagarlo para activarlo:
          10 € hasta 16 jugadores, 15 € hasta 26, 20 € hasta 36 y +5 € por cada 10 jugadores más. Si no lo pagas, se queda
          en Borradores 30 días y después se borra. ¿Organizas muchos torneos? Mira los{" "}
          <Link href="/ajustes/planes" className="font-semibold underline">planes anuales</Link>.
        </p>
      )}

      <form onSubmit={crear} className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6">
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

        <label className="etiqueta">
          Deporte
          <select value={deporte} onChange={(e) => elegirDeporte(e.target.value as Deporte)} className="campo">
            {LISTA_DEPORTES.map(([v, d]) => <option key={v} value={v}>{d.nombre}</option>)}
          </select>
        </label>

        <fieldset className="flex flex-col gap-2 lg:col-span-2">
          <legend className="etiqueta mb-1">Quién puede entrar</legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {(
              [
                [false, "Privado", "Solo quien tú añadas. Nadie más lo ve."],
                [true, "Público", "Aparece en Públicos. La gente pide plaza y tú aceptas o rechazas."],
              ] as const
            ).map(([valor, titulo, texto]) => (
              <label key={titulo} className={`flex cursor-pointer flex-col gap-1 rounded-[12px] border-2 p-3.5 ${publico === valor ? "border-bosque bg-[#F4FBD3]" : "border-borde bg-white/50"}`}>
                <span className="flex items-center gap-2 font-semibold">
                  <input type="radio" name="visibilidad" checked={publico === valor} onChange={() => setPublico(valor)} className="h-4 w-4 accent-[#14532D]" />
                  {titulo}
                </span>
                <span className="text-[13px] leading-snug text-suave">{texto}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {publico && (
          <div className="flex flex-col gap-3 rounded-[14px] bg-[#FBF1E3] p-4 lg:col-span-2">
            <label className="etiqueta">
              Provincia del torneo
              <select required value={provincia} onChange={(e) => setProvincia(e.target.value)} className="campo">
                <option value="">Elige la provincia</option>
                {PROVINCIAS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
              </select>
            </label>
            <label className="etiqueta">
              Municipio (opcional)
              <input maxLength={60} value={municipio} onChange={(e) => setMunicipio(e.target.value)} className="campo" />
            </label>
            <label className="etiqueta">
              Club o pistas (opcional)
              <input maxLength={80} value={lugar} onChange={(e) => setLugar(e.target.value)} className="campo" />
              <span className="text-xs font-normal text-suave">Lo verá cualquiera: no pongas una dirección particular.</span>
            </label>
            <label className="etiqueta">
              Máximo de jugadores
              <input type="number" min={2} max={100} required={!sinLimite} disabled={sinLimite} value={plazas} onChange={(e) => setPlazas(e.target.value)} className="campo disabled:opacity-50" />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={sinLimite} onChange={(e) => setSinLimite(e.target.checked)} className="h-5 w-5 accent-[#14532D]" />
              Sin límite (hasta 100, el tope de Rondia)
            </label>
            <div className="rounded-[12px] border-2 border-bosque bg-white p-3.5 text-sm leading-relaxed">
              <p className="font-semibold text-bosque">
                {gratis || (puedeCrear && !sinCupo)
                  ? gratis ? "Ahora es gratis (lanzamiento)" : "Incluido en tu plan"
                  : `Pagarás como máximo ${precioEuros(sinLimite ? 100 : Number(plazas) || 2)} €`}
              </p>
              {!gratis && !(puedeCrear && !sinCupo) && (
                <p className="text-[13px] text-suave">Pagas al cerrar las inscripciones, según los que sean: hasta 16, 10 € · hasta 26, 15 € · hasta 36, 20 € · +5 € cada 10 más.</p>
              )}
              <p className="mt-2 text-[13px] font-semibold">Antes de crearlo, ten en cuenta:</p>
              <ul className="list-disc pl-5 text-[13px] text-suave">
                {!gratis && !(puedeCrear && !sinCupo) && <li>Si no pagas en 7 días desde el cierre (o no cierras en 30), se borra y los inscritos pierden su plaza.</li>}
                <li>Puede apuntarse gente que no conoces. Tú decides a quién aceptas.</li>
                <li>Puede que no se llenen las plazas.</li>
              </ul>
            </div>
          </div>
        )}

        <fieldset className="flex flex-col gap-2 lg:col-span-2">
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

        <fieldset className="flex flex-col gap-2 lg:col-span-2">
          <legend className="etiqueta mb-1">Tipo de torneo</legend>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {(
              [
                ["liga", "Liga", "Todos juegan contra todos. Gana quien suma más puntos."],
                ["eliminatoria", "Eliminatoria", "Quien pierde, queda fuera. Se juega por rondas hasta la final."],
                ["grupos", "Grupos + eliminatoria", "Primero se juega por grupos; los mejores de cada uno pasan a la eliminatoria."],
                ["doble_liga", "Doble liga", "Dos grupos, cada uno con su liga; los mejores de cada grupo juegan después otra liga entre ellos."],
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

        {(tipo === "eliminatoria" || tipo === "grupos") && (
          <div className="flex flex-col gap-3 rounded-[14px] bg-[#FBF1E3] p-4 lg:col-span-2">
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
            {reglas(deporte).sets.map((n) => <option key={n} value={n}>{n} {n === 1 ? "set" : "sets"}</option>)}
          </select>
        </label>

        <label className="etiqueta">
          {reglas(deporte).unidad === "juegos" ? "Juegos por set" : "Puntos por set"}
          <input
            type="number"
            min={reglas(deporte).min}
            max={reglas(deporte).max}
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

        <fieldset className="flex flex-col gap-3 rounded-[14px] border-2 border-borde bg-white/50 p-4 lg:col-span-2">
          <legend className="sr-only">Premios</legend>
          <span className="flex flex-wrap items-center gap-2 font-semibold">
            <Copa className="h-5 w-5 text-bosque" />
            Premios (opcional)
            <span className="pildora bg-lima font-semibold text-bosque">Recomendado</span>
          </span>
          <span className="text-[13px] leading-snug text-suave">Un premio anima a la gente a apuntarse y a jugar sus partidos.</span>
          <button type="button" aria-expanded={verPremios} onClick={() => setVerPremios(!verPremios)} className="btn-secundario self-start">
            {verPremios ? "Quitar premios" : "Añadir premios"}
          </button>
          {verPremios && <EditorPremios premios={premios} cambiar={setPremios} conTercero={tipo === "liga" || tipo === "doble_liga" || tercerPuesto} />}
        </fieldset>

        <button disabled={guardando} className="btn-primario lg:col-span-2">
          {guardando ? "Creando…" : (puedeCrear && !sinCupo) || gratis ? "Crear torneo" : "Crear borrador"}
        </button>
        <p className="text-xs text-suave lg:col-span-2">El tipo no se puede cambiar una vez creado el torneo.</p>
        {error && <p className="text-sm text-arcilla-oscura lg:col-span-2">{error}</p>}
      </form>
    </main>
  );
}
