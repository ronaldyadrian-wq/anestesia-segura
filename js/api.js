/* =========================================================
   ANESTESIA SEGURA — CONEXIÓN CON GOOGLE
   =========================================================

   Este archivo se comunica con el Apps Script que guarda
   todo en la hoja de cálculo y en Drive.

   Detalle técnico importante:
   se envía como "text/plain" a propósito. Es la única
   forma de que el navegador hable con Apps Script sin
   que Google bloquee la petición.
   ========================================================= */

const API = {

  /* ¿Hay una dirección configurada? */
  configurada() {
    return Boolean(CONFIG.API_URL && CONFIG.API_URL.trim());
  },

  /* -------------------------------------------------------
     LLAMADA GENÉRICA
     ------------------------------------------------------- */

  async llamar(accion, datos, opciones) {
    if (!this.configurada()) {
      throw new Error("SIN_CONFIGURAR");
    }

    const espera = (opciones && opciones.espera) || 25000;
    const cancelador = new AbortController();
    const reloj = setTimeout(() => cancelador.abort(), espera);

    /* La barra de arriba avisa que se está esperando a Google */
    mostrarTrabajando();

    try {
      const respuesta = await fetch(CONFIG.API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          accion,
          token: Estado.token || "",
          datos: datos || {},
        }),
        redirect: "follow",
        signal: cancelador.signal,
      });

      clearTimeout(reloj);

      if (!respuesta.ok) {
        throw new Error("HTTP_" + respuesta.status);
      }

      const texto = await respuesta.text();

      let resultado;
      try {
        resultado = JSON.parse(texto);
      } catch (error) {
        /*
          Si Google devuelve una página HTML en vez de datos,
          casi siempre es porque el script no está publicado
          para "cualquier persona".
        */
        throw new Error("RESPUESTA_INVALIDA");
      }

      if (!resultado.ok) {
        throw new Error(resultado.error || "ERROR_SERVIDOR");
      }

      return resultado.datos;

    } catch (error) {
      clearTimeout(reloj);

      if (error.name === "AbortError") {
        throw new Error("TIEMPO_AGOTADO");
      }

      throw error;

    } finally {
      ocultarTrabajando();
    }
  },

  /* -------------------------------------------------------
     ACCESO
     ------------------------------------------------------- */

  entrar(correo, clave) {
    return this.llamar("entrar", {
      correo: String(correo || "").trim().toLowerCase(),
      clave: String(clave || ""),
    });
  },

  cambiarClave(claveActual, claveNueva) {
    return this.llamar("cambiarClave", {
      claveActual: String(claveActual || ""),
      claveNueva: String(claveNueva || ""),
    });
  },

  /* -------------------------------------------------------
     DESCARGAR TODO
     ------------------------------------------------------- */

  sincronizar() {
    return this.llamar("sincronizar", {});
  },

  /* -------------------------------------------------------
     GUARDAR
     ------------------------------------------------------- */

  guardarEvento(evento) {
    return this.llamar("guardarEvento", { evento }, { espera: 60000 });
  },

  guardarActividad(actividad) {
    return this.llamar("guardarActividad", { actividad });
  },

  agregarAddendum(idEvento, texto) {
    return this.llamar("agregarAddendum", { idEvento, texto });
  },

  /* -------------------------------------------------------
     FOTOGRAFÍAS
     -------------------------------------------------------
     Google entrega la imagen solo si la sesión es válida y la
     persona puede ver ese reporte. Las fotos nunca se hacen
     públicas en Drive.
     ------------------------------------------------------- */

  verMiniaturas(idEvento) {
    return this.llamar("verMiniaturas", { idEvento }, { espera: 45000 });
  },

  verFoto(idEvento, idFoto) {
    return this.llamar("verFoto", { idEvento, idFoto }, { espera: 60000 });
  },

  /* -------------------------------------------------------
     USUARIOS
     ------------------------------------------------------- */

  listarUsuarios() {
    return this.llamar("listarUsuarios", {});
  },

  crearUsuario(usuario) {
    return this.llamar("crearUsuario", { usuario });
  },

  cambiarEstadoUsuario(id, activo) {
    return this.llamar("cambiarEstadoUsuario", { id, activo });
  },

  restablecerClave(id) {
    return this.llamar("restablecerClave", { id });
  },

  eliminarUsuario(id) {
    return this.llamar("eliminarUsuario", { id });
  },
};

/* ---------------------------------------------------------
   MENSAJES DE ERROR EN CASTELLANO CLARO
   --------------------------------------------------------- */

function explicarError(error) {
  const clave = String((error && error.message) || error || "");

  const mensajes = {
    SIN_CONFIGURAR:
      "La aplicación todavía no está conectada a Google. " +
      "Los datos se guardan solo en este teléfono.",

    TIEMPO_AGOTADO:
      "Google tardó demasiado en responder. " +
      "Revise su conexión e intente de nuevo.",

    RESPUESTA_INVALIDA:
      "Google respondió algo inesperado. Verifique que el script " +
      "esté publicado con acceso para «Cualquier persona».",

    CREDENCIALES_INVALIDAS:
      "El correo o la contraseña no son correctos.",

    TEMPORAL_VENCIDA:
      "Su clave temporal venció. Pida una nueva a la jefatura.",

    USUARIO_INACTIVO:
      "Su acceso fue desactivado. Comuníquese con la jefatura.",

    CLAVE_ACTUAL_INCORRECTA:
      "La contraseña actual no es correcta.",

    CLAVE_CORTA:
      "La contraseña nueva debe tener al menos 8 caracteres.",

    CLAVE_REPETIDA:
      "La contraseña nueva debe ser distinta de la anterior.",

    CORREO_EN_USO:
      "Ya existe un usuario con ese correo.",

    CORREO_INVALIDO:
      "Ese correo electrónico no es válido.",

    NO_PUEDE_DESACTIVARSE:
      "No puede desactivar su propio acceso.",

    NO_PUEDE_ELIMINARSE:
      "No puede eliminar su propio usuario.",

    SIN_PERMISO:
      "Su rol no tiene permiso para realizar esta acción.",

    EVENTO_NO_ENCONTRADO:
      "Ese reporte ya no está en la hoja de cálculo.",

    FOTO_NO_PERTENECE_AL_REPORTE:
      "Esa fotografía no corresponde a este reporte.",

    SESION_INVALIDA:
      "Su sesión expiró. Vuelva a ingresar con su correo y contraseña.",
  };

  if (mensajes[clave]) return mensajes[clave];

  /* Contraseña incorrecta: se avisa cuántos intentos quedan */
  if (clave.startsWith("CREDENCIALES_INVALIDAS_")) {
    const quedan = clave.replace("CREDENCIALES_INVALIDAS_", "");
    return (
      "El correo o la contraseña no son correctos. " +
      "Le quedan " + quedan + " intento(s) antes de que la cuenta " +
      "se bloquee temporalmente."
    );
  }

  /* Cuenta bloqueada por intentos fallidos */
  if (clave.startsWith("BLOQUEADO_")) {
    const minutos = clave.replace("BLOQUEADO_", "");
    return (
      "La cuenta quedó bloqueada por demasiados intentos fallidos. " +
      "Vuelva a intentar en " + minutos + " minuto(s), o pida a la " +
      "jefatura que le restablezca la contraseña."
    );
  }

  /* No se puede borrar a alguien que ya reportó */
  if (clave.startsWith("TIENE_REPORTES_")) {
    const cuantos = clave.replace("TIENE_REPORTES_", "");
    return (
      "No se puede eliminar: esta persona tiene " + cuantos +
      " reporte(s) registrado(s). Sus reportes quedarían sin " +
      "responsable identificable. Desactive el acceso en su lugar."
    );
  }

  if (clave.startsWith("HTTP_")) {
    return (
      "Google devolvió un error (" +
      clave.replace("HTTP_", "") +
      "). Revise que la dirección del script sea correcta."
    );
  }

  if (clave.includes("Failed to fetch") || clave.includes("NetworkError")) {
    return "Sin conexión a internet. Los datos quedaron guardados en el teléfono.";
  }

  return "Ocurrió un problema: " + clave;
}
