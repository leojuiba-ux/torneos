// Service worker de Rondia: lo que hace falta para que la web se pueda instalar como app
// y no enseñe la pantalla del dinosaurio cuando no hay conexión.
//
// Reglas:
// - Las páginas siempre se piden a internet (así nadie ve datos viejos ni de otra cuenta).
//   Si no hay conexión, se enseña /offline.html.
// - Los archivos de /_next/static llevan un código en el nombre y no cambian nunca: se guardan y se reutilizan.
// - Logos e iconos se sirven guardados y se actualizan por detrás.
// - Nada de /api ni de Supabase pasa por aquí.

const VERSION = "rondia-v1";
const ESTATICOS = `${VERSION}-estaticos`;
const PRECARGA = ["/offline.html", "/logo.svg", "/icono-192.png"];

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches.open(ESTATICOS).then((cache) => cache.addAll(PRECARGA)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nombres) => Promise.all(nombres.filter((n) => !n.startsWith(VERSION)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (evento) => {
  const peticion = evento.request;
  if (peticion.method !== "GET") return;

  const url = new URL(peticion.url);
  if (url.origin !== self.location.origin) return; // Supabase, Stripe, analítica… van directos
  if (url.pathname.startsWith("/api/")) return;

  // Páginas: primero internet; sin conexión, la página de aviso.
  if (peticion.mode === "navigate") {
    evento.respondWith(fetch(peticion).catch(() => caches.match("/offline.html")));
    return;
  }

  // Archivos de la build (JS, CSS, fuentes): no cambian, se guardan la primera vez.
  if (url.pathname.startsWith("/_next/static/")) {
    evento.respondWith(
      caches.match(peticion).then(
        (guardada) =>
          guardada ||
          fetch(peticion).then((respuesta) => {
            if (respuesta.ok) {
              const copia = respuesta.clone();
              caches.open(ESTATICOS).then((cache) => cache.put(peticion, copia));
            }
            return respuesta;
          }),
      ),
    );
    return;
  }

  // Imágenes e iconos propios: lo guardado al momento y se refresca por detrás.
  if (/\.(?:png|svg|ico|webp|jpg|jpeg)$/.test(url.pathname)) {
    evento.respondWith(
      caches.open(ESTATICOS).then((cache) =>
        cache.match(peticion).then((guardada) => {
          const red = fetch(peticion)
            .then((respuesta) => {
              if (respuesta.ok) cache.put(peticion, respuesta.clone());
              return respuesta;
            })
            .catch(() => guardada);
          return guardada || red;
        }),
      ),
    );
  }
});
