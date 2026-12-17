"use client";

import { useState } from "react";
import { PLANES, euros, precioPorTorneo } from "@/lib/planes";

// Pestañas informativas de la portada (para quien aún no ha entrado).
// Todos los paneles están en la página (solo se ocultan) para que los buscadores los lean.
const PREGUNTAS: [string, string][] = [
  ["¿Tienen que pagar los jugadores?", "No. Jugar en Rondia es gratis. Solo paga quien crea el torneo."],
  ["¿Necesitan contraseña?", "No. Se entra con el correo y un código de 6 cifras."],
  ["¿Puedo anotar a alguien sin correo?", "Sí. No recibe avisos y sus resultados los apunta el organizador."],
  ["¿Puedo hacer torneos de dobles?", "Sí. Las parejas se sortean al generar el calendario o el cuadro."],
  ["¿Quién puede ver mis datos?", "Tu perfil es privado por defecto y tú decides qué se enseña."],
  ["¿Desde qué edad se puede usar?", "Desde los 14 años. Con menos, hace falta autorización previa de tu madre, padre o tutor."],
];

const tarjeta = "tarjeta flex flex-col gap-1";
const texto = "text-sm leading-relaxed text-suave";

function Lista({ puntos }: { puntos: [string, string][] }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {puntos.map(([t, d]) => (
        <li key={t} className={tarjeta}>
          <span className="font-semibold text-bosque">{t}</span>
          <span className={texto}>{d}</span>
        </li>
      ))}
    </ul>
  );
}

const PESTANAS: { id: string; titulo: string; contenido: React.ReactNode }[] = [
  {
    id: "como",
    titulo: "Cómo funciona",
    contenido: (
      <ol className="flex flex-col gap-2.5">
        {[
          ["Crea el torneo", "Liga, doble liga, eliminatoria o grupos; individual o dobles. Privado o público."],
          ["Reúne a los jugadores", "Añádelos tú o, si es público, acepta las solicitudes que te lleguen."],
          ["Genera el calendario", "Rondia crea los partidos con su fecha límite."],
          ["Apuntad los resultados", "La clasificación se actualiza sola."],
        ].map(([t, d], i) => (
          <li key={t} className="tarjeta flex gap-3">
            <span className="font-display text-3xl font-bold leading-none text-arcilla">{i + 1}</span>
            <span className="flex flex-col gap-0.5">
              <span className="font-semibold text-bosque">{t}</span>
              <span className={texto}>{d}</span>
            </span>
          </li>
        ))}
      </ol>
    ),
  },
  {
    id: "deportes",
    titulo: "Deportes compatibles",
    contenido: (
      <Lista
        puntos={[
          ["Por sets y juegos", "Tenis, pádel y tenis playa."],
          ["Por sets y puntos", "Tenis de mesa, pickleball, squash, frontenis y bádminton."],
          ["Individual y dobles", "En todos los deportes, con su marcador propio."],
        ]}
      />
    ),
  },
  {
    id: "ventajas",
    titulo: "Ventajas para organizadores",
    contenido: (
      <Lista
        puntos={[
          ["Sin hacer tablas a mano", "Calendario, cuadro y clasificación se generan solos."],
          ["Sin perseguir a nadie", "Los jugadores apuntan sus resultados y reciben avisos antes de cada plazo."],
          ["Todo en directo", "Cualquier participante ve cómo va el torneo desde el móvil."],
          ["Más jugadores", "Publica tu torneo y recibe solicitudes de gente de tu zona. Tú decides quién entra."],
        ]}
      />
    ),
  },
  {
    id: "precios",
    titulo: "Precios",
    contenido: (
      <div className="flex flex-col gap-2.5">
        <p className="tarjeta bg-[#F4FBD3] text-sm leading-relaxed">
          <strong>Lanzamiento gratuito.</strong> Ahora crear torneos es gratis. Más adelante tendrán estos precios:
        </p>
        <table className="tarjeta w-full border-separate text-left text-sm">
          <tbody>
            {[["Hasta 16 jugadores", "10 €"], ["De 17 a 26", "15 €"], ["De 27 a 36", "20 €"], ["Cada 10 más", "+5 €"]].map(([j, p]) => (
              <tr key={j}>
                <th scope="row" className="py-1.5 font-semibold">{j}</th>
                <td className="py-1.5 text-right font-display text-xl font-bold text-bosque">{p}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h3 className="mt-2 font-display text-lg font-bold uppercase text-bosque">¿Organizas a menudo? Planes anuales</h3>
        <ul className="flex flex-col gap-2.5">
          {PLANES.map((p) => (
            <li key={p.slug} className={`${tarjeta} ${p.destacado ? "!border-2 !border-bosque" : ""}`}>
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-display text-xl font-bold uppercase text-bosque">{p.nombre}</span>
                <span className="font-display text-xl font-bold text-bosque">{euros(p.precioCents)}<span className="text-sm font-normal text-suave"> /año</span></span>
              </span>
              <span className={texto}>
                {p.torneos} torneos o {p.jugadores} jugadores, lo que se agote antes ({precioPorTorneo(p)} por torneo) · {p.ahorro} % de ahorro
              </span>
            </li>
          ))}
          <li className={`${tarjeta} border-dashed`}>
            <span className="font-display text-xl font-bold uppercase text-bosque">Wild Card</span>
            <span className={texto}>
              ¿Necesitas más o algo distinto? Pactamos el precio y los torneos contigo:{" "}
              <a href="mailto:info@gorondia.com" className="font-semibold text-bosque underline">info@gorondia.com</a>.
            </span>
          </li>
        </ul>
        <p className={texto}>Los planes incluyen insignias para tu perfil. Se podrán contratar cuando termine el lanzamiento gratuito. Jugar es siempre gratis.</p>
      </div>
    ),
  },
  {
    id: "faq",
    titulo: "Preguntas frecuentes",
    contenido: (
      <div className="flex flex-col gap-2.5">
        {PREGUNTAS.map(([q, r]) => (
          <details key={q} className="tarjeta">
            <summary className="cursor-pointer font-semibold text-bosque">{q}</summary>
            <p className={`${texto} mt-2`}>{r}</p>
          </details>
        ))}
      </div>
    ),
  },
];

export default function PortadaPestanas() {
  const [activa, setActiva] = useState(PESTANAS[0].id);
  return (
    <section aria-label="Sobre Rondia" className="flex flex-col gap-4">
      <div role="tablist" className="flex flex-wrap gap-2">
        {PESTANAS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            id={`tab-${p.id}`}
            aria-selected={activa === p.id}
            aria-controls={`panel-${p.id}`}
            onClick={() => setActiva(p.id)}
            className={`cursor-pointer rounded-full border-[1.5px] border-bosque px-3.5 py-2 text-[13px] font-semibold transition-colors ${
              activa === p.id ? "!border-bosque bg-bosque text-lima" : "bg-white text-bosque hover:bg-lima/40"
            }`}
          >
            {p.titulo}
          </button>
        ))}
      </div>
      {PESTANAS.map((p) => (
        <div key={p.id} role="tabpanel" id={`panel-${p.id}`} aria-labelledby={`tab-${p.id}`} hidden={activa !== p.id}>
          {p.contenido}
        </div>
      ))}
    </section>
  );
}
