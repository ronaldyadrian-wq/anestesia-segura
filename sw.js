/* =========================================================
   ANESTESIA SEGURA — MODO SIN CONEXIÓN
   =========================================================

   Guarda una copia de la aplicación en el teléfono para
   que abra aunque no haya señal.

   Cómo funciona:

   · La portada y js/config.js se piden siempre a la red,
     porque dicen a qué hoja de Google se conecta y qué
     versión es. Nadie se queda con una copia vieja de eso.

   · Los demás archivos se sirven al instante desde la copia
     local y se actualizan detrás, sin hacer esperar.

   Conviene igual subir el número de VERSION (y el de
   js/config.js) al publicar cambios, para que la copia
   guardada se renueve por completo.
   ========================================================= */

const VERSION = "1.6.2";
const CACHE = "anestesia-segura-" + VERSION;

/*
  La portada pide cada archivo con ?v=VERSION detrás, para obligar
  a Safari a bajarlo cuando cambia. La copia local tiene que
  guardarlos con esa misma dirección; si no, no coincidirían y la
  aplicación no abriría sin señal.
*/
const CON_VERSION = [
  "./css/estilos.css",
  "./js/config.js",
  "./js/datos.js",
  "./js/nucleo.js",
  "./js/api.js",
  "./js/almacen.js",
  "./js/estado.js",
  "./js/incidencias.js",
  "./js/pantallas-basicas.js",
  "./js/pantalla-formulario.js",
  "./js/pantallas-eventos.js",
  "./js/pantallas-gestion.js",
  "./js/pantalla-informe.js",
  "./js/app.js",
].map((archivo) => archivo + "?v=" + VERSION);

const ARCHIVOS = [
  "./",
  "./index.html",
  "./manifest.json",
  ...CON_VERSION,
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
    Dos estrategias, según lo que se pida.

    1) La portada y la configuración se piden SIEMPRE a la red.
       Son los archivos que dicen a qué hoja de Google se
       conecta la aplicación y qué versión es: quedarse con una
       copia vieja de estos dos causa confusión de verdad.

    2) El resto (programas, estilos, íconos) se sirve al
       instante desde la copia local y se actualiza en segundo
       plano. Así la aplicación abre rápido y de todos modos
       queda al día para la próxima vez.
  */

  const esCritico =
    peticion.mode === "navigate" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith("index.html") ||
    url.pathname.endsWith("config.js");

  if (esCritico) {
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
          caches.match(peticion).then(
            (guardada) => guardada || caches.match("./index.html")
          )
        )
    );
    return;
  }

  evento.respondWith(
    caches.match(peticion).then((guardada) => {
      const desdeLaRed = fetch(peticion)
        .then((respuesta) => {
          if (respuesta && respuesta.status === 200) {
            const copia = respuesta.clone();
            caches.open(CACHE).then((cache) => cache.put(peticion, copia));
          }
          return respuesta;
        })
        .catch(() => guardada);

      /* Si hay copia se devuelve ya; la red actualiza detrás */
      return guardada || desdeLaRed;
    })
  );
});
