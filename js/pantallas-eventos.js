/* =========================================================
   ANESTESIA SEGURA — LISTA Y DETALLE DE EVENTOS
   ========================================================= */

const ListaEventos = {
  filtroGravedad: "TODAS",
  eventoAbierto: null,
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
            ${esc(evento.patientInitials)} ·
            ${esc(evento.age)} ${esc(
              String(evento.ageUnit || "").toLowerCase()
            )} ·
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
          ${resumen("Iniciales", evento.patientInitials)}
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

  dibujarFotos(evento) {
    const fotos = evento.photos || [];
    if (fotos.length === 0) return "";

    /*
      Las fotografías guardadas en Drive son privadas: no se
      pueden mostrar aquí como imagen. Se ofrece el enlace,
      que solo abrirá quien tenga permiso en la carpeta.
      Las que todavía no se han enviado sí se ven.
    */

    const enDrive = fotos.filter((foto) => foto.url);
    const locales = fotos.filter((foto) => !foto.url && foto.datos);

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
               </div>`
            : ""
        }

        ${enDrive
          .map(
            (foto, indice) => `
            <a class="fila-lista" href="${esc(foto.url)}"
               target="_blank" rel="noopener noreferrer">
              <div>
                <div class="lista-nombre">
                  🖼️ Fotografía ${indice + 1}
                </div>
                <div class="lista-detalle">
                  Guardada en Drive · toque para abrirla
                </div>
              </div>
              <span class="marca">›</span>
            </a>`
          )
          .join("")}

        ${
          enDrive.length
            ? `<p class="ayuda">
                 Las fotografías se guardan en una carpeta privada
                 de Drive. Solo las abre quien tenga permiso
                 sobre esa carpeta.
               </p>`
            : ""
        }
      </div>`;
  },

  montar() {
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
