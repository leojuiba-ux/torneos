"use client";

import { useState } from "react";
import { instalar, useInstalacion } from "@/lib/instalar";

const parrafo = "text-sm leading-relaxed";

// Explica cómo instalar Rondia según el dispositivo y, si el navegador lo permite, lo instala con un botón.
export default function InstalarApp() {
  const estado = useInstalacion();
  const [rechazada, setRechazada] = useState(false);

  if (estado === null) return null;

  if (estado === "app") {
    return (
      <div className="tarjeta">
        <p className={parrafo}>
          <strong>Ya tienes Rondia instalada.</strong> La encontrarás junto al resto de aplicaciones de tu dispositivo.
        </p>
      </div>
    );
  }

  if (estado === "boton") {
    return (
      <div className="tarjeta flex flex-col items-start gap-3">
        <p className={parrafo}>Tu navegador permite instalar Rondia con un solo toque.</p>
        <button
          type="button"
          className="btn-verde"
          onClick={async () => setRechazada(!(await instalar()))}
        >
          Instalar Rondia
        </button>
        {rechazada && <p className={`${parrafo} text-suave`}>Sin problema. Puedes instalarla más tarde desde aquí.</p>}
      </div>
    );
  }

  if (estado === "ios") {
    return (
      <ol className="tarjeta flex list-decimal flex-col gap-1.5 pl-9">
        <li className={parrafo}>Abre gorondia.com en <strong>Safari</strong>.</li>
        <li className={parrafo}>
          Pulsa el botón <strong>Compartir</strong> (el cuadrado con una flecha hacia arriba).
        </li>
        <li className={parrafo}>
          Elige <strong>Añadir a pantalla de inicio</strong> y confirma con <strong>Añadir</strong>.
        </li>
      </ol>
    );
  }

  return (
    <ol className="tarjeta flex list-decimal flex-col gap-1.5 pl-9">
      <li className={parrafo}>
        Abre gorondia.com en <strong>Chrome</strong>, <strong>Edge</strong> o <strong>Samsung Internet</strong>.
      </li>
      <li className={parrafo}>
        Abre el menú del navegador (los tres puntos) y pulsa <strong>Instalar aplicación</strong> o{" "}
        <strong>Añadir a pantalla de inicio</strong>.
      </li>
      <li className={parrafo}>En el ordenador también puedes pulsar el icono de instalar que aparece a la derecha de la barra de direcciones.</li>
    </ol>
  );
}
