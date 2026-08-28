/* =========================================================
   ANESTESIA SEGURA — ESTADO Y MEMORIA
   =========================================================

   Guarda la información en el teléfono (para que no se
   pierda si se cae la señal) y la envía a Google cuando
   hay conexión.
   ========================================================= */

const LLAVE = "anestesia-segura-v1";

const Estado = {

  /* Sesión */
  token: "",
  usuario: null,          /* { nombre, correo, rol } */
  debeCambiarClave: false,

  /* Datos */
  eventos: [],
  actividad: [],
  usuarios: [],

  /* Cosas que faltan enviar a Google */
  pendientes: [],

  /* Situación de la conexión: "local" | "conectando" | "en-linea" | "sin-linea" */
  conexion: "local",

  /* -------------------------------------------------------
     ¿ES PERSONAL DE GESTIÓN?
     ------------------------------------------------------- */

  esGestion() {
    return Boolean(this.usuario) && isManagement(this.usuario.rol);
  },

  /* -------------------------------------------------------
     GUARDAR Y LEER DEL TELÉFONO
     ------------------------------------------------------- */

  /*
    Guarda en el teléfono y DEVUELVE si lo consiguió.

    El espacio del navegador es limitado (en iPhone unos 5 MB) y un
    reporte con seis fotografías ronda los 3,6 MB. Si no se cuidara,
    la aplicación diría «guardado, se enviará solo» y el reporte se
    habría perdido en silencio.

    Por eso, si no cabe todo, se va soltando lastre en este orden:
    primero los eventos que ya están en Google (se recuperan
    sincronizando), después la lista de usuarios. Lo que NUNCA se
    suelta es la cola de pendientes: es lo único que no está en
    ningún otro lado.
  */
  guardarLocal() {
    const intentos = [
      /* 1. Todo */
      () => ({
        token: this.token,
        usuario: this.usuario,
        debeCambiarClave: this.debeCambiarClave,
        eventos: this.eventos,
        actividad: this.actividad,
        usuarios: this.usuarios,
        pendientes: this.pendientes,
      }),

      /* 2. Sin los eventos que ya están en Google */
      () => ({
        token: this.token,
        usuario: this.usuario,
        debeCambiarClave: this.debeCambiarClave,
        eventos: this.eventos.filter((evento) => evento._pendiente),
        actividad: this.actividad.filter((item) => item._pendiente),
        usuarios: this.usuarios,
        pendientes: this.pendientes,
      }),

      /* 3. Solo la sesión y lo que falta enviar */
      () => ({
        token: this.token,
        usuario: this.usuario,
        debeCambiarClave: this.debeCambiarClave,
        eventos: [],
        actividad: [],
        usuarios: [],
        pendientes: this.pendientes,
      }),
    ];

    for (let i = 0; i < intentos.length; i++) {
      try {
        localStorage.setItem(LLAVE, JSON.stringify(intentos[i]()));

        this.espacioJusto = i > 0;
        return true;

      } catch (error) {
        /* Se prueba el siguiente intento, más liviano */
        if (i === intentos.length - 1) {
          console.warn("No se pudo guardar en el teléfono:", error);
          this.espacioJusto = true;
          return false;
        }
      }
    }

    return false;
  },

  /*
    ¿Cuánto ocupan los pendientes? Sirve para avisar antes de
    que el usuario se quede sin espacio.
  */
  pesoPendientesKB() {
    try {
      return Math.round(JSON.stringify(this.pendientes).length / 1024);
    } catch (error) {
      return 0;
    }
  },

  cargarLocal() {
    try {
      const crudo = localStorage.getItem(LLAVE);
      if (!crudo) return;

      const datos = JSON.parse(crudo);

      this.token = datos.token || "";
      this.usuario = datos.usuario || null;
      this.debeCambiarClave = datos.debeCambiarClave === true;
      this.eventos = datos.eventos || [];
      this.actividad = datos.actividad || [];
      this.usuarios = datos.usuarios || [];
      this.pendientes = datos.pendientes || [];

    } catch (error) {
      console.warn("No se pudo leer la memoria del teléfono:", error);
    }
  },

  limpiar() {
    this.token = "";
    this.usuario = null;
    this.debeCambiarClave = false;
    this.eventos = [];
    this.actividad = [];
    this.usuarios = [];
    this.pendientes = [];
    this.conexion = "local";

    try {
      localStorage.removeItem(LLAVE);
    } catch (error) {
      console.warn(error);
    }
  },

  /* -------------------------------------------------------
     AGREGAR REGISTROS
     ------------------------------------------------------- */

  agregarEvento(evento) {
    this.eventos.unshift(evento);
    this.guardarLocal();
  },

  agregarActividad(item) {
    this.actividad.unshift(item);
    this.guardarLocal();
  },

  /* -------------------------------------------------------
     COLA DE ENVÍO
     -------------------------------------------------------
     Si no hay internet al momento de guardar, el registro
     queda aquí y se envía solo cuando vuelve la señal.
     ------------------------------------------------------- */

  /*
    Devuelve true solo si el registro quedó realmente guardado en
    el teléfono. Quien llama DEBE mirar el resultado: si es false,
    el reporte solo existe en memoria y se pierde al cerrar.
  */
  encolar(accion, datos) {
    this.pendientes.push({
      accion,
      datos,
      intentos: 0,
      creado: new Date().toISOString(),
    });

    const guardado = this.guardarLocal();

    if (!guardado) {
      /* No cabe: se saca de la cola para no dar falsa seguridad */
      this.pendientes.pop();
      this.guardarLocal();
    }

    return guardado;
  },

  async enviarPendientes() {
    if (!API.configurada()) return { enviados: 0, fallidos: 0 };
    if (this.pendientes.length === 0) return { enviados: 0, fallidos: 0 };
    if (!navigator.onLine) return { enviados: 0, fallidos: this.pendientes.length };

    let enviados = 0;
    const quedan = [];

    for (const tarea of this.pendientes) {
      try {
        if (tarea.accion === "guardarEvento") {
          await API.guardarEvento(tarea.datos.evento);
        } else if (tarea.accion === "guardarActividad") {
          await API.guardarActividad(tarea.datos.actividad);
        } else if (tarea.accion === "agregarAddendum") {
          await API.agregarAddendum(
            tarea.datos.idEvento,
            tarea.datos.texto
          );
        }
        enviados++;

      } catch (error) {
        tarea.intentos++;
        tarea.ultimoError = String(error.message || error);

        /*
          Un registro que falla NUNCA se descarta: se reintenta en
          cada sincronización hasta que entre. El bucle sigue con
          los demás, así que uno atascado no bloquea a los otros.

          Se cuentan los intentos para poder avisar al usuario
          cuando un registro lleva demasiados fallos y conviene
          que alguien lo mire.
        */
        quedan.push(tarea);
      }
    }

    this.pendientes = quedan;
    this.guardarLocal();

    return { enviados, fallidos: quedan.length };
  },

  /* -------------------------------------------------------
     SINCRONIZAR CON GOOGLE
     ------------------------------------------------------- */

  async sincronizar({ silencioso } = {}) {
    if (!API.configurada()) {
      this.conexion = "local";
      return false;
    }

    if (!navigator.onLine) {
      this.conexion = "sin-linea";
      return false;
    }

    this.conexion = "conectando";
    actualizarIndicadorConexion();

    try {
      /* Primero se envía lo que quedó pendiente */
      const resultado = await this.enviarPendientes();

      if (resultado.enviados > 0 && !silencioso) {
        aviso(
          resultado.enviados +
            " registro(s) pendiente(s) enviado(s) a Google",
          "exito"
        );
      }

      /* Luego se descarga lo que hay en la hoja */
      const datos = await API.sincronizar();

      this.eventos = datos.eventos || [];
      this.actividad = datos.actividad || [];
      this.usuarios = datos.usuarios || this.usuarios;

      /*
        Los registros que aún no llegaron a Google se muestran
        igual en la lista, marcados como pendientes.
      */
      this.pendientes
        .filter((tarea) => tarea.accion === "guardarEvento")
        .forEach((tarea) => {
          const yaEsta = this.eventos.some(
            (evento) => evento.id === tarea.datos.evento.id
          );
          if (!yaEsta) {
            this.eventos.unshift({
              ...tarea.datos.evento,
              _pendiente: true,
            });
          }
        });

      this.pendientes
        .filter((tarea) => tarea.accion === "guardarActividad")
        .forEach((tarea) => {
          const yaEsta = this.actividad.some(
            (item) => item.id === tarea.datos.actividad.id
          );
          if (!yaEsta) {
            this.actividad.unshift({
              ...tarea.datos.actividad,
              _pendiente: true,
            });
          }
        });

      this.conexion = "en-linea";
      this.guardarLocal();
      actualizarIndicadorConexion();

      return true;

    } catch (error) {
      this.conexion = "sin-linea";
      actualizarIndicadorConexion();

      if (!silencioso) {
        aviso(explicarError(error), "error");
      }

      if (String(error.message) === "SESION_INVALIDA") {
        this.token = "";
        this.usuario = null;
        this.guardarLocal();
        Router.ir("ACCESO");
      }

      return false;
    }
  },
};

/* ---------------------------------------------------------
   INDICADOR DE CONEXIÓN
   --------------------------------------------------------- */

function actualizarIndicadorConexion() {
  $$("[data-indicador-conexion]").forEach((elemento) => {
    elemento.innerHTML = textoConexion();
  });
}

function textoConexion() {
  if (!API.configurada()) {
    return `<span class="punto ambar"></span>
            <span>Modo local — sin conexión a Google</span>`;
  }

  const pendientes = Estado.pendientes.length;

  if (Estado.conexion === "conectando") {
    return `<span class="punto ambar"></span><span>Sincronizando…</span>`;
  }

  if (Estado.conexion === "en-linea") {
    return `<span class="punto verde"></span>
            <span>Conectado a Google${
              pendientes ? " — " + pendientes + " por enviar" : ""
            }</span>`;
  }

  return `<span class="punto rojo"></span>
          <span>Sin conexión${
            pendientes ? " — " + pendientes + " registro(s) guardado(s) aquí" : ""
          }</span>`;
}

/* Cuando vuelve la señal, se envía lo pendiente automáticamente */
window.addEventListener("online", () => {
  if (Estado.token && Estado.pendientes.length > 0) {
    Estado.sincronizar({ silencioso: false });
  }
});

window.addEventListener("offline", () => {
  Estado.conexion = "sin-linea";
  actualizarIndicadorConexion();
});
