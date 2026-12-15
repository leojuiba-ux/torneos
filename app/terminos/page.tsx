import { PaginaLegal, Seccion } from "@/app/components/pagina-legal";
import { ACTUALIZADO } from "@/lib/empresa";

export const metadata = {
  title: "Términos y condiciones",
  description: "Condiciones de uso de Rondia: cuentas, torneos, contenido de los usuarios y responsabilidades.",
  alternates: { canonical: "/terminos" },
};

export default function TerminosPage() {
  return (
    <PaginaLegal titulo="Términos y condiciones" aviso={`Última actualización: ${ACTUALIZADO}.`}>
      <Seccion titulo="1. Qué es Rondia">
        <p>Rondia es un servicio para organizar ligas y torneos amateur. Jugar en los torneos a los que te invitan es gratis; crear un torneo propio tiene un precio (ver el apartado «Precios, pago y reembolsos»). Al crear una cuenta o usar la web aceptas estos términos. Si no estás de acuerdo, no uses el servicio.</p>
      </Seccion>

      <Seccion titulo="2. Tu cuenta">
        <p>Entras con tu correo electrónico y un código de un solo uso. Debes usar un correo propio y mantener el acceso a él en secreto. Eres responsable de lo que se haga con tu cuenta.</p>
        <p>Puedes tener cuenta propia a partir de los 14 años. Si tienes menos de 14, solo puedes usar Rondia con la autorización previa de tu madre, padre o tutor legal, que debe enviarla a info@gorondia.com.</p>
        <p>Para pagar un torneo hay que ser mayor de 18 años o contar con el permiso de tu madre, padre o tutor. Puedes cambiar tus datos o borrar tu cuenta cuando quieras desde «Mi cuenta».</p>
      </Seccion>

      <Seccion titulo="3. Organizadores y jugadores">
        <p>Quien crea un torneo es su organizador: decide quién participa, genera el calendario y puede corregir resultados, cancelar o borrar el torneo. Los jugadores apuntan los resultados de sus partidos.</p>
        <p>Rondia es solo una herramienta: no organiza los torneos, no arbitra los partidos ni gestiona premios ni cuotas de inscripción entre organizadores y jugadores. Cualquier acuerdo entre organizadores y jugadores es ajeno a Rondia.</p>
        <p>Si un organizador añade a alguien como jugador, Rondia le envía un correo de invitación. El organizador debe tener permiso de esa persona para usar su correo.</p>
      </Seccion>

      <Seccion titulo="Torneos públicos">
        <p>En un torneo público, cualquier persona con cuenta puede pedir plaza y el organizador decide a quién acepta. Se paga al cerrar las inscripciones, según los jugadores que haya; si no se paga en 7 días desde el cierre, el torneo se borra.</p>
        <p>Rondia no comprueba la identidad de los usuarios ni responde de lo que ocurra en los encuentros entre ellos. Queda en lugares públicos o clubes; los menores deben ir con permiso y acompañados.</p>
      </Seccion>

      <Seccion titulo="4. Precios, pago y reembolsos">
        <p>Crear un torneo se paga una sola vez, según el número de jugadores (la tabla de precios está en Ajustes → «Torneos y precios»). El precio final se muestra antes de pagar. Quien organiza con frecuencia puede contratar un plan anual (Suplente, Titular o Crack): se paga una sola vez, incluye un número de torneos y de jugadores durante un año desde la contratación, termina cuando se agota lo primero y no se renueva automáticamente. Los organizadores con un plan Wild Card acuerdan sus condiciones directamente con nosotros.</p>
        <p>El pago se hace con tarjeta a través de Stripe, que es quien procesa los datos de pago: Rondia no ve ni guarda el número de tu tarjeta. El torneo se activa cuando Stripe confirma el pago. Puedes ampliar el número de jugadores pagando la diferencia.</p>
        <p>Si pagas y todavía no has generado el calendario ni el cuadro del torneo, puedes pedirnos el reembolso completo escribiendo a info@gorondia.com en los 14 días siguientes al pago. Una vez generado el calendario o el cuadro, el servicio ya se ha prestado y no hay reembolso, salvo que haya un error nuestro o un cobro duplicado, que devolvemos siempre. Estas condiciones no limitan los derechos que la ley reconoce a los consumidores.</p>
      </Seccion>

      <Seccion titulo="5. Uso aceptable">
        <ul className="list-disc pl-5">
          <li>No introducir datos falsos, ofensivos o que vulneren derechos de terceros.</li>
          <li>No suplantar a otras personas ni usar correos que no sean tuyos o que no tengas permiso para usar.</li>
          <li>No enviar invitaciones masivas ni usar la web para spam.</li>
          <li>No intentar acceder a datos de otros usuarios, saturar el servicio ni saltarte sus medidas de seguridad.</li>
        </ul>
        <p>Podemos suspender o eliminar cuentas y torneos que incumplan estas normas.</p>
      </Seccion>

      <Seccion titulo="6. Contenido y datos">
        <p>Los resultados, nombres y demás datos que introduces son tuyos y tú respondes de ellos. Nos autorizas a mostrarlos a los participantes del torneo y según la privacidad que elijas en tu perfil. Tu perfil es privado por defecto.</p>
        <p>Cómo tratamos tus datos personales está en la <a href="/politica" className="font-semibold text-bosque underline">política de privacidad</a>.</p>
      </Seccion>

      <Seccion titulo="7. Disponibilidad y cambios">
        <p>Hacemos lo posible para que el servicio funcione siempre, pero se ofrece «tal cual» y puede haber interrupciones, errores o cambios. Podemos modificar, limitar o retirar funciones. Si cambian estos términos de forma importante, te lo avisaremos en la web.</p>
      </Seccion>

      <Seccion titulo="8. Responsabilidad">
        <p>En la medida que permita la ley, Rondia no responde de los daños derivados del uso del servicio, de errores en los datos introducidos por los usuarios, de disputas entre participantes ni de la pérdida de datos. Nada de esto limita los derechos que la ley reconoce a los consumidores.</p>
      </Seccion>

      <Seccion titulo="9. Ley aplicable">
        <p>Estos términos se rigen por la legislación española. Más datos del titular en el <a href="/aviso-legal" className="font-semibold text-bosque underline">aviso legal</a>.</p>
      </Seccion>
    </PaginaLegal>
  );
}
