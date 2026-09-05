/* =========================================================
   ANESTESIA SEGURA — LISTA Y DETALLE DE EVENTOS
   ========================================================= */

const ListaEventos = {
  filtroGravedad: "TODAS",
  eventoAbierto: null,
};

/*
  Las fotografías ya traídas de Google se recuerdan mientras dure
  la pantalla, para no volver a pedirlas y esperar de nuevo.
*/
const FotosAbiertas = {
  miniaturas: [],
  completas: {},

  limpiar() {
    this.miniaturas = [];
    this.completas = {};
  },
};

/* =========================================================
   LISTA DE EVENTOS
   ========================================================= */

Pantallas.EVENTOS = {

  titulo: "Reportes",

  dibujar() {
    const gestion = Estado.esGestion();

    const visibles = gestion
      ? Estado.eventos
      : Estado.eventos.filter(
          (evento) => evento.createdBy === Estado.usuario.nombre
        );

    const filtrados =
      ListaEventos.filtroGravedad === "TODAS"
        ? visibles
        : visibles.filter(
            (evento) =>
              String(evento.severity) === ListaEventos.filtroGravedad
          );

    return `
      <div class="contenido">

        <div class="encabezado">
          <p class="logo">REGISTROS</p>
          <h1 class="titulo">
            ${gestion ? "Todos los eventos" : "Mis reportes"}
          </h1>
          <p class="subtitulo">
            ${
              gestion
                ? "Como jefatura, usted visualiza todos los eventos del servicio."
                : "Usted visualiza únicamente los reportes que ha creado."
            }
          </p>
        </div>

        <div class="tarjeta">
          <label class="etiqueta" style="margin-top:0">
            Filtrar por gravedad
          </label>
          ${dibujarChips(
            ["TODAS", "0", "1", "2", "3", "4", "5"],
            ListaEventos.filtroGravedad,
            "filtro-gravedad"
          )}
          <p class="ayuda">
            0 = near miss · 5 = muerte
          </p>
        </div>

        <div class="fila-metricas">
          <div class="metrica">
            <div class="metrica-numero">${filtrados.length}</div>
            <div class="metrica-etiqueta">
              ${
                ListaEventos.filtroGravedad === "TODAS"
                  ? "Reportes"
                  : "Reportes con esa gravedad"
              }
            </div>
          </div>
        </div>

        ${
          filtrados.length === 0
            ? `<div class="tarjeta">
                 <p class="vacio">
                   ${
                     visibles.length === 0
                       ? "Todavía no hay reportes registrados."
                       : "Ningún reporte coincide con ese filtro."
                   }
                 </p>
               </div>`
            : filtrados.map((evento) => this.dibujarFila(evento)).join("")
        }

      </div>`;
  },

  dibujarFila(evento) {
    return `
      <button class="fila-lista" data-abrir="${esc(evento.id)}">
        <div style="flex:1;min-width:0">
          <div class="lista-nombre">
            ${esc(evento.primaryComplication || "Sin complicación")}
          </div>
          <div class="lista-detalle">
            ${esc(evento.id)} ·
            ${esc(fechaLegible(evento.eventDate))} ·
            ${esc(evento.specialty)}
          </div>
          <div class="lista-detalle">
            ${esc(evento.age)} ${esc(
              String(evento.ageUnit || "").toLowerCase()
            )} ·
            ${esc(SEX_LABELS[evento.sex] || evento.sex || "")} ·
            ASA ${esc(evento.asa)}
          </div>
          <div style="margin-top:7px">
            ${insigniaGravedad(evento.severity)}
            ${
              evento._pendiente
                ? `<span class="insignia g2" style="margin-left:5px">
                     SIN ENVIAR
                   </span>`
                : ""
            }
            ${
              (evento.addenda || []).length
                ? `<span class="insignia g1" style="margin-left:5px">
                     ${evento.addenda.length} ADDENDUM
                   </span>`
                : ""
            }
          </div>
        </div>
        <span class="marca">›</span>
      </button>`;
  },

  montar() {
    $("[data-chips='filtro-gravedad']").addEventListener(
      "click",
      (evento) => {
        const chip = evento.target.closest(".chip");
        if (!chip) return;
        ListaEventos.filtroGravedad = chip.dataset.valor;
        Router.redibujar();
      }
    );

    $$("[data-abrir]").forEach((boton) => {
      boton.addEventListener("click", () => {
        ListaEventos.eventoAbierto = boton.dataset.abrir;
        Router.ir("EVENTO_DETALLE");
      });
    });
  },
};

/* =========================================================
   DETALLE DE UN EVENTO
   ========================================================= */

Pantallas.EVENTO_DETALLE = {

  titulo: "Detalle del reporte",

  alEntrar() {
    /* Fotos de otro reporte: se descartan */
    FotosAbiertas.limpiar();
  },

  dibujar() {
    const evento = Estado.eventos.find(
      (item) => item.id === ListaEventos.eventoAbierto
    );

    if (!evento) {
      return `
        <div class="contenido">
          <div class="tarjeta">
            <p class="vacio">No se encontró el reporte.</p>
          </div>
        </div>`;
    }

    const puedeAgregar =
      Estado.esGestion() || evento.createdBy === Estado.usuario.nombre;

    return `
      <div class="contenido">

        <div class="encabezado">
          <p class="logo">${esc(evento.id)}</p>
          <h1 class="titulo">
            ${esc(evento.primaryComplication || "Sin complicación")}
          </h1>
          <p class="subtitulo">
            ${insigniaGravedad(evento.severity)}
            ${
              evento._pendiente
                ? `<span class="insignia g2" style="margin-left:5px">
                     SIN ENVIAR
                   </span>`
                : ""
            }
          </p>
        </div>

        <div class="caja-bloqueo">
          🔒 Registro cerrado. No puede editarse ni eliminarse.
          Las aclaraciones se agregan como addendum trazable.
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Paciente</h2>
          ${resumen("Sexo", SEX_LABELS[evento.sex] || evento.sex)}
          ${resumen(
            "Edad",
            evento.age + " " + String(evento.ageUnit || "").toLowerCase()
          )}
          ${resumen("Peso", evento.weight + " kg")}
          ${evento.height ? resumen("Talla", evento.height + " cm") : ""}
          ${resumen("ASA", evento.asa)}
          ${resumen(
            "Comorbilidades",
            (evento.comorbidities || []).join(", ") || "Ninguna"
          )}
          ${evento.allergies ? resumen("Alergias", evento.allergies) : ""}
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Procedimiento</h2>
          ${resumen("Fecha", fechaLegible(evento.eventDate))}
          ${resumen("Ubicación", evento.location)}
          ${resumen("Especialidad", evento.specialty)}
          ${resumen("Procedimiento", evento.procedure)}
          ${resumen("Prioridad", evento.urgency)}
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Anestesia</h2>
          ${resumen(
            "Técnica",
            (evento.anesthesiaTechniques || []).join(", ")
          )}
          ${resumen("Fase", evento.phase)}
          ${resumen(
            "Tipo de evento",
            EVENT_TYPE_LABELS[evento.eventType] || evento.eventType
          )}
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">
            Complicaciones (${(evento.complications || []).length})
          </h2>
          ${(evento.complications || [])
            .map(
              (item) => `
              <div class="fila-lista sin-accion">
                <div>
                  <div class="lista-nombre">${esc(item.name)}</div>
                  <div class="lista-detalle">${esc(item.category)}</div>
                </div>
                ${
                  item.primary
                    ? `<span class="insignia g1">PRINCIPAL</span>`
                    : ""
                }
              </div>`
            )
            .join("")}
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Consecuencias</h2>
          ${resumen(
            "Gravedad",
            evento.severity + " · " + evento.severityLabel
          )}
          ${resumen(
            "Intervenciones",
            (evento.interventions || []).join(", ") || "Ninguna"
          )}
          ${resumen("Desenlace", evento.outcome)}
          ${resumen("Prevenible", evento.preventability)}
          ${
            evento.narrative
              ? `<div class="separador"></div>
                 <p class="ayuda negrita">Descripción</p>
                 <p class="mb-0" style="line-height:1.6">${esc(
                   evento.narrative
                 )}</p>`
              : ""
          }
        </div>

        ${this.dibujarFotos(evento)}

        <div class="tarjeta">
          <h2 class="titulo-seccion">Trazabilidad</h2>
          ${resumen("Reportado por", evento.createdBy)}
          ${resumen(
            "Rol",
            ROLE_NAMES[evento.createdByRole] || evento.createdByRole
          )}
          ${resumen("Fecha de registro", fechaLegible(evento.createdAt))}
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">
            Addenda (${(evento.addenda || []).length})
          </h2>

          ${
            (evento.addenda || []).length === 0
              ? `<p class="vacio">Sin aclaraciones posteriores.</p>`
              : (evento.addenda || [])
                  .map(
                    (nota) => `
                    <div class="fila-lista sin-accion"
                         style="display:block">
                      <p class="mb-0" style="line-height:1.6">${esc(
                        nota.texto
                      )}</p>
                      <div class="lista-detalle" style="margin-top:8px">
                        ${esc(nota.autor)} ·
                        ${esc(fechaLegible(nota.fecha))}
                      </div>
                    </div>`
                  )
                  .join("")
          }

          ${
            puedeAgregar && !evento._pendiente
              ? `<button class="boton secundario mt-15"
                         data-accion="addendum">
                   ＋ Agregar addendum
                 </button>`
              : ""
          }

          ${
            evento._pendiente
              ? `<p class="ayuda">
                   Podrá agregar addenda cuando el reporte
                   se haya enviado a Google.
                 </p>`
              : ""
          }
        </div>

      </div>`;
  },

  /*
    Las fotografías viven privadas en Drive. Google las entrega
    solo a quien tiene sesión válida y permiso sobre el reporte,
    así que se piden al abrir el detalle y se muestran aquí
    mismo, sin salir de la aplicación.
  */
  dibujarFotos(evento) {
    const fotos = evento.photos || [];
    if (fotos.length === 0) return "";

    /* Las que aún no se han enviado ya están en el teléfono */
    const locales = fotos.filter((foto) => !foto.url && foto.datos);
    const enDrive = fotos.filter((foto) => foto.url);

    return `
      <div class="tarjeta">
        <h2 class="titulo-seccion">Fotografías (${fotos.length})</h2>

        ${
          locales.length
            ? `<div class="galeria">
                 ${locales
                   .map(
                     (foto, indice) => `
                     <div class="foto-miniatura">
                       <img src="${esc(foto.datos)}"
                            alt="Fotografía ${indice + 1}" />
                     </div>`
                   )
                   .join("")}
               </div>
               <p class="ayuda">
                 ${locales.length} sin enviar todavía.
               </p>`
            : ""
        }

        ${
          enDrive.length
            ? `<div data-galeria-drive>
                 <p class="ayuda" style="margin-top:0">
                   Cargando ${enDrive.length} fotografía(s)…
                 </p>
               </div>`
            : ""
        }
      </div>`;
  },

  /* -------------------------------------------------------
     TRAER LAS MINIATURAS
     ------------------------------------------------------- */

  async cargarFotos(evento) {
    const caja = $("[data-galeria-drive]");
    if (!caja) return;

    if (!API.configurada()) {
      caja.innerHTML = `<p class="ayuda" style="margin-top:0">
        Sin conexión a Google no se pueden mostrar las fotografías.
      </p>`;
      return;
    }

    try {
      const datos = await API.verMiniaturas(evento.id);
      const fotos = datos.fotos || [];

      if (fotos.length === 0) {
        caja.innerHTML = `<p class="vacio">
          No se pudieron leer las fotografías.
        </p>`;
        return;
      }

      FotosAbiertas.miniaturas = fotos;

      caja.innerHTML = `
        <div class="galeria">
          ${fotos
            .map(
              (foto, indice) =>
                foto.datos
                  ? `<button class="foto-miniatura"
                             data-abrir-foto="${esc(foto.id)}"
                             aria-label="Abrir fotografía ${indice + 1}">
                       <img src="${esc(foto.datos)}"
                            alt="Fotografía ${indice + 1}" />
                     </button>`
                  : `<div class="foto-miniatura foto-rota"
                          title="${esc(foto.error || "No disponible")}">
                       ⚠️
                     </div>`
            )
            .join("")}
        </div>
        <p class="ayuda">
          Toque una fotografía para verla en grande.
          Se guardan en privado en Drive: solo las ve quien puede
          ver este reporte.
        </p>`;

      $$("[data-abrir-foto]").forEach((boton) => {
        boton.addEventListener("click", () =>
          this.abrirFoto(evento.id, boton.dataset.abrirFoto)
        );
      });

    } catch (error) {
      caja.innerHTML = `<p class="ayuda" style="margin-top:0">
        ${esc(explicarError(error))}
      </p>`;
    }
  },

  /* -------------------------------------------------------
     VISOR A PANTALLA COMPLETA
     ------------------------------------------------------- */

  async abrirFoto(idEvento, idFoto) {
    const guardada = FotosAbiertas.completas[idFoto];

    const visor = document.createElement("div");
    visor.className = "visor-foto";
    visor.innerHTML = `
      <button class="visor-cerrar" aria-label="Cerrar">✕</button>
      <div class="visor-contenido">
        ${
          guardada
            ? `<img src="${esc(guardada)}" alt="Fotografía" />`
            : `<p class="visor-cargando">Cargando fotografía…</p>`
        }
      </div>`;

    document.body.appendChild(visor);

    const cerrar = () => visor.remove();

    $(".visor-cerrar", visor).addEventListener("click", cerrar);

    visor.addEventListener("click", (evento) => {
      if (evento.target === visor) cerrar();
    });

    document.addEventListener("keydown", function alPulsar(evento) {
      if (evento.key === "Escape") {
        cerrar();
        document.removeEventListener("keydown", alPulsar);
      }
    });

    if (guardada) return;

    try {
      const foto = await API.verFoto(idEvento, idFoto);

      FotosAbiertas.completas[idFoto] = foto.datos;

      /* Puede que ya lo hayan cerrado mientras cargaba */
      if (!document.body.contains(visor)) return;

      $(".visor-contenido", visor).innerHTML = `
        <img src="${esc(foto.datos)}" alt="${esc(foto.nombre || "")}" />`;

    } catch (error) {
      if (!document.body.contains(visor)) return;

      $(".visor-contenido", visor).innerHTML = `
        <p class="visor-cargando">${esc(explicarError(error))}</p>`;
    }
  },

  montar() {
    const evento = Estado.eventos.find(
      (item) => item.id === ListaEventos.eventoAbierto
    );

    /* Las fotografías se piden a Google después de dibujar */
    if (evento && (evento.photos || []).some((foto) => foto.url)) {
      this.cargarFotos(evento);
    }

    const boton = $("[data-accion='addendum']");
    if (!boton) return;

    boton.addEventListener("click", () => this.pedirAddendum());
  },

  async pedirAddendum() {
    const evento = Estado.eventos.find(
      (item) => item.id === ListaEventos.eventoAbierto
    );
    if (!evento) return;

    cerrarModal();

    const fondo = document.createElement("div");
    fondo.className = "fondo-modal";
    fondo.innerHTML = `
      <div class="modal">
        <h3>Agregar addendum</h3>
        <p>
          El texto quedará registrado con su nombre y la fecha.
          No modifica el reporte original.
        </p>
        <textarea id="texto-addendum" class="campo"
                  placeholder="Escriba la aclaración"></textarea>
        <div class="fila-botones mt-15">
          <button class="boton secundario" data-cancelar>Cancelar</button>
          <button class="boton" data-guardar>Guardar</button>
        </div>
      </div>`;

    document.body.appendChild(fondo);
    $("#texto-addendum", fondo).focus();

    $("[data-cancelar]", fondo).addEventListener("click", () =>
      fondo.remove()
    );

    $("[data-guardar]", fondo).addEventListener("click", async () => {
      const texto = $("#texto-addendum", fondo).value.trim();

      if (texto.length < 5) {
        aviso("Escriba la aclaración", "error");
        return;
      }

      fondo.remove();

      const nota = {
        texto,
        autor: Estado.usuario.nombre,
        rol: Estado.usuario.rol,
        fecha: new Date().toISOString(),
      };

      if (!evento.addenda) evento.addenda = [];
      evento.addenda.push(nota);
      Estado.guardarLocal();

      if (API.configurada()) {
        try {
          await API.agregarAddendum(evento.id, texto);
          aviso("Addendum agregado", "exito");
        } catch (error) {
          await Estado.encolar("agregarAddendum", {
            idEvento: evento.id,
            texto,
          });
          aviso("Se enviará cuando haya señal", "error");
        }
      } else {
        aviso("Addendum agregado", "exito");
      }

      Router.redibujar();
    });
  },
};
