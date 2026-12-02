import { PaginaLegal, Seccion } from "@/app/components/pagina-legal";
import { ACTUALIZADO } from "@/lib/empresa";

export const metadata = {
  title: "Términos y condiciones",
  description: "Condiciones de uso de Rondia: cuentas, torneos, contenido de los usuarios y responsabilidades.",
  alternates: { canonical: "/terminos" },
};

export default function TerminosPage() {
  return (
    <PaginaLegal titulo="Términos y condiciones" aviso={`Última actualización: ${ACTUALIZADO}. Borrador pendiente de revisión legal antes del lanzamiento público.`}>
      <Seccion titulo="1. Qué es Rondia">
        <p>Rondia es un servicio gratuito para organizar ligas y torneos amateur. Al crear una cuenta o usar la web aceptas estos términos. Si no estás de acuerdo, no uses el servicio.</p>
      </Seccion>

      <Seccion titulo="2. Tu cuenta">
        <p>Entras con tu correo electrónico y un código de un solo uso. Debes usar un correo propio y mantener el acceso a él en secreto. Eres responsable de lo que se haga con tu cuenta.</p>
        <p>Debes tener al menos 14 años. Si eres menor de esa edad, necesitas el consentimiento de tu madre, padre o tutor legal. Puedes cambiar tus datos o borrar tu cuenta cuando quieras desde «Mi cuenta».</p>
      </Seccion>

      <Seccion titulo="3. Organizadores y jugadores">
        <p>Quien crea un torneo es su organizador: decide quién participa, genera el calendario y puede corregir resultados, cancelar o borrar el torneo. Los jugadores apuntan los resultados de sus partidos.</p>
        <p>Rondia es solo una herramienta: no organiza los torneos, no arbitra los partidos ni gestiona pagos, premios o inscripciones. Cualquier acuerdo entre organizadores y jugadores es ajeno a Rondia.</p>
        <p>Si un organizador añade a alguien como jugador, Rondia le envía un correo de invitación. El organizador debe tener permiso de esa persona para usar su correo.</p>
      </Seccion>

      <Seccion titulo="4. Uso aceptable">
        <ul className="list-disc pl-5">
          <li>No introducir datos falsos, ofensivos o que vulneren derechos de terceros.</li>
          <li>No suplantar a otras personas ni usar correos que no sean tuyos o que no tengas permiso para usar.</li>
          <li>No enviar invitaciones masivas ni usar la web para spam.</li>
          <li>No intentar acceder a datos de otros usuarios, saturar el servicio ni saltarte sus medidas de seguridad.</li>
        </ul>
        <p>Podemos suspender o eliminar cuentas y torneos que incumplan estas normas.</p>
      </Seccion>

      <Seccion titulo="5. Contenido y datos">
        <p>Los resultados, nombres y demás datos que introduces son tuyos y tú respondes de ellos. Nos autorizas a mostrarlos a los participantes del torneo y según la privacidad que elijas en tu perfil. Tu perfil es privado por defecto.</p>
        <p>Cómo tratamos tus datos personales está en la <a href="/politica" className="font-semibold text-bosque underline">política de privacidad</a>.</p>
      </Seccion>

      <Seccion titulo="6. Disponibilidad y cambios">
        <p>Hacemos lo posible para que el servicio funcione siempre, pero se ofrece «tal cual» y puede haber interrupciones, errores o cambios. Podemos modificar, limitar o retirar funciones. Si cambian estos términos de forma importante, te lo avisaremos en la web.</p>
      </Seccion>

      <Seccion titulo="7. Responsabilidad">
        <p>En la medida que permita la ley, Rondia no responde de los daños derivados del uso del servicio, de errores en los datos introducidos por los usuarios, de disputas entre participantes ni de la pérdida de datos. Nada de esto limita los derechos que la ley reconoce a los consumidores.</p>
      </Seccion>

      <Seccion titulo="8. Ley aplicable">
        <p>Estos términos se rigen por la legislación española. Más datos del titular en el <a href="/aviso-legal" className="font-semibold text-bosque underline">aviso legal</a>.</p>
      </Seccion>
    </PaginaLegal>
  );
}
