/* =========================================================
   ANESTESIA SEGURA — MODO SIN CONEXIÓN
   =========================================================

   Guarda una copia de la aplicación en el teléfono para
   que abra aunque no haya señal.

   ⚠️  IMPORTANTE:
   Cuando publique una versión nueva, cambie el número
   de VERSION (y también el de js/config.js) para que
   los teléfonos descarguen los archivos actualizados.
   ========================================================= */

const VERSION = "1.1.0";
const CACHE = "anestesia-segura-" + VERSION;

const ARCHIVOS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/estilos.css",
  "./js/config.js",
  "./js/datos.js",
  "./js/nucleo.js",
  "./js/api.js",
  "./js/estado.js",
  "./js/incidencias.js",
  "./js/pantallas-basicas.js",
  "./js/pantalla-formulario.js",
  "./js/pantallas-eventos.js",
  "./js/pantallas-gestion.js",
  "./js/pantalla-informe.js",
  "./js/app.js",
  "./iconos/icono-192.png",
  "./iconos/icono-512.png",
];

/* ---------------------------------------------------------
   INSTALACIÓN
   --------------------------------------------------------- */

/*
  En pruebas locales no se guarda copia: así los cambios se
  ven al recargar, sin tener que borrar nada a mano.
*/
const EN_PRUEBAS =
  self.location.hostname === "localhost" ||
  self.location.hostname === "127.0.0.1";

self.addEventListener("install", (evento) => {
  if (EN_PRUEBAS) {
    self.skipWaiting();
    return;
  }

  evento.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ARCHIVOS))
      .then(() => self.skipWaiting())
      .catch((error) => {
        console.warn("No se pudo guardar la copia local:", error);
      })
  );
});

/* ---------------------------------------------------------
   ACTIVACIÓN — borra versiones viejas
   --------------------------------------------------------- */

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nombres) =>
        Promise.all(
          nombres
            .filter((nombre) => nombre !== CACHE)
            .map((nombre) => caches.delete(nombre))
        )
      )
      .then(() => self.clients.claim())
  );
});

/* ---------------------------------------------------------
   PETICIONES
   --------------------------------------------------------- */

self.addEventListener("fetch", (evento) => {
  if (EN_PRUEBAS) return;

  const peticion = evento.request;

  /* Solo se manejan lecturas normales */
  if (peticion.method !== "GET") return;

  const url = new URL(peticion.url);

  /*
    Nunca se guarda en caché la comunicación con Google:
    los datos deben viajar siempre en vivo.
  */
  if (
    url.hostname.includes("google.com") ||
    url.hostname.includes("googleusercontent.com")
  ) {
    return;
  }

  /* Solo archivos de esta misma aplicación */
  if (url.origin !== self.location.origin) return;

  /*
    La página principal se busca primero en la red,
    para que los cambios lleguen rápido.
  */
  if (peticion.mode === "navigate") {
    evento.respondWith(
      fetch(peticion)
        .then((respuesta) => {
          const copia = respuesta.clone();
          caches.open(CACHE).then((cache) => cache.put(peticion, copia));
          return respuesta;
        })
        .catch(() =>
          caches.match(peticion).then(
            (guardada) => guardada || caches.match("./index.html")
          )
        )
    );
    return;
  }

  /* El resto se sirve desde la copia local si existe */
  evento.respondWith(
    caches.match(peticion).then((guardada) => {
      if (guardada) return guardada;

      return fetch(peticion)
        .then((respuesta) => {
          if (respuesta && respuesta.status === 200) {
            const copia = respuesta.clone();
            caches
              .open(CACHE)
              .then((cache) => cache.put(peticion, copia));
          }
          return respuesta;
        })
        .catch(() => guardada);
    })
  );
});
