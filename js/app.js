/* =========================================================
   ANESTESIA SEGURA — ARRANQUE Y NAVEGACIÓN
   ========================================================= */

const Router = {

  actual: "ACCESO",
  historial: [],

  /* -------------------------------------------------------
     IR A UNA PANTALLA
     ------------------------------------------------------- */

  async ir(destino, opciones) {
    const pantalla = Pantallas[destino];

    if (!pantalla) {
      console.error("Pantalla desconocida:", destino);
      return;
    }

    /* Control de acceso */
    if (pantalla.soloGestion && !Estado.esGestion()) {
      await avisar(
        "Acceso restringido",
        "Esta sección está disponible únicamente para " +
          "Administrador, Jefatura clínica y Jefatura administrativa."
      );
      return;
    }

    /* Debe haber sesión para todo lo que no sea el acceso */
    if (destino !== "ACCESO" && !Estado.usuario) {
      this.ir("ACCESO");
      return;
    }

    /*
      Con una clave temporal sin cambiar no se puede usar nada:
      primero hay que definir una contraseña propia.
    */
    if (
      Estado.debeCambiarClave &&
      destino !== "CAMBIAR_CLAVE" &&
      destino !== "ACCESO"
    ) {
      this.ir("CAMBIAR_CLAVE");
      return;
    }

    /* Se avisa a la pantalla que se está dejando */
    const anterior = Pantallas[this.actual];
    if (anterior && anterior.alSalir) {
      anterior.alSalir();
    }

    const reemplazar = Boolean(opciones && opciones.reemplazar);

    if (
      !reemplazar &&
      !(opciones && opciones.sinHistorial) &&
      this.actual &&
      this.actual !== destino
    ) {
      this.historial.push(this.actual);
    }

    this.actual = destino;

    /*
      alEntrar prepara el estado y debe ser instantáneo.
      Nunca debe hablar con Google: para eso está alCargar.
    */
    if (pantalla.alEntrar) {
      pantalla.alEntrar();
    }

    this.redibujar();

    window.scrollTo({ top: 0 });

    /*
      alCargar trae datos de Google. Corre DESPUÉS de dibujar
      y sin esperarlo, para que la pantalla aparezca de
      inmediato aunque Google tarde dos o tres segundos.
    */
    if (pantalla.alCargar) {
      const enCurso = destino;

      Promise.resolve()
        .then(() => pantalla.alCargar())
        .then(() => {
          /* Si el usuario ya se fue a otra pantalla, no se toca */
          if (this.actual === enCurso) this.redibujar();
        })
        .catch((error) => {
          if (this.actual === enCurso) {
            aviso(explicarError(error), "error");
          }
        });
    }

    /*
      Permite usar el botón «atrás» del teléfono.

      Con «reemplazar» se pisa la entrada anterior en vez de
      agregar una nueva: así el botón atrás no puede devolver
      a un reporte que ya se envió.
    */
    try {
      const estado = { pantalla: destino };

      if (reemplazar) {
        history.replaceState(estado, "", "#" + destino);
      } else {
        history.pushState(estado, "", "#" + destino);
      }
    } catch (error) {
      void error;
    }
  },

  /* -------------------------------------------------------
     VOLVER
     ------------------------------------------------------- */

  volver() {
    const pantalla = Pantallas[this.actual];

    /*
      Hay pantallas de las que no se vuelve, como la
      confirmación de un reporte ya enviado.
    */
    if (pantalla && pantalla.bloqueaRetroceso) {
      this.historial = [];
      this.ir("INICIO", { reemplazar: true });
      return;
    }

    /* El formulario tiene su propia lógica de retroceso */
    if (this.actual === "EVENTO_NUEVO") {
      Pantallas.EVENTO_NUEVO.atras();
      return;
    }

    const anterior = this.historial.pop() || "INICIO";

    if (pantalla && pantalla.alSalir) pantalla.alSalir();

    this.actual = anterior;
    this.redibujar();
    window.scrollTo({ top: 0 });
  },

  /* -------------------------------------------------------
     DIBUJAR
     ------------------------------------------------------- */

  redibujar() {
    const pantalla = Pantallas[this.actual];
    if (!pantalla) return;

    const contenedor = $("#app");

    const barra = pantalla.sinBarra
      ? ""
      : `<header class="barra-superior">
           <button class="volver" data-accion="volver">‹ Volver</button>
           <span class="titulo-barra">${esc(pantalla.titulo || "")}</span>
         </header>`;

    contenedor.innerHTML = barra + pantalla.dibujar();

    const botonVolver = $("[data-accion='volver']");
    if (botonVolver) {
      botonVolver.addEventListener("click", () => this.volver());
    }

    /* Botones que solo navegan */
    $$("[data-ir]").forEach((boton) => {
      boton.addEventListener("click", () => this.ir(boton.dataset.ir));
    });

    if (pantalla.montar) {
      pantalla.montar();
    }

    actualizarIndicadorConexion();
  },
};

/* ---------------------------------------------------------
   BOTÓN «ATRÁS» DEL TELÉFONO
   --------------------------------------------------------- */

window.addEventListener("popstate", () => {
  if (Router.actual === "ACCESO" || Router.actual === "INICIO") return;

  /*
    En la confirmación de envío, el botón «atrás» del teléfono
    lleva al inicio, nunca de vuelta al reporte enviado.
  */
  const pantalla = Pantallas[Router.actual];

  if (pantalla && pantalla.bloqueaRetroceso) {
    Router.historial = [];
    Router.ir("INICIO", { reemplazar: true });
    return;
  }

  Router.volver();
});

/* ---------------------------------------------------------
   FORZAR ACTUALIZACIÓN
   -------------------------------------------------------
   Borra la copia guardada en el teléfono y vuelve a
   descargar la aplicación. Los reportes no se pierden:
   viven aparte de la copia de la aplicación.
   --------------------------------------------------------- */

async function forzarActualizacion() {
  if (Estado.pendientes.length > 0) {
    const seguir = await confirmar(
      "Hay registros sin enviar",
      "Tiene " + Estado.pendientes.length + " registro(s) que todavía " +
        "no llegaron a Google.\n\n" +
        "Se conservan al actualizar, pero conviene sincronizar " +
        "primero. ¿Desea continuar?",
      "Actualizar igual"
    );

    if (!seguir) return;
  }

  aviso("Descargando la versión más reciente…");

  try {
    if ("serviceWorker" in navigator) {
      const registros = await navigator.serviceWorker.getRegistrations();
      for (const registro of registros) {
        await registro.unregister();
      }
    }

    if (window.caches) {
      const nombres = await caches.keys();
      for (const nombre of nombres) {
        await caches.delete(nombre);
      }
    }
  } catch (error) {
    console.warn("No se pudo limpiar la copia local:", error);
  }

  /* El parámetro evita que el navegador reuse su propia copia */
  window.location.replace(
    window.location.pathname + "?actualizado=" + Date.now()
  );
}

/* ---------------------------------------------------------
   ARRANQUE
   --------------------------------------------------------- */

async function iniciar() {
  Estado.cargarLocal();

  /*
    Los reportes que esperan señal viven en la gaveta grande del
    navegador. Se traen antes de dibujar nada, y de paso se
    rescatan los que hubieran quedado en versiones anteriores.
  */
  try {
    const rescatados = await Estado.cargarPendientes();

    if (rescatados > 0) {
      setTimeout(() => {
        aviso(
          rescatados + " reporte(s) pendiente(s) puestos a salvo",
          "exito"
        );
      }, 1200);
    }
  } catch (error) {
    console.warn("No se pudo leer la cola de pendientes:", error);
  }

  if (Estado.usuario && Estado.token) {
    /*
      Si quedó a medias el cambio de clave temporal, se vuelve
      a pedir el acceso: la clave actual ya no está en memoria.
    */
    if (Estado.debeCambiarClave) {
      Estado.limpiar();
      Router.ir("ACCESO", { sinHistorial: true });
    } else {
      Router.ir("INICIO", { sinHistorial: true });

      /* Se sincroniza en segundo plano, sin molestar */
      Estado.sincronizar({ silencioso: true });
    }
  } else {
    Router.ir("ACCESO", { sinHistorial: true });
  }

  /* Registro del modo aplicación (funciona sin señal) */
  if ("serviceWorker" in navigator) {
    try {
      await navigator.serviceWorker.register("./sw.js");
    } catch (error) {
      console.warn("No se pudo activar el modo sin conexión:", error);
    }
  }
}

/* Evita cerrar la página con reportes sin enviar */
window.addEventListener("beforeunload", (evento) => {
  if (Estado.pendientes.length > 0) {
    evento.preventDefault();
    evento.returnValue = "";
  }
});

document.addEventListener("DOMContentLoaded", iniciar);
