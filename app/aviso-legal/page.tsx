import { PaginaLegal, Seccion } from "@/app/components/pagina-legal";
import { ACTUALIZADO, EMPRESA } from "@/lib/empresa";

export const metadata = {
  title: "Aviso legal",
  description: "Datos del titular de Rondia (gorondia.com) y condiciones legales de uso del sitio web.",
  alternates: { canonical: "/aviso-legal" },
};

export default function AvisoLegalPage() {
  return (
    <PaginaLegal titulo="Aviso legal" aviso={`Última actualización: ${ACTUALIZADO}. Borrador pendiente de revisión legal antes del lanzamiento público.`}>
      <Seccion titulo="Titular del sitio web">
        <p>En cumplimiento del artículo 10 de la Ley 34/2002 de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE), se informa de que este sitio web es titularidad de:</p>
        <ul className="list-disc pl-5">
          <li>Titular: {EMPRESA.nombre}</li>
          {EMPRESA.nif && <li>NIF/CIF: {EMPRESA.nif}</li>}
          {EMPRESA.domicilio && <li>Domicilio: {EMPRESA.domicilio}</li>}
          <li>Correo electrónico de contacto: {EMPRESA.email}</li>
          <li>Sitio web: {EMPRESA.web}</li>
        </ul>
      </Seccion>

      <Seccion titulo="Objeto">
        <p>Rondia es una plataforma para organizar ligas y torneos amateur: calendario, resultados, clasificación y estadísticas. El acceso y uso de la web atribuye la condición de usuario e implica la aceptación de este aviso legal y de los <a href="/terminos" className="font-semibold text-bosque underline">términos y condiciones</a>.</p>
      </Seccion>

      <Seccion titulo="Propiedad intelectual e industrial">
        <p>El diseño de la web, su código, el nombre «Rondia», el logotipo y los textos son titularidad del titular o se usan con la debida autorización, y están protegidos por la normativa de propiedad intelectual e industrial. No se permite su reproducción, distribución o transformación sin autorización expresa.</p>
        <p>Los datos y resultados que los usuarios introducen en sus torneos siguen siendo suyos; al introducirlos, autorizan a Rondia a mostrarlos a los demás participantes del torneo y según la configuración de privacidad de cada perfil.</p>
      </Seccion>

      <Seccion titulo="Responsabilidad">
        <p>El titular procura que la información de la web sea correcta y que el servicio esté disponible, pero no garantiza la ausencia de errores ni de interrupciones. Los resultados, calendarios y demás datos de cada torneo los introducen y son responsabilidad de sus organizadores y participantes.</p>
        <p>El titular no se hace responsable de los daños derivados de un uso indebido de la web, de fallos de terceros (conexión, proveedores) ni del contenido de sitios web enlazados.</p>
      </Seccion>

      <Seccion titulo="Protección de datos y cookies">
        <p>El tratamiento de datos personales se describe en la <a href="/politica" className="font-semibold text-bosque underline">política de privacidad</a> y el uso de cookies en la <a href="/cookies" className="font-semibold text-bosque underline">política de cookies</a>.</p>
      </Seccion>

      <Seccion titulo="Legislación y jurisdicción">
        <p>Este aviso se rige por la legislación española. Para cualquier controversia, y salvo que la ley establezca otro fuero para los consumidores, las partes se someten a los juzgados y tribunales del domicilio del titular.</p>
      </Seccion>
    </PaginaLegal>
  );
}
