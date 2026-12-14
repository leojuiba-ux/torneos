import Link from "next/link";
import { EMPRESA } from "@/lib/empresa";

export const metadata = { title: "Política de privacidad · Rondia" };

export default function PoliticaPage() {
  const h = "titulo-3 mt-2";
  const p = "text-sm leading-relaxed";
  return (
    <main className="mx-auto flex max-w-2xl lg:max-w-3xl flex-col gap-3 p-6">
      <Link href="/" className="enlace-volver">Rondia</Link>
      <h1 className="titulo-1">Política de privacidad</h1>
      <p className="text-xs text-suave">Versión 2026-12.</p>

      <h2 className={h}>Quién trata tus datos</h2>
      <p className={p}>
        El responsable del tratamiento es {EMPRESA.nombre}, titular de Rondia (gorondia.com), una plataforma para
        organizar ligas y torneos amateur. Para cualquier duda sobre tus datos o para ejercer tus derechos puedes
        escribir a <a href={`mailto:${EMPRESA.email}`} className="font-semibold text-bosque underline">{EMPRESA.email}</a>.
      </p>

      <h2 className={h}>Qué datos guardamos</h2>
      <p className={p}>
        Tu correo electrónico (para entrar con código, sin contraseña), tu nombre, un alias opcional, los torneos en los
        que participas, los resultados de tus partidos y, si la usas, tu lista de jugadores favoritos (solo la ves tú).
        De ellos calculamos tus estadísticas y, si no los desactivas, te enviamos avisos por correo (recordatorios de plazo, resultados de tus partidos y un resumen semanal si organizas). Con los resultados de tus partidos individuales calculamos además un nivel interno, que no se muestra a nadie y que usamos solo para formar parejas y cuadros más equilibrados. Cada correo lleva un enlace para darte de baja de los avisos. Si activas las notificaciones en tu móvil, guardamos la dirección técnica que tu navegador nos da para enviarlas; la borramos al apagarlas o si deja de funcionar.
      </p>

      <p className={p}>
        Si quieres, tu provincia y municipio (nunca tu dirección ni tu GPS), para enseñarte torneos públicos cercanos. Puedes
        cambiarlos o quitarlos en Ajustes → Ubicación.
      </p>

      <h2 className={h}>Torneos públicos</h2>
      <p className={p}>
        Un torneo público (nombre, lugar, nombre del organizador y número de inscritos) lo ve cualquier persona con cuenta. Si
        pides unirte, su organizador ve tu nombre, foto, alias, provincia y municipio y cuántos partidos has jugado y ganado;
        nunca tu correo.
      </p>

      <h2 className={h}>Quién ve qué</h2>
      <p className={p}>
        Tu perfil es privado por defecto: solo tú lo ves. Tú decides si tus números, torneos, historial y cara a cara los
        ven tus compañeros de torneo o cualquier persona. Tu correo nunca se muestra a otros jugadores; solo lo ve el
        organizador del torneo al que te invita.
      </p>
      <p className={p}>
        Aunque tu perfil sea privado, los participantes de un mismo torneo ven entre sí el nombre y los resultados de
        ese torneo, porque forman parte de su clasificación y calendario.
      </p>

      <h2 className={h}>Para qué los usamos</h2>
      <p className={p}>
        Para gestionar los torneos, enviarte invitaciones y códigos de acceso por correo y mostrar tus estadísticas.
        No vendemos tus datos ni los usamos para publicidad.
      </p>

      <h2 className={h}>Menores de edad</h2>
      <p className={p}>
        A partir de los 14 años puedes consentir tú el tratamiento de tus datos (artículo 7 de la Ley Orgánica 3/2018). Si
        tienes menos de 14, ese consentimiento debe darlo tu madre, padre o tutor legal antes de que uses Rondia, escribiendo
        a info@gorondia.com; si sabemos que falta, borraremos la cuenta. Si un organizador anota a un menor de 14 años como
        jugador, debe tener antes ese permiso. A cualquier menor le recomendamos mantener el perfil en privado.
      </p>

      <h2 className={h}>Tus derechos</h2>
      <p className={p}>
        Puedes cambiar tu nombre, alias y correo y ajustar tu privacidad en cualquier momento desde tu cuenta. Puedes
        borrar tu cuenta cuando quieras: se eliminan tu acceso y tus datos personales, y tus partidos ya jugados quedan
        en los torneos de los demás como «Jugador eliminado». También puedes solicitar acceso, rectificación, oposición,
        limitación o portabilidad de tus datos escribiéndonos, y reclamar ante la Agencia Española de Protección de
        Datos (aepd.es) si crees que no los tratamos bien.
      </p>

      <h2 className={h}>Dónde se guardan</h2>
      <p className={p}>
        Los datos se almacenan en servidores de Supabase (Unión Europea) los correos se envían a través de Resend y los pagos los procesa Stripe (nosotros no vemos ni guardamos los datos de tu tarjeta).
        La web se aloja en Vercel.
      </p>
    </main>
  );
}
