// Service worker de Rondia: lo que hace falta para que la web se pueda instalar como app
// y no enseñe la pantalla del dinosaurio cuando no hay conexión.
//
// Reglas:
// - Las páginas siempre se piden a internet (así nadie ve datos viejos ni de otra cuenta).
//   Si no hay conexión, se enseña /offline.html.
// - Los archivos de /_next/static llevan un código en el nombre y no cambian nunca: se guardan y se reutilizan.
// - Logos e iconos se sirven guardados y se actualizan por detrás.
// - Nada de /api ni de Supabase pasa por aquí.
// - Recibe las notificaciones (push) y, al tocarlas, abre el torneo.

const VERSION = "rondia-v2";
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

// Notificaciones: el servidor envía { titulo, cuerpo, url, etiqueta } (ver lib/push-servidor.ts).
self.addEventListener("push", (evento) => {
  let datos = {};
  try {
    datos = evento.data ? evento.data.json() : {};
  } catch {
    datos = { cuerpo: evento.data ? evento.data.text() : "" };
  }
  evento.waitUntil(
    self.registration.showNotification(datos.titulo || "Rondia", {
      body: datos.cuerpo || "",
      icon: "/icono-192.png",
      badge: "/icono-maskable-192.png",
      tag: datos.etiqueta,
      renotify: !!datos.etiqueta,
      data: { url: datos.url || "/" },
      lang: "es",
    }),
  );
});

// Al tocar la notificación: si Rondia ya está abierta, se usa esa ventana; si no, se abre una nueva.
self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  const ruta = (evento.notification.data && evento.notification.data.url) || "/";
  const destino = new URL(ruta.startsWith("/") ? ruta : "/", self.location.origin).href;
  evento.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((ventanas) => {
      for (const v of ventanas) {
        if (new URL(v.url).origin === self.location.origin && "focus" in v) {
          return v.focus().then(() => ("navigate" in v ? v.navigate(destino) : undefined));
        }
      }
      return self.clients.openWindow(destino);
    }),
  );
});
