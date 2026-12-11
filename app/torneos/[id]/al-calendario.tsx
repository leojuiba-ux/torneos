"use client";

import { useState } from "react";

// Botón «Al calendario»: guarda la fecha límite del partido en el calendario del móvil o en Google Calendar.
// - iPhone, Outlook, Android con otro calendario: descarga un archivo .ics que el móvil abre para «Añadir».
// - Google Calendar: abre la pantalla de crear evento con todo ya rellenado.
export default function AlCalendario({ torneoId, torneo, partido, fecha }: { torneoId: string; torneo: string; partido: string; fecha: string }) {
  const [abierto, setAbierto] = useState(false);

  const titulo = `🎾 Último día: ${partido}`;
  const detalle = `Fecha límite para jugar este partido de «${torneo}». Apunta el resultado en Rondia: `;
  const parametros = new URLSearchParams({ t: titulo.slice(0, 150), d: torneo.slice(0, 150), f: fecha, id: torneoId });
  const urlIcs = `/api/calendario?${parametros}`;

  // Evento de día completo: en Google la fecha de fin es el día siguiente.
  const fin = new Date(`${fecha}T12:00:00Z`);
  fin.setUTCDate(fin.getUTCDate() + 1);
  const compacta = (d: string) => d.replaceAll("-", "");
  const urlGoogle = (origen: string) =>
    `https://calendar.google.com/calendar/render?${new URLSearchParams({
      action: "TEMPLATE",
      text: titulo,
      dates: `${compacta(fecha)}/${compacta(fin.toISOString().slice(0, 10))}`,
      details: `${detalle}${origen}/torneos/${torneoId}`,
    })}`;

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className="btn-nav">
        Al calendario
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a href={urlIcs} className="btn-nav" onClick={() => setAbierto(false)}>
        Calendario del móvil
      </a>
      <a
        href="#"
        className="btn-nav"
        onClick={(e) => {
          e.preventDefault();
          window.open(urlGoogle(window.location.origin), "_blank", "noopener");
          setAbierto(false);
        }}
      >
        Google Calendar
      </a>
      <button type="button" onClick={() => setAbierto(false)} className="text-sm font-semibold text-suave" aria-label="Cerrar">
        ✕
      </button>
    </div>
  );
}
