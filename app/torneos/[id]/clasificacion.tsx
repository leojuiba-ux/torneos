import Link from "next/link";
import type { FilaClasificacion } from "./tipos";

const signo = (n: number) => (n > 0 ? `+${n}` : n);

// Tabla de la liga. «recienCambiados» resalta un momento las filas que acaban de moverse en directo.
export default function Clasificacion({ tabla, recienCambiados, unidad }: { unidad: "juegos" | "puntos"; tabla: FilaClasificacion[]; recienCambiados: Set<string> }) {
  return (
    <div className="tarjeta overflow-x-auto py-2">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b">
            <th className="py-2 pr-3 text-xs font-normal text-suave">#</th>
            <th className="py-2 pr-3 text-xs font-normal text-suave">Jugador</th>
            <th className="py-2 pr-3 text-xs font-normal text-suave" title="Partidos jugados">PJ</th>
            <th className="py-2 pr-3 text-xs font-normal text-suave" title="Ganados">G</th>
            <th className="py-2 pr-3 text-xs font-normal text-suave" title="Perdidos">P</th>
            <th className="py-2 pr-3 text-xs font-normal text-suave">Pts</th>
            <th className="py-2 pr-3 text-xs font-normal text-suave" title="Diferencia de sets">Sets</th>
            <th className="py-2 text-xs font-normal text-suave" title={`Diferencia de ${unidad}`}>{unidad === "juegos" ? "Juegos" : "Tantos"}</th>
          </tr>
        </thead>
        <tbody>
          {tabla.map((f) => (
            <tr
              key={f.jugador_id}
              className={`border-b transition-colors duration-1000 last:border-0 ${recienCambiados.has(f.jugador_id) ? "bg-lima/50" : ""}`}
            >
              <td className={`py-2.5 pr-3 font-bold ${f.posicion === 1 ? "text-arcilla" : ""}`}>{f.posicion}</td>
              <td className="py-2.5 pr-3 font-semibold">
                <Link href={`/jugador/${f.jugador_id}`} className="hover:underline">{f.nombre_pareja ?? f.nombre}</Link>
              </td>
              <td className="py-2.5 pr-3">{f.jugados}</td>
              <td className="py-2.5 pr-3">{f.ganados}</td>
              <td className="py-2.5 pr-3">{f.perdidos}</td>
              <td className="py-2.5 pr-3 font-bold">{f.puntos}</td>
              <td className="py-2.5 pr-3">{signo(f.dif_sets)}</td>
              <td className="py-2.5">{signo(f.dif_juegos)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
