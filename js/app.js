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

    if (
      !(opciones && opciones.sinHistorial) &&
      this.actual &&
      this.actual !== destino
    ) {
      this.historial.push(this.actual);
    }

    this.actual = destino;

    if (pantalla.alEntrar) {
      await pantalla.alEntrar();
    }

    this.redibujar();

    window.scrollTo({ top: 0 });

    /* Permite usar el botón «atrás» del teléfono */
    try {
      history.pushState({ pantalla: destino }, "", "#" + destino);
    } catch (error) {
      void error;
    }
  },

  /* -------------------------------------------------------
     VOLVER
     ------------------------------------------------------- */

  volver() {
    /* El formulario tiene su propia lógica de retroceso */
    if (this.actual === "EVENTO_NUEVO") {
      Pantallas.EVENTO_NUEVO.atras();
      return;
    }

    const anterior = this.historial.pop() || "INICIO";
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
  Router.volver();
});

/* ---------------------------------------------------------
   ARRANQUE
   --------------------------------------------------------- */

async function iniciar() {
  Estado.cargarLocal();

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
