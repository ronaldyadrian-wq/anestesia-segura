/* =========================================================
   ANESTESIA SEGURA — MODO SIN CONEXIÓN
   =========================================================

   Guarda una copia de la aplicación en el teléfono para
   que abra aunque no haya señal.

   Cómo funciona:
   siempre se pide primero a la red y la copia local queda
   como respaldo para cuando no hay señal. Así nadie se
   queda usando una versión vieja sin darse cuenta.

   Conviene igual subir el número de VERSION (y el de
   js/config.js) al publicar cambios, para que la copia
   guardada se renueve por completo.
   ========================================================= */

const VERSION = "1.2.0";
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
    SIEMPRE se pide primero a la red, y la copia local queda
    como respaldo para cuando no hay señal.

    Es un poco más lento al abrir, pero garantiza que nadie
    se quede usando una versión vieja de la aplicación sin
    darse cuenta. En un registro clínico eso importa más que
    unos milisegundos.
  */
  evento.respondWith(
    fetch(peticion)
      .then((respuesta) => {
        if (respuesta && respuesta.status === 200) {
          const copia = respuesta.clone();
          caches.open(CACHE).then((cache) => cache.put(peticion, copia));
        }
        return respuesta;
      })
      .catch(() =>
        caches.match(peticion).then((guardada) => {
          if (guardada) return guardada;

          /* Sin señal y sin copia: al menos se abre la portada */
          if (peticion.mode === "navigate") {
            return caches.match("./index.html");
          }

          return Response.error();
        })
      )
  );
});
