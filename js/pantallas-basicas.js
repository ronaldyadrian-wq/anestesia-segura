/* =========================================================
   ANESTESIA SEGURA — PANTALLAS BÁSICAS
   Acceso, inicio, cuenta e información del sistema.
   ========================================================= */

const Pantallas = {};

/* =========================================================
   PANTALLA DE ACCESO
   ========================================================= */

Pantallas.ACCESO = {

  sinBarra: true,

  dibujar() {
    const sinConexion = !API.configurada();

    return `
      <div class="pantalla-acceso">

        <div class="acceso-marca">
          <div class="acceso-escudo">🩺</div>
          <p class="logo">ANESTESIA SEGURA</p>
          <h1 class="titulo">Registro de eventos</h1>
          <p class="subtitulo">${esc(CONFIG.NOMBRE_SERVICIO)}</p>
        </div>

        ${
          sinConexion
            ? `<div class="aviso-privacidad">
                 <strong>⚙️ MODO DE PRUEBA</strong>
                 La aplicación todavía no está conectada a Google.
                 Puede usarla normalmente, pero los datos se guardan
                 únicamente en este teléfono.
                 <br><br>
                 <span class="negrita">¿Debería estar conectada?</span>
                 Es posible que este teléfono tenga guardada una versión
                 anterior.
               </div>

               <button class="boton secundario"
                       data-accion="actualizar-desde-acceso">
                 ⟳ Buscar la versión más reciente
               </button>`
            : ""
        }

        <div class="tarjeta">

          <label class="etiqueta" style="margin-top:0" for="campo-correo">
            Correo electrónico
          </label>

          <input id="campo-correo"
                 class="campo"
                 type="email"
                 inputmode="email"
                 autocomplete="username"
                 autocapitalize="none"
                 spellcheck="false"
                 placeholder="${
                   sinConexion
                     ? "prueba@demo.com"
                     : "su.correo@ejemplo.com"
                 }"
                 value="${esc(
                   Estado.usuario ? Estado.usuario.correo || "" : ""
                 )}" />

          <label class="etiqueta" for="campo-clave">
            Contraseña
          </label>

          <input id="campo-clave"
                 class="campo"
                 type="password"
                 autocomplete="current-password"
                 placeholder="••••••••" />

          <button class="boton mt-15" data-accion="entrar">
            Ingresar
          </button>

          <p class="ayuda">
            ${
              sinConexion
                ? "En modo de prueba, escriba cualquier correo y use como " +
                  "contraseña el rol que quiera probar."
                : "Si es su primera vez, use la clave temporal que le " +
                  "entregó la jefatura. La aplicación le pedirá cambiarla."
            }
          </p>

        </div>

        ${
          sinConexion
            ? `<div class="caja-bloqueo">
                 <span class="negrita">Contraseñas de prueba</span><br>
                 ADMIN · JEFE · ADMINISTRA · ANESTESIA ·
                 RESIDENTE · RECUPERA
               </div>`
            : `<div class="caja-bloqueo">
                 <span class="negrita">¿Olvidó su contraseña?</span><br>
                 No se puede recuperar: el sistema guarda una huella
                 cifrada, no la contraseña. Pida a la jefatura que le
                 genere una clave temporal nueva.
               </div>`
        }

        <div class="aviso-privacidad">
          <strong>🔒 PROTECCIÓN DE DATOS</strong>
          Registro de investigación con datos anonimizados.
          No introduzca nombres completos, número de expediente,
          cédula ni ningún otro identificador directo del paciente.
        </div>

        <p class="ayuda centrado">
          Versión ${esc(CONFIG.VERSION)}
        </p>

      </div>`;
  },

  montar() {
    const campoCorreo = $("#campo-correo");
    const campoClave = $("#campo-clave");

    const actualizar = $("[data-accion='actualizar-desde-acceso']");
    if (actualizar) {
      actualizar.addEventListener("click", () => forzarActualizacion());
    }

    const intentar = () => this.entrar();

    campoCorreo.addEventListener("keydown", (evento) => {
      if (evento.key === "Enter") campoClave.focus();
    });

    campoClave.addEventListener("keydown", (evento) => {
      if (evento.key === "Enter") intentar();
    });

    $("[data-accion='entrar']").addEventListener("click", intentar);
  },

  async entrar() {
    const correo = $("#campo-correo").value.trim().toLowerCase();
    const clave = $("#campo-clave").value;

    if (!correo) {
      await avisar("Dato requerido", "Escriba su correo electrónico.");
      return;
    }

    if (!clave) {
      await avisar("Dato requerido", "Escriba su contraseña.");
      return;
    }

    const boton = $("[data-accion='entrar']");
    boton.disabled = true;
    boton.textContent = "Verificando…";

    const restaurar = () => {
      boton.disabled = false;
      boton.textContent = "Ingresar";
    };

    /* -----------------------------------------------------
       MODO SIN CONEXIÓN A GOOGLE
       ----------------------------------------------------- */

    if (!API.configurada()) {
      const rolesDemo = {
        ADMIN: ROLES.ADMIN,
        JEFE: ROLES.JEFATURA_CLINICA,
        ADMINISTRA: ROLES.JEFATURA_ADMINISTRATIVA,
        ANESTESIA: ROLES.ANESTESIOLOGO,
        RESIDENTE: ROLES.RESIDENTE,
        RECUPERA: ROLES.RECUPERACION,
      };

      const rol = rolesDemo[clave.trim().toUpperCase()];

      if (!rol) {
        restaurar();

        await avisar(
          "Contraseña de prueba",
          "En modo de prueba, la contraseña indica el rol:\n\n" +
            "ADMIN — Administrador\n" +
            "JEFE — Jefatura clínica\n" +
            "ADMINISTRA — Jefatura administrativa\n" +
            "ANESTESIA — Anestesiólogo\n" +
            "RESIDENTE — Residente\n" +
            "RECUPERA — Médico de recuperación"
        );
        return;
      }

      Estado.usuario = {
        nombre: correo.split("@")[0],
        correo,
        rol,
      };
      Estado.token = "LOCAL";
      Estado.debeCambiarClave = false;
      Estado.conexion = "local";
      Estado.guardarLocal();

      Router.ir("INICIO");
      return;
    }

    /* -----------------------------------------------------
       MODO CONECTADO
       ----------------------------------------------------- */

    try {
      const datos = await API.entrar(correo, clave);

      Estado.token = datos.token;
      Estado.usuario = {
        nombre: datos.nombre,
        correo: datos.correo,
        rol: datos.rol,
      };
      Estado.debeCambiarClave = datos.debeCambiar === true;
      Estado.guardarLocal();

      /* Con clave temporal hay que cambiarla antes de seguir */
      if (Estado.debeCambiarClave) {
        CambioClave.claveActual = clave;
        Router.ir("CAMBIAR_CLAVE");
        return;
      }

      Router.ir("INICIO");
      Estado.sincronizar({ silencioso: true });

    } catch (error) {
      restaurar();
      await avisar("No se pudo ingresar", explicarError(error));
    }
  },
};

/* =========================================================
   CAMBIO DE CONTRASEÑA
   ========================================================= */

const CambioClave = {
  claveActual: "",
};

Pantallas.CAMBIAR_CLAVE = {

  titulo: "Cambiar contraseña",

  /* Sin barra cuando es obligatorio: no hay a dónde volver */
  get sinBarra() {
    return Estado.debeCambiarClave;
  },

  dibujar() {
    const obligatorio = Estado.debeCambiarClave;

    return `
      <div class="contenido">

        <div class="encabezado">
          <p class="logo">SEGURIDAD</p>
          <h1 class="titulo">
            ${obligatorio ? "Cree su contraseña" : "Cambiar contraseña"}
          </h1>
          <p class="subtitulo">
            ${
              obligatorio
                ? "Está usando una clave temporal. Antes de continuar, " +
                  "defina una contraseña propia que solo usted conozca."
                : "Defina una contraseña nueva."
            }
          </p>
        </div>

        <div class="tarjeta">

          ${
            obligatorio
              ? ""
              : `<label class="etiqueta" style="margin-top:0"
                        for="clave-actual">
                   Contraseña actual
                 </label>
                 <input id="clave-actual" class="campo" type="password"
                        autocomplete="current-password"
                        placeholder="••••••••" />`
          }

          <label class="etiqueta" for="clave-nueva">
            Contraseña nueva
          </label>
          <input id="clave-nueva" class="campo" type="password"
                 autocomplete="new-password"
                 placeholder="Mínimo 8 caracteres" />

          <label class="etiqueta" for="clave-repetir">
            Repita la contraseña nueva
          </label>
          <input id="clave-repetir" class="campo" type="password"
                 autocomplete="new-password"
                 placeholder="••••••••" />

          <div id="fuerza-clave" class="ayuda"></div>

          <button class="boton mt-15" data-accion="guardar-clave">
            Guardar contraseña
          </button>

        </div>

        <div class="caja-bloqueo">
          <span class="negrita">Cómo se guarda</span><br>
          El sistema no almacena su contraseña, sino una huella
          cifrada de ella. Nadie —tampoco la jefatura ni quien
          administre la hoja— puede leerla.
          <br><br>
          Por eso, si la olvida, no se puede recuperar: hay que
          generar una clave temporal nueva.
        </div>

        ${
          obligatorio
            ? `<button class="boton secundario" data-accion="salir-clave">
                 Cerrar sesión
               </button>`
            : ""
        }

      </div>`;
  },

  montar() {
    const nueva = $("#clave-nueva");
    const repetir = $("#clave-repetir");

    const evaluar = () => {
      $("#fuerza-clave").innerHTML = this.evaluarClave(nueva.value);
    };

    nueva.addEventListener("input", evaluar);
    evaluar();

    repetir.addEventListener("keydown", (evento) => {
      if (evento.key === "Enter") this.guardar();
    });

    $("[data-accion='guardar-clave']").addEventListener("click", () =>
      this.guardar()
    );

    const salir = $("[data-accion='salir-clave']");
    if (salir) {
      salir.addEventListener("click", () => {
        Estado.limpiar();
        Router.ir("ACCESO");
      });
    }
  },

  /* Orientación sencilla, no una regla que bloquee */
  evaluarClave(clave) {
    if (!clave) return "";

    if (clave.length < 8) {
      return `<span class="texto-peligro">
                Muy corta: faltan ${8 - clave.length} caracteres.
              </span>`;
    }

    const variedad =
      (/[a-z]/.test(clave) ? 1 : 0) +
      (/[A-Z]/.test(clave) ? 1 : 0) +
      (/[0-9]/.test(clave) ? 1 : 0) +
      (/[^a-zA-Z0-9]/.test(clave) ? 1 : 0);

    if (clave.length >= 12 && variedad >= 3) {
      return `<span class="texto-exito">Contraseña fuerte.</span>`;
    }

    if (variedad >= 2) {
      return `<span class="texto-exito">Aceptable.</span>
              Para hacerla más fuerte, alárguela o combine
              mayúsculas, números y símbolos.`;
    }

    return `Aceptable, pero débil. Combine mayúsculas,
            números o símbolos.`;
  },

  async guardar() {
    const obligatorio = Estado.debeCambiarClave;

    const actual = obligatorio
      ? CambioClave.claveActual
      : $("#clave-actual").value;

    const nueva = $("#clave-nueva").value;
    const repetida = $("#clave-repetir").value;

    if (!obligatorio && !actual) {
      await avisar("Dato requerido", "Escriba su contraseña actual.");
      return;
    }

    if (nueva.length < 8) {
      await avisar(
        "Contraseña muy corta",
        "Debe tener al menos 8 caracteres."
      );
      return;
    }

    if (nueva !== repetida) {
      await avisar(
        "No coinciden",
        "La contraseña nueva y su repetición no son iguales."
      );
      return;
    }

    if (nueva === actual) {
      await avisar(
        "Contraseña repetida",
        "La contraseña nueva debe ser distinta de la anterior."
      );
      return;
    }

    const boton = $("[data-accion='guardar-clave']");
    boton.disabled = true;
    boton.textContent = "Guardando…";

    if (!API.configurada()) {
      boton.disabled = false;
      boton.textContent = "Guardar contraseña";

      await avisar(
        "Modo de prueba",
        "Sin conexión a Google no hay contraseñas reales que cambiar."
      );
      return;
    }

    try {
      await API.cambiarClave(actual, nueva);

      Estado.debeCambiarClave = false;
      CambioClave.claveActual = "";
      Estado.guardarLocal();

      await avisar(
        "✓ Contraseña actualizada",
        "Use esta contraseña la próxima vez que ingrese."
      );

      Router.ir("INICIO");
      Estado.sincronizar({ silencioso: true });

    } catch (error) {
      boton.disabled = false;
      boton.textContent = "Guardar contraseña";

      await avisar("No se pudo cambiar", explicarError(error));
    }
  },
};

/* =========================================================
   PANTALLA PRINCIPAL
   ========================================================= */

Pantallas.INICIO = {

  sinBarra: true,

  dibujar() {
    const usuario = Estado.usuario;
    const gestion = Estado.esGestion();

    const mios = Estado.eventos.filter(
      (evento) => evento.createdBy === usuario.nombre
    );

    return `
      <div class="contenido">

        <div class="encabezado">
          <p class="logo">ANESTESIA SEGURA</p>
          <h1 class="titulo">Hola, ${esc(
            nombreDeSaludo(usuario.nombre)
          )}</h1>
          <p class="subtitulo">${esc(ROLE_NAMES[usuario.rol])}</p>
        </div>

        <div class="aviso-privacidad">
          <strong>🔒 PROTECCIÓN DE DATOS</strong>
          Registro de investigación. No introduzca nombres,
          números de expediente ni otros identificadores
          directos del paciente.
        </div>

        <button class="hero" data-ir="EVENTO_NUEVO">
          <span class="hero-icono">＋</span>
          <span>
            <span class="hero-titulo">Reportar evento</span>
            <span class="hero-subtitulo">
              Complicación, evento adverso, incidente o near miss
            </span>
          </span>
        </button>

        <div class="fila-metricas">
          <div class="metrica">
            <div class="metrica-numero">${mios.length}</div>
            <div class="metrica-etiqueta">Mis reportes</div>
          </div>

          ${
            gestion
              ? `<div class="metrica">
                   <div class="metrica-numero">${Estado.eventos.length}</div>
                   <div class="metrica-etiqueta">Eventos del servicio</div>
                 </div>`
              : ""
          }
        </div>

        <button class="boton secundario" data-ir="EVENTOS">
          📋 Ver mis reportes
        </button>

        ${
          gestion
            ? `
          <div class="mt-15">
            <h2 class="titulo-seccion">Gestión del servicio</h2>

            <button class="boton" data-ir="ACTIVIDAD">
              🏥 Registrar actividad quirúrgica
            </button>

            <button class="boton" data-ir="INCIDENCIAS">
              🔍 Incidencias del periodo
            </button>

            <button class="boton" data-ir="INFORME">
              📄 Generar informe en PDF
            </button>

            <button class="boton secundario" data-ir="DASHBOARD">
              📊 Dashboard
            </button>

            <button class="boton secundario" data-ir="ANALISIS">
              📈 Análisis de datos
            </button>

            <button class="boton secundario" data-ir="EXPORTAR">
              📤 Exportar datos
            </button>

            <button class="boton secundario" data-ir="USUARIOS">
              👥 Usuarios y permisos
            </button>

            <p class="ayuda">
              Administrador, Jefatura clínica y Jefatura administrativa
              poseen exactamente el mismo nivel de acceso.
            </p>
          </div>`
            : ""
        }

        <div class="mt-15">
          <button class="boton secundario" data-ir="CUENTA">
            👤 Mi cuenta
          </button>

          <button class="boton secundario" data-ir="ACERCA">
            ℹ️ Acerca del sistema
          </button>
        </div>

        <div class="tarjeta mt-15">
          <h2 class="titulo-seccion">Estado del sistema</h2>

          <div class="estado-conexion" data-indicador-conexion>
            ${textoConexion()}
          </div>

          <p class="ayuda">
            Los reportes se guardan primero en este teléfono
            y se envían a Google en cuanto hay señal.
          </p>

          ${
            API.configurada()
              ? `<button class="boton secundario mt-15"
                         data-accion="sincronizar">
                   🔄 Sincronizar ahora
                 </button>`
              : ""
          }
        </div>

      </div>`;
  },

  montar() {
    const botonSincronizar = $("[data-accion='sincronizar']");

    if (botonSincronizar) {
      botonSincronizar.addEventListener("click", async () => {
        botonSincronizar.disabled = true;
        botonSincronizar.textContent = "Sincronizando…";

        const listo = await Estado.sincronizar({});

        if (listo) aviso("Datos actualizados", "exito");

        Router.redibujar();
      });
    }
  },
};

/* =========================================================
   PANTALLA DE CUENTA
   ========================================================= */

Pantallas.CUENTA = {

  titulo: "Mi cuenta",

  dibujar() {
    const usuario = Estado.usuario;
    const gestion = Estado.esGestion();

    const mios = Estado.eventos.filter(
      (evento) => evento.createdBy === usuario.nombre
    );

    return `
      <div class="contenido">

        <div class="encabezado">
          <p class="logo">CUENTA</p>
          <h1 class="titulo">${esc(usuario.nombre)}</h1>
          <p class="subtitulo">
            ${esc(ROLE_NAMES[usuario.rol])}
            ${usuario.correo ? " · " + esc(usuario.correo) : ""}
          </p>
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Su acceso</h2>

          <div class="estado-conexion" data-indicador-conexion>
            ${textoConexion()}
          </div>

          <div class="separador"></div>

          <p class="mb-0">
            <span class="negrita">Reportes enviados:</span>
            ${mios.length}
          </p>

          ${
            Estado.pendientes.length > 0
              ? `<p class="ayuda texto-peligro">
                   ${Estado.pendientes.length} registro(s) esperando
                   conexión para enviarse a Google.
                 </p>`
              : ""
          }
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Permisos de su rol</h2>
          <p class="mb-0" style="line-height:1.7">
            ${descripcionPermisos(usuario.rol)}
          </p>
        </div>

        ${
          gestion
            ? `<div class="caja-bloqueo">
                 Los tres roles de jefatura (Administrador, Jefatura
                 clínica y Jefatura administrativa) tienen exactamente
                 el mismo nivel de acceso en esta aplicación.
               </div>`
            : ""
        }

        ${
          API.configurada()
            ? `<button class="boton secundario" data-ir="CAMBIAR_CLAVE">
                 🔑 Cambiar mi contraseña
               </button>`
            : ""
        }

        <div class="tarjeta">
          <h2 class="titulo-seccion">Espacio en este teléfono</h2>

          <div data-espacio>
            <p class="ayuda" style="margin-top:0">Consultando…</p>
          </div>

          <p class="ayuda">
            Aquí esperan los reportes cuando no hay señal. Se borran
            en cuanto llegan a Google.
          </p>
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Versión instalada</h2>

          <p class="mb-0">
            <span class="negrita">Versión ${esc(CONFIG.VERSION)}</span>
          </p>

          <p class="ayuda">
            Si algo no se comporta como se le explicó, puede que el
            teléfono tenga guardada una versión anterior.
            Este botón descarga la más reciente.
          </p>

          <button class="boton secundario"
                  data-accion="forzar-actualizacion">
            ⟳ Buscar actualizaciones
          </button>
        </div>

        <button class="boton peligro" data-accion="salir">
          Cerrar sesión
        </button>

        <p class="ayuda centrado">
          Al cerrar sesión se borran los datos guardados en este
          teléfono. Los registros ya enviados a Google se conservan.
        </p>

      </div>`;
  },

  montar() {
    $("[data-accion='forzar-actualizacion']").addEventListener(
      "click",
      () => forzarActualizacion()
    );

    this.mostrarEspacio();

    $("[data-accion='salir']").addEventListener("click", async () => {
      if (Estado.pendientes.length > 0) {
        const seguir = await confirmar(
          "Hay registros sin enviar",
          "Tiene " +
            Estado.pendientes.length +
            " registro(s) que todavía no llegaron a Google. " +
            "Si cierra sesión ahora, se perderán.\n\n" +
            "¿Desea cerrar sesión de todos modos?",
          "Cerrar sesión",
          true
        );

        if (!seguir) return;
      }

      Estado.limpiar();
      Router.ir("ACCESO");
    });
  },
};

/*
  Muestra cuánto espacio hay para los reportes que esperan señal.
  Se consulta después de dibujar porque el navegador tarda un poco
  en contestar.
*/
Pantallas.CUENTA.mostrarEspacio = async function () {
  const caja = $("[data-espacio]");
  if (!caja) return;

  const espacio = await Almacen.espacio();
  const pendientes = Estado.pendientes.length;
  const pesoKB = Estado.pesoPendientesKB();

  /* Cuántas fotos más caben, a 600 KB cada una */
  const fotosQueCaben = espacio
    ? Math.floor((espacio.libreMB * 1024) / 600)
    : null;

  caja.innerHTML = `
    ${
      espacio
        ? `<div class="barra-encabezado" style="margin-bottom:8px">
             <span class="texto-apagado">Espacio disponible</span>
             <span class="negrita">
               ${milesLegible(espacio.libreMB)} MB
             </span>
           </div>

           <div class="barra-encabezado" style="margin-bottom:8px">
             <span class="texto-apagado">Alcanza para</span>
             <span class="negrita">
               ~${milesLegible(fotosQueCaben)} fotografías
             </span>
           </div>`
        : `<p class="ayuda" style="margin-top:0">
             Este navegador no informa cuánto espacio queda.
           </p>`
    }

    <div class="barra-encabezado">
      <span class="texto-apagado">Reportes esperando señal</span>
      <span class="negrita">
        ${pendientes}${pendientes ? " · " + milesLegible(pesoKB) + " KB" : ""}
      </span>
    </div>

    ${
      Almacen.persistente
        ? `<p class="ayuda texto-exito">
             ✓ El navegador se compromete a no borrarlos.
           </p>`
        : `<p class="ayuda">
             Para que el navegador nunca los borre, instale la
             aplicación en la pantalla de inicio.
           </p>`
    }

    ${
      Estado.espacioJusto
        ? `<p class="ayuda texto-peligro">
             ⚠️ El espacio va justo. Sincronice para liberar.
           </p>`
        : ""
    }`;
};

/* Texto que explica qué puede hacer cada rol */
function descripcionPermisos(rol) {
  if (isManagement(rol)) {
    return `
      • Registrar eventos y complicaciones.<br>
      • Ver todos los eventos del servicio.<br>
      • Registrar la actividad quirúrgica.<br>
      • Consultar el dashboard y el análisis.<br>
      • Exportar la información.<br>
      • Administrar usuarios y permisos.`;
  }

  if (rol === ROLES.RECUPERACION) {
    return `
      • Registrar eventos de recuperación posanestésica.<br>
      • Ver únicamente sus propios reportes.<br>
      • No tiene acceso al dashboard ni al análisis.`;
  }

  return `
    • Registrar complicaciones y eventos adversos.<br>
    • Ver únicamente sus propios reportes.<br>
    • No tiene acceso al dashboard, al análisis ni a la
      administración de usuarios.`;
}

/* =========================================================
   PANTALLA DE INFORMACIÓN
   ========================================================= */

Pantallas.ACERCA = {

  titulo: "Acerca del sistema",

  dibujar() {
    return `
      <div class="contenido">

        <div class="encabezado">
          <p class="logo">INFORMACIÓN</p>
          <h1 class="titulo">Anestesia Segura</h1>
          <p class="subtitulo">
            Sistema de registro y análisis de eventos
            en anestesiología · Versión ${esc(CONFIG.VERSION)}
          </p>
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Propósito</h2>
          <p class="mb-0" style="line-height:1.7">
            Registrar de forma estructurada las complicaciones,
            eventos adversos, incidentes de seguridad y near miss
            del servicio, con el fin de calcular tasas reales y
            orientar mejoras concretas.
          </p>
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Principios</h2>
          <p class="mb-0" style="line-height:1.9">
            ✓ Confidencialidad<br>
            ✓ Trazabilidad<br>
            ✓ Análisis basado en denominadores<br>
            ✓ Cultura de seguridad<br>
            ✓ No punitivo
          </p>
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Registros inmutables</h2>
          <p class="mb-0" style="line-height:1.7">
            Una vez enviado, un reporte no puede editarse ni
            eliminarse. Cualquier aclaración posterior se agrega
            como <span class="negrita">addendum</span>, quedando
            registrado quién lo escribió y cuándo.
            <br><br>
            Esto protege tanto la calidad del dato como a la
            persona que reporta.
          </p>
        </div>

        <div class="aviso-privacidad">
          <strong>⚠️ USO DE INVESTIGACIÓN</strong>
          Este registro está configurado para datos anonimizados.
          Antes de utilizar información clínica identificable
          deben implementarse mecanismos de autenticación
          institucional, almacenamiento cifrado, control de
          acceso, auditoría y respaldo, conforme a la normativa
          de protección de datos aplicable.
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Dónde se guardan los datos</h2>
          <div class="estado-conexion" data-indicador-conexion>
            ${textoConexion()}
          </div>
          <p class="ayuda">
            ${
              API.configurada()
                ? "Los registros se almacenan en la hoja de cálculo de Google del responsable del estudio."
                : "La aplicación no está conectada. Todo se guarda solo en este teléfono."
            }
          </p>
        </div>

      </div>`;
  },
};
