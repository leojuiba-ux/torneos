import { PaginaLegal, Seccion } from "@/app/components/pagina-legal";
import PanelCookies from "@/app/components/panel-cookies";
import { ACTUALIZADO } from "@/lib/empresa";

export const metadata = {
  title: "Cookies",
  description: "Qué cookies usa Rondia, para qué sirven y cómo elegir cuáles aceptas.",
  alternates: { canonical: "/cookies" },
};

export default function CookiesPage() {
  const th = "py-2 pr-3 text-left text-xs font-normal text-suave";
  const td = "py-2.5 pr-3 align-top";
  return (
    <PaginaLegal titulo="Cookies" aviso={`Última actualización: ${ACTUALIZADO}. Borrador pendiente de revisión legal antes del lanzamiento público.`}>
      <p className="text-sm leading-relaxed text-suave">
        Tú decides. Puedes cambiar esto cuando quieras desde el enlace «Cookies» del pie de la web.
      </p>
      <PanelCookies />

      <Seccion titulo="Qué son las cookies">
        <p>Son pequeños archivos que la web guarda en tu navegador. Unas son imprescindibles para que el servicio funcione y no necesitan tu permiso; las demás solo se instalan si las aceptas.</p>
      </Seccion>

      <Seccion titulo="Las que usamos">
        <div className="tarjeta overflow-x-auto py-2">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className={th}>Nombre</th>
                <th className={th}>Quién</th>
                <th className={th}>Para qué</th>
                <th className={th}>Duración</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b">
                <td className={td}>sb-…-auth-token</td>
                <td className={td}>Rondia (Supabase)</td>
                <td className={td}>Imprescindible: mantiene tu sesión abierta.</td>
                <td className={td}>Sesión / hasta cerrar sesión</td>
              </tr>
              <tr className="border-b">
                <td className={td}>rondia_consent</td>
                <td className={td}>Rondia</td>
                <td className={td}>Imprescindible: recuerda tu elección de cookies.</td>
                <td className={td}>6 meses</td>
              </tr>
              <tr className="border-b">
                <td className={td}>_ga, _ga_…</td>
                <td className={td}>Google Analytics</td>
                <td className={td}>Analítica (solo si la aceptas): cuenta visitas y páginas vistas de forma anónima.</td>
                <td className={td}>Hasta 2 años</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Seccion>

      <Seccion titulo="Cómo cambiarlas o borrarlas">
        <p>Puedes cambiar tu elección en cualquier momento con el panel de arriba. Si desactivas la analítica, borramos sus cookies. También puedes borrarlas desde los ajustes de tu navegador.</p>
        <p>Google puede tratar datos fuera de la Unión Europea; consulta la <a href="/politica" className="font-semibold text-bosque underline">política de privacidad</a> para más información.</p>
      </Seccion>
    </PaginaLegal>
  );
}
