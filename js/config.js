/* =========================================================
   ANESTESIA SEGURA — CONFIGURACIÓN
   =========================================================

   ⚠️  ESTE ES EL ÚNICO ARCHIVO QUE USTED DEBE EDITAR.

   Siga la GUIA-INSTALACION.md y pegue aquí la dirección
   web que le entregue Google Apps Script.

   ========================================================= */

const CONFIG = {

  /* -------------------------------------------------------
     1) DIRECCIÓN DEL APPS SCRIPT
     -------------------------------------------------------

     Pegue entre las comillas la URL que termina en /exec
     que le dio Google al implementar el script.

     Ejemplo:
     "https://script.google.com/macros/s/AKfycbxxxxxxx/exec"

     Si la deja vacía, la aplicación funciona igual pero
     guarda todo únicamente en el teléfono (modo prueba).
     ------------------------------------------------------- */

  API_URL: "https://script.google.com/macros/s/AKfycbxa2Wf47nIZMMSa2DEcjKOnHA1wJg1DCfkpTmsyJP4FhtpbnKWKSuvcbN2CC1QSYRSy/exec",


  /* -------------------------------------------------------
     2) NOMBRE DEL SERVICIO
     -------------------------------------------------------
     Aparece en la pantalla de inicio.
     ------------------------------------------------------- */

  NOMBRE_SERVICIO: "Servicio de Anestesiología",


  /* -------------------------------------------------------
     3) ¿SUBIR FOTOGRAFÍAS A GOOGLE DRIVE?
     -------------------------------------------------------
     true  = las fotos se guardan en Drive
     false = el botón de fotografías queda oculto
     ------------------------------------------------------- */

  FOTOS_ACTIVAS: true,


  /* -------------------------------------------------------
     4) TAMAÑO MÁXIMO DE FOTOGRAFÍA
     -------------------------------------------------------
     Las fotos se reducen automáticamente antes de subirlas
     para no gastar datos móviles. 1600 px es suficiente
     para documentar un hallazgo.
     ------------------------------------------------------- */

  FOTO_MAX_PX: 1600,
  FOTO_CALIDAD: 0.72,


  /* -------------------------------------------------------
     5) MODO DE PRIVACIDAD
     -------------------------------------------------------
     "INVESTIGACION" muestra las advertencias de datos
     anonimizados y bloquea campos identificatorios.
     ------------------------------------------------------- */

  MODO: "INVESTIGACION",


  /* -------------------------------------------------------
     6) VERSIÓN
     -------------------------------------------------------
     Súbala cada vez que publique cambios para que los
     teléfonos descarguen la versión nueva.
     ------------------------------------------------------- */

  VERSION: "1.1.0",

};
