import Link from "next/link";
import { RolCuenta } from "@/app/components/rol-cuenta";
import InstalarApp from "@/app/components/instalar-app";

const parrafo = "text-sm leading-relaxed";

function Titulo({ children }: { children: React.ReactNode }) {
  return <h2 className="titulo-2">{children}</h2>;
}

export function ComoFunciona() {
  return (
    <>
      <Titulo>Cómo funciona</Titulo>
      <ol className="flex flex-col gap-3">
        {[
          ["Crea el torneo", "Elige liga (todos contra todos) o eliminatoria, individual o dobles, y cuántos sets y juegos se juegan."],
          ["Añade a los jugadores", "Pon el nombre y el correo de cada uno, o elige a tus favoritos. Los jugadores no necesitan contraseña: entran con un código que les llega al correo."],
          ["Genera el calendario o el cuadro", "Cuando estén todos, Rondia crea los partidos con su fecha límite."],
          ["Cada uno apunta sus resultados", "La clasificación se actualiza sola y los jugadores reciben avisos por correo antes de que venza un plazo."],
        ].map(([t, d], i) => (
          <li key={t} className="tarjeta flex gap-3">
            <span className="font-display text-2xl font-bold text-arcilla">{i + 1}</span>
            <span className="flex flex-col gap-0.5">
              <span className="font-semibold">{t}</span>
              <span className={`${parrafo} text-suave`}>{d}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className={`${parrafo} text-suave`}>
        Si juegas dobles, las parejas se sortean al generar el cuadro o el calendario. En una eliminatoria, quien pierde queda fuera;
        si no sois 4, 8, 16… jugadores, algunos pasan directamente a la siguiente ronda.
      </p>
    </>
  );
}

export function Torneos() {
  return (
    <>
      <Titulo>Torneos y precios</Titulo>
      <p className={parrafo}>
        Cualquier persona puede crear un torneo pagándolo una vez. El precio depende de cuántos jugadores tenga:
      </p>
      <div className="tarjeta overflow-x-auto py-2">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="py-2 pr-3 text-xs font-normal text-suave">Jugadores</th>
              <th className="py-2 text-xs font-normal text-suave">Precio</th>
            </tr>
          </thead>
          <tbody>
            {[
              ["Hasta 16", "10 €"],
              ["De 17 a 26", "15 €"],
              ["De 27 a 36", "20 €"],
              ["Más de 36", "+5 € por cada 10 jugadores más"],
            ].map(([j, p]) => (
              <tr key={j} className="border-b last:border-0">
                <td className="py-2.5 pr-3 font-semibold">{j}</td>
                <td className="py-2.5">{p}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3 className="titulo-3">Cómo se crea un torneo de pago</h3>
      <ol className="flex list-decimal flex-col gap-1.5 pl-5">
        <li className={parrafo}>Configuras el torneo y añades a tus jugadores. Hasta aquí no pagas nada.</li>
        <li className={parrafo}>Cuando lo tienes listo, pulsas «Pagar y activar el torneo».</li>
        <li className={parrafo}>Al confirmarse el pago, el torneo se activa, se envían las invitaciones y puedes generar el calendario.</li>
      </ol>
      <p className={`${parrafo} text-suave`}>
        Si no lo pagas, el torneo se queda en Borradores (al final de Mis torneos) durante 30 días y después se borra junto con los
        jugadores que añadiste. Puedes descartarlo antes cuando quieras.
      </p>
      <p className={`${parrafo} text-suave`}>
        El pago cubre el tramo de jugadores que elegiste. Quien crea el torneo es su organizador: lo gestiona después como cualquier otro.
      </p>
    </>
  );
}

export function Planes() {
  return (
    <>
      <Titulo>Planes</Titulo>
      <RolCuenta />
      {[
        ["Jugador", "Gratis para jugar", "Te apuntas a los torneos a los que te invitan, apuntas tus resultados y sigues la clasificación. Si quieres crear un torneo, lo pagas una vez (ver Torneos y precios)."],
        ["Organizador", "Torneos sin límite", "Crea todos los torneos que quieras sin pagar uno a uno. Pensado para clubes, gimnasios y escuelas que organizan muchos. Este rol lo asigna Rondia."],
      ].map(([t, sub, d]) => (
        <section key={t} className="tarjeta flex flex-col gap-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="font-display text-xl font-bold uppercase text-bosque">{t}</span>
            <span className="text-xs font-semibold text-suave">{sub}</span>
          </span>
          <p className={`${parrafo} text-suave`}>{d}</p>
        </section>
      ))}
      <p className={parrafo}>
        <strong>Para ser organizador, contacta con nosotros:</strong>{" "}
        <a href="mailto:info@gorondia.com" className="font-semibold text-bosque underline">info@gorondia.com</a>.
      </p>
    </>
  );
}

export function Cancelaciones() {
  return (
    <>
      <Titulo>Cancelar un torneo</Titulo>
      <p className={parrafo}>
        Para evitar cancelaciones por error, cancelar un torneo pide un código de 6 cifras que te enviamos al correo de tu cuenta.
        El código caduca a los 15 minutos.
      </p>
      <ul className="flex list-disc flex-col gap-1.5 pl-5">
        <li className={parrafo}>Cancelar congela el torneo: se conservan jugadores, partidos y resultados, pero no se pueden apuntar más resultados.</li>
        <li className={parrafo}>Puedes reactivarlo después sin código.</li>
        <li className={parrafo}>Los torneos pagados no se pueden borrar, solo cancelar. Un borrador sin pagar sí se puede descartar.</li>
      </ul>
      <p className={`${parrafo} text-suave`}>
        Si crees que ha habido un error con un pago, escríbenos a{" "}
        <a href="mailto:info@gorondia.com" className="font-semibold text-bosque underline">info@gorondia.com</a>.
      </p>
    </>
  );
}

export function Privacidad() {
  return (
    <>
      <Titulo>Privacidad</Titulo>
      <p className={parrafo}>
        Tú decides qué ven los demás de tu perfil y qué avisos por correo recibes. Los organizadores solo ven el correo de los jugadores
        que han añadido a su torneo.
      </p>
      <div className="flex flex-wrap gap-2">
        <Link href="/perfil/privacidad" className="btn-verde">Mi privacidad</Link>
        <Link href="/perfil/avisos" className="btn-secundario">Avisos por correo</Link>
      </div>
      <h3 className="titulo-3">Documentos legales</h3>
      <div className="flex flex-wrap gap-2">
        <Link href="/politica" className="btn-nav">Política de privacidad</Link>
        <Link href="/cookies" className="btn-nav">Cookies</Link>
        <Link href="/terminos" className="btn-nav">Términos</Link>
        <Link href="/aviso-legal" className="btn-nav">Aviso legal</Link>
      </div>
    </>
  );
}

export function Cuenta() {
  return (
    <>
      <Titulo>Cuenta</Titulo>
      <p className={parrafo}>
        Entras con tu correo y un código, sin contraseña. Desde aquí puedes ver tu perfil, cambiar el correo, cerrar sesión o borrar tu cuenta.
      </p>
      <div className="flex flex-wrap gap-2">
        <Link href="/perfil" className="btn-verde">Mi perfil</Link>
        <Link href="/perfil/cuenta" className="btn-secundario">Mi cuenta</Link>
      </div>
    </>
  );
}

export function Instalar() {
  return (
    <>
      <Titulo>Instalar la app</Titulo>
      <p className={parrafo}>
        Puedes tener Rondia en el móvil o en el ordenador como una aplicación más: con su icono, a pantalla completa y sin
        tener que buscar la web cada vez. No ocupa casi nada y se actualiza sola.
      </p>
      <InstalarApp />
      <p className={`${parrafo} text-suave`}>
        Para entrar en la app usa el código de 6 cifras que te llega al correo: así la sesión se abre dentro de la app y no en el
        navegador.
      </p>
    </>
  );
}
