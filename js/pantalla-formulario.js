/* =========================================================
   ANESTESIA SEGURA — REGISTRO DE EVENTO
   Formulario en 7 pasos.
   ========================================================= */

const TOTAL_PASOS = 7;

const NOMBRES_PASOS = {
  1: "Paciente",
  2: "Procedimiento",
  3: "Anestesia",
  4: "Complicaciones",
  5: "Consecuencias",
  6: "Fotografías",
  7: "Revisión y envío",
};

/* ---------------------------------------------------------
   DATOS DEL FORMULARIO
   Viven fuera del dibujo para no perderse al cambiar de paso.
   --------------------------------------------------------- */

const Formulario = {

  paso: 1,
  enviando: false,

  /*
    Queda en true apenas se envía el reporte. Impide que un
    segundo toque, o una vuelta atrás, lo guarden de nuevo.
  */
  yaEnviado: false,

  datos: {},

  reiniciar() {
    this.paso = 1;
    this.enviando = false;
    this.yaEnviado = false;

    this.datos = {
      /* Paso 1 */
      sex: "NO_ESPECIFICADO",
      age: "",
      ageUnit: "AÑOS",
      weight: "",
      height: "",
      asa: "II",
      comorbidities: [],
      allergies: "",

      /* Paso 2 */
      eventDate: hoy(),
      location: "Sala de operaciones",
      specialty: "Cirugía general",
      procedure: "",
      urgency: "ELECTIVA",

      /* Paso 3 */
      techniques: ["Anestesia general"],
      phase: "Mantenimiento",
      eventType: "COMPLICACION",

      /* Paso 4 */
      categoriaSeleccionada: COMPLICATION_CATEGORIES[0].id,
      subcategoriaSeleccionada: COMPLICATION_CATEGORIES[0].items[0],
      otraComplicacion: "",
      complications: [],

      /* Paso 5 */
      severity: 1,
      interventions: [],
      outcome: "Resolución completa",
      preventability: "No se puede determinar",
      narrative: "",

      /* Paso 6 */
      photos: [],
    };
  },

  categoriaActual() {
    return (
      COMPLICATION_CATEGORIES.find(
        (categoria) => categoria.id === this.datos.categoriaSeleccionada
      ) || COMPLICATION_CATEGORIES[0]
    );
  },
};

/* =========================================================
   PANTALLA
   ========================================================= */

Pantallas.EVENTO_NUEVO = {

  titulo: "Nuevo reporte",

  alEntrar() {
    Formulario.reiniciar();
  },

  /* -------------------------------------------------------
     DIBUJO
     ------------------------------------------------------- */

  dibujar() {
    const paso = Formulario.paso;
    const avance = (paso / TOTAL_PASOS) * 100;

    return `
      <div class="contenido">

        <div class="encabezado">
          <p class="logo">PASO ${paso} DE ${TOTAL_PASOS}</p>
          <h1 class="titulo">${esc(NOMBRES_PASOS[paso])}</h1>
        </div>

        <div class="progreso-fondo">
          <div class="progreso" style="width:${avance}%"></div>
        </div>

        <div id="cuerpo-paso">
          ${this.dibujarPaso(paso)}
        </div>

        <div class="fila-botones mt-15">
          <button class="boton secundario" data-accion="atras">
            ${paso === 1 ? "Cancelar" : "‹ Anterior"}
          </button>

          ${
            paso < TOTAL_PASOS
              ? `<button class="boton" data-accion="siguiente">
                   Siguiente ›
                 </button>`
              : `<button class="boton" data-accion="guardar">
                   ✓ Enviar reporte
                 </button>`
          }
        </div>

      </div>`;
  },

  dibujarPaso(paso) {
    const d = Formulario.datos;

    /* =====================================================
       PASO 1 — PACIENTE
       ===================================================== */

    if (paso === 1) {
      return `
        <div class="aviso-privacidad">
          <strong>🔒 REGISTRO ANÓNIMO</strong>
          No escriba nombres, iniciales, número de expediente ni
          ninguna otra seña que permita identificar al paciente.
          Tampoco en la descripción del evento.
        </div>

        <div class="tarjeta">

          <label class="etiqueta" style="margin-top:0">Sexo</label>
          ${dibujarChips(
            SEX_OPTIONS.map((valor) => SEX_LABELS[valor]),
            SEX_LABELS[d.sex],
            "sex"
          )}

          <div class="fila">
            <div>
              <label class="etiqueta" for="f-edad">Edad *</label>
              <input id="f-edad" class="campo" type="number"
                     inputmode="numeric" min="0" step="1"
                     data-campo="age"
                     placeholder="0"
                     value="${esc(d.age)}" />
            </div>
            <div>
              <label class="etiqueta">Unidad</label>
              ${dibujarChips(
                ["AÑOS", "MESES", "DÍAS"],
                d.ageUnit,
                "ageUnit"
              )}
            </div>
          </div>

          <div class="fila">
            <div>
              <label class="etiqueta" for="f-peso">Peso (kg) *</label>
              <input id="f-peso" class="campo" type="number"
                     inputmode="decimal" min="0" step="0.1"
                     data-campo="weight"
                     placeholder="0.0"
                     value="${esc(d.weight)}" />
            </div>
            <div>
              <label class="etiqueta" for="f-talla">Talla (cm)</label>
              <input id="f-talla" class="campo" type="number"
                     inputmode="decimal" min="0" step="0.1"
                     data-campo="height"
                     placeholder="Opcional"
                     value="${esc(d.height)}" />
            </div>
          </div>

          <label class="etiqueta">Clasificación ASA</label>
          ${dibujarChips(ASA_OPTIONS, d.asa, "asa")}

          <label class="etiqueta">Comorbilidades</label>
          ${dibujarChips(COMORBIDITIES, d.comorbidities, "comorbidities")}
          <p class="ayuda">Puede seleccionar varias o ninguna.</p>

          <div id="bloque-alergias"
               class="${
                 d.comorbidities.includes(COMORBILIDAD_ALERGIAS)
                   ? ""
                   : "oculto"
               }">
            <label class="etiqueta" for="f-alergias">
              ¿A qué es alérgico?
            </label>
            <textarea id="f-alergias" class="campo"
                      data-campo="allergies"
                      style="min-height:80px"
                      placeholder="Ejemplo: penicilina, látex, AINES">${esc(
                        d.allergies
                      )}</textarea>
            <p class="ayuda">
              Anote los alérgenos conocidos. No incluya datos que
              permitan identificar al paciente.
            </p>
          </div>

        </div>`;
    }

    /* =====================================================
       PASO 2 — PROCEDIMIENTO
       ===================================================== */

    if (paso === 2) {
      return `
        <div class="tarjeta">

          <label class="etiqueta" for="f-fecha">Fecha del evento *</label>
          <input id="f-fecha" class="campo" type="date"
                 data-campo="eventDate"
                 max="${hoy()}"
                 value="${esc(d.eventDate)}" />

          <label class="etiqueta">Ubicación</label>
          ${dibujarChips(LOCATIONS, d.location, "location")}

          <label class="etiqueta">Especialidad quirúrgica</label>
          ${dibujarChips(SPECIALTIES, d.specialty, "specialty")}

          <label class="etiqueta" for="f-procedimiento">
            Procedimiento realizado *
          </label>
          <input id="f-procedimiento" class="campo" type="text"
                 data-campo="procedure"
                 placeholder="Ejemplo: Adenotonsilectomía"
                 value="${esc(d.procedure)}" />

          <label class="etiqueta">Prioridad quirúrgica</label>
          ${dibujarChips(SURGERY_URGENCY, d.urgency, "urgency")}

        </div>`;
    }

    /* =====================================================
       PASO 3 — ANESTESIA
       ===================================================== */

    if (paso === 3) {
      return `
        <div class="tarjeta">

          <label class="etiqueta">Técnica anestésica *</label>
          ${dibujarChips(
            ANESTHESIA_TECHNIQUES,
            d.techniques,
            "techniques"
          )}
          <p class="ayuda">Seleccione al menos una.</p>

          <label class="etiqueta">Fase del proceso anestésico</label>
          ${dibujarChips(ANESTHESIA_PHASES, d.phase, "phase")}

          <label class="etiqueta">Tipo de evento</label>
          ${dibujarChips(
            EVENT_TYPES.map((tipo) => EVENT_TYPE_LABELS[tipo]),
            EVENT_TYPE_LABELS[d.eventType],
            "eventType"
          )}

          <div class="caja-bloqueo mt-15">
            <span class="negrita">¿Cuál elegir?</span><br>
            <span class="negrita">Complicación:</span> consecuencia
            clínica reconocida del acto anestésico.<br>
            <span class="negrita">Evento adverso:</span> daño no
            intencionado relacionado con la atención.<br>
            <span class="negrita">Near miss:</span> situación que
            estuvo a punto de causar daño pero se evitó.<br>
            <span class="negrita">Incidente de seguridad:</span>
            falla del proceso o del sistema.
          </div>

        </div>`;
    }

    /* =====================================================
       PASO 4 — COMPLICACIONES
       ===================================================== */

    if (paso === 4) {
      const categoria = Formulario.categoriaActual();

      return `
        <div class="tarjeta">
          <h2 class="titulo-seccion">Categoría</h2>

          <div class="grupo-chips" data-chips="categoria">
            ${COMPLICATION_CATEGORIES.map(
              (item) => `
              <button type="button"
                      class="chip${
                        item.id === d.categoriaSeleccionada ? " activo" : ""
                      }"
                      data-valor="${esc(item.id)}">
                ${item.icon} ${esc(item.name)}
              </button>`
            ).join("")}
          </div>

          <label class="etiqueta">Tipo de complicación</label>
          <div id="bloque-subcategorias">
            ${dibujarChips(
              categoria.items,
              d.subcategoriaSeleccionada,
              "subcategoria"
            )}
          </div>

          <div id="bloque-otro"
               class="${
                 d.subcategoriaSeleccionada === "Otro" ? "" : "oculto"
               }">
            <label class="etiqueta" for="f-otro">
              Describa la complicación *
            </label>
            <input id="f-otro" class="campo" type="text"
                   data-campo="otraComplicacion"
                   placeholder="Escriba de qué se trató"
                   value="${esc(d.otraComplicacion)}" />
          </div>

          <button class="boton mt-15" data-accion="agregar-complicacion">
            ＋ Agregar al episodio
          </button>
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">
            Complicaciones del episodio (${d.complications.length})
          </h2>
          ${this.dibujarListaComplicaciones()}
        </div>`;
    }

    /* =====================================================
       PASO 5 — CONSECUENCIAS
       ===================================================== */

    if (paso === 5) {
      return `
        <div class="tarjeta">

          <label class="etiqueta">Gravedad del evento</label>
          ${dibujarChips(
            Object.keys(SEVERITY_LABELS).map(
              (nivel) => nivel + " · " + SEVERITY_LABELS[nivel]
            ),
            d.severity + " · " + SEVERITY_LABELS[d.severity],
            "severity"
          )}

          <label class="etiqueta">Intervenciones realizadas</label>
          ${dibujarChips(INTERVENTIONS, d.interventions, "interventions")}

          <label class="etiqueta">Desenlace</label>
          ${dibujarChips(OUTCOMES, d.outcome, "outcome")}

          <label class="etiqueta">¿Era prevenible?</label>
          ${dibujarChips(PREVENTABILITY, d.preventability, "preventability")}

          <label class="etiqueta" for="f-narrativa">
            Descripción del evento
          </label>
          <textarea id="f-narrativa" class="campo"
                    data-campo="narrative"
                    placeholder="Describa qué ocurrió, en qué momento y cómo se resolvió. No incluya nombres ni datos identificatorios.">${esc(
                      d.narrative
                    )}</textarea>
          <p class="ayuda">
            Escriba los hechos, no juicios sobre personas.
            Este registro es de carácter no punitivo.
          </p>

        </div>`;
    }

    /* =====================================================
       PASO 6 — FOTOGRAFÍAS
       ===================================================== */

    if (paso === 6) {
      if (!CONFIG.FOTOS_ACTIVAS) {
        return `
          <div class="tarjeta">
            <p class="vacio">
              El módulo de fotografías está desactivado
              en esta instalación.
            </p>
          </div>`;
      }

      return `
        <div class="aviso-privacidad">
          <strong>📷 ANTES DE FOTOGRAFIAR</strong>
          No fotografíe rostros, brazaletes, expedientes, monitores
          con datos del paciente ni etiquetas con nombres.
          Fotografíe únicamente el hallazgo clínico o el equipo.
        </div>

        <div class="tarjeta">

          <input type="file" id="entrada-camara"
                 accept="image/*" capture="environment"
                 class="oculto" />

          <input type="file" id="entrada-galeria"
                 accept="image/*" multiple
                 class="oculto" />

          <button class="boton" data-accion="camara">
            📷 Tomar fotografía
          </button>

          <button class="boton secundario" data-accion="galeria">
            🖼️ Elegir de la galería
          </button>

          <p class="ayuda">
            Las fotografías se reducen automáticamente antes de
            enviarse${
              API.configurada()
                ? " y se guardan en la carpeta de Drive del estudio."
                : "."
            }
            Este paso es opcional.
          </p>

          <div id="galeria-fotos">
            ${this.dibujarFotos()}
          </div>

        </div>`;
    }

    /* =====================================================
       PASO 7 — REVISIÓN
       ===================================================== */

    const primaria = d.complications.find((item) => item.primary);

    return `
      <div class="aviso-privacidad">
        <strong>⚠️ REVISE ANTES DE ENVIAR</strong>
        Una vez enviado, el reporte no podrá editarse ni eliminarse.
        Las aclaraciones posteriores se agregan como addendum.
      </div>

      <div class="tarjeta">
        <h2 class="titulo-seccion">Paciente</h2>
        ${resumen("Sexo", SEX_LABELS[d.sex])}
        ${resumen("Edad", d.age + " " + d.ageUnit.toLowerCase())}
        ${resumen("Peso", d.weight + " kg")}
        ${d.height ? resumen("Talla", d.height + " cm") : ""}
        ${resumen("ASA", d.asa)}
        ${resumen(
          "Comorbilidades",
          d.comorbidities.length ? d.comorbidities.join(", ") : "Ninguna"
        )}
        ${
          d.allergies.trim()
            ? resumen("Alergias", d.allergies.trim())
            : ""
        }
      </div>

      <div class="tarjeta">
        <h2 class="titulo-seccion">Procedimiento</h2>
        ${resumen("Fecha", fechaLegible(d.eventDate))}
        ${resumen("Ubicación", d.location)}
        ${resumen("Especialidad", d.specialty)}
        ${resumen("Procedimiento", d.procedure)}
        ${resumen("Prioridad", d.urgency)}
      </div>

      <div class="tarjeta">
        <h2 class="titulo-seccion">Anestesia</h2>
        ${resumen("Técnica", d.techniques.join(", "))}
        ${resumen("Fase", d.phase)}
        ${resumen("Tipo de evento", EVENT_TYPE_LABELS[d.eventType])}
      </div>

      <div class="tarjeta">
        <h2 class="titulo-seccion">
          Complicaciones (${d.complications.length})
        </h2>
        ${
          d.complications.length
            ? d.complications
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
                .join("")
            : `<p class="vacio">Sin complicaciones agregadas.</p>`
        }
      </div>

      <div class="tarjeta">
        <h2 class="titulo-seccion">Consecuencias</h2>
        ${resumen("Evento principal", primaria ? primaria.name : "—")}
        ${resumen(
          "Gravedad",
          d.severity + " · " + SEVERITY_LABELS[d.severity]
        )}
        ${resumen(
          "Intervenciones",
          d.interventions.length ? d.interventions.join(", ") : "Ninguna"
        )}
        ${resumen("Desenlace", d.outcome)}
        ${resumen("Prevenible", d.preventability)}
        ${resumen("Fotografías", d.photos.length)}
        ${
          d.narrative
            ? `<div class="separador"></div>
               <p class="ayuda negrita">Descripción</p>
               <p class="mb-0" style="line-height:1.6">${esc(
                 d.narrative
               )}</p>`
            : ""
        }
      </div>

      <div class="caja-bloqueo">
        Se registrará como responsable:
        <span class="negrita">${esc(Estado.usuario.nombre)}</span>
        (${esc(ROLE_NAMES[Estado.usuario.rol])}).
      </div>`;
  },

  /* -------------------------------------------------------
     LISTA DE COMPLICACIONES AGREGADAS
     ------------------------------------------------------- */

  dibujarListaComplicaciones() {
    const lista = Formulario.datos.complications;

    if (lista.length === 0) {
      return `<p class="vacio">
                Todavía no ha agregado ninguna complicación.
              </p>`;
    }

    return lista
      .map(
        (item, indice) => `
        <div class="fila-lista sin-accion">
          <div style="flex:1;min-width:0">
            <div class="lista-nombre">${esc(item.name)}</div>
            <div class="lista-detalle">${esc(item.category)}</div>
            ${
              item.primary
                ? `<span class="insignia g1" style="margin-top:6px;display:inline-block">
                     EVENTO PRINCIPAL
                   </span>`
                : `<button class="boton secundario pequeno"
                           style="margin-top:8px"
                           data-principal="${indice}">
                     Marcar como principal
                   </button>`
            }
          </div>
          <button class="boton peligro pequeno" data-quitar="${indice}">
            Quitar
          </button>
        </div>`
      )
      .join("");
  },

  /* -------------------------------------------------------
     GALERÍA DE FOTOS
     ------------------------------------------------------- */

  dibujarFotos() {
    const fotos = Formulario.datos.photos;

    if (fotos.length === 0) {
      return `<p class="vacio">No hay fotografías adjuntas.</p>`;
    }

    return `
      <p class="ayuda negrita">
        ${fotos.length} fotografía(s) adjunta(s)
      </p>
      <div class="galeria">
        ${fotos
          .map(
            (foto, indice) => `
            <div class="foto-miniatura">
              <img src="${foto.datos}" alt="Fotografía ${indice + 1}" />
              <button class="foto-quitar" data-quitar-foto="${indice}"
                      aria-label="Quitar fotografía">×</button>
            </div>`
          )
          .join("")}
      </div>`;
  },

  /* -------------------------------------------------------
     ENGANCHE DE EVENTOS
     ------------------------------------------------------- */

  montar() {
    const d = Formulario.datos;

    /* --- Campos de texto: se guardan mientras se escribe --- */
    $$("[data-campo]").forEach((campo) => {
      campo.addEventListener("input", () => {
        d[campo.dataset.campo] = campo.value;
      });
    });

    /* --- Chips --- */
    $$("[data-chips]").forEach((grupo) => {
      grupo.addEventListener("click", (evento) => {
        const chip = evento.target.closest(".chip");
        if (!chip) return;
        this.alTocarChip(grupo.dataset.chips, chip.dataset.valor, grupo);
      });
    });

    /* --- Botones de navegación --- */
    const botonAtras = $("[data-accion='atras']");
    if (botonAtras) {
      botonAtras.addEventListener("click", () => this.atras());
    }

    const botonSiguiente = $("[data-accion='siguiente']");
    if (botonSiguiente) {
      botonSiguiente.addEventListener("click", () => this.siguiente());
    }

    const botonGuardar = $("[data-accion='guardar']");
    if (botonGuardar) {
      botonGuardar.addEventListener("click", () => this.guardar());
    }

    /* --- Paso 4 --- */
    const botonAgregar = $("[data-accion='agregar-complicacion']");
    if (botonAgregar) {
      botonAgregar.addEventListener("click", () =>
        this.agregarComplicacion()
      );
    }

    $$("[data-quitar]").forEach((boton) => {
      boton.addEventListener("click", () =>
        this.quitarComplicacion(Number(boton.dataset.quitar))
      );
    });

    $$("[data-principal]").forEach((boton) => {
      boton.addEventListener("click", () =>
        this.marcarPrincipal(Number(boton.dataset.principal))
      );
    });

    /* --- Paso 6 --- */
    this.montarFotos();
  },

  montarFotos() {
    const camara = $("#entrada-camara");
    const galeria = $("#entrada-galeria");

    if (!camara || !galeria) return;

    const botonCamara = $("[data-accion='camara']");
    const botonGaleria = $("[data-accion='galeria']");

    botonCamara.addEventListener("click", () => camara.click());
    botonGaleria.addEventListener("click", () => galeria.click());

    const procesar = async (entrada) => {
      const archivos = Array.from(entrada.files || []);
      if (archivos.length === 0) return;

      aviso("Procesando fotografía(s)…");

      for (const archivo of archivos) {
        if (Formulario.datos.photos.length >= 6) {
          await avisar(
            "Límite alcanzado",
            "Puede adjuntar un máximo de 6 fotografías por reporte."
          );
          break;
        }

        try {
          const comprimida = await comprimirImagen(archivo);
          Formulario.datos.photos.push(comprimida);
        } catch (error) {
          await avisar("No se pudo procesar", explicarError(error));
        }
      }

      entrada.value = "";

      $("#galeria-fotos").innerHTML = this.dibujarFotos();
      this.engancharQuitarFotos();
    };

    camara.addEventListener("change", () => procesar(camara));
    galeria.addEventListener("change", () => procesar(galeria));

    this.engancharQuitarFotos();
  },

  engancharQuitarFotos() {
    $$("[data-quitar-foto]").forEach((boton) => {
      boton.addEventListener("click", () => {
        Formulario.datos.photos.splice(
          Number(boton.dataset.quitarFoto),
          1
        );
        $("#galeria-fotos").innerHTML = this.dibujarFotos();
        this.engancharQuitarFotos();
      });
    });
  },

  /* -------------------------------------------------------
     SELECCIÓN DE CHIPS
     ------------------------------------------------------- */

  alTocarChip(grupo, valor, contenedor) {
    const d = Formulario.datos;

    /* Grupos donde se puede elegir varias opciones */
    const multiples = ["comorbidities", "techniques", "interventions"];

    if (multiples.includes(grupo)) {
      const lista = d[grupo];
      const posicion = lista.indexOf(valor);

      if (posicion >= 0) lista.splice(posicion, 1);
      else lista.push(valor);

      $$(".chip", contenedor).forEach((chip) => {
        chip.classList.toggle(
          "activo",
          lista.includes(chip.dataset.valor)
        );
      });

      /* «Alergias» abre el campo para anotar cuáles */
      if (grupo === "comorbidities" && valor === COMORBILIDAD_ALERGIAS) {
        const bloque = $("#bloque-alergias");

        if (bloque) {
          const marcada = lista.includes(COMORBILIDAD_ALERGIAS);

          bloque.classList.toggle("oculto", !marcada);

          if (marcada) {
            const campo = $("#f-alergias");
            if (campo) campo.focus();
          } else {
            /* Si se desmarca, no queda texto huérfano */
            d.allergies = "";
            const campo = $("#f-alergias");
            if (campo) campo.value = "";
          }
        }
      }

      return;
    }

    /* Categoría: cambia también la lista de subcategorías */
    if (grupo === "categoria") {
      d.categoriaSeleccionada = valor;
      d.subcategoriaSeleccionada =
        Formulario.categoriaActual().items[0];
      d.otraComplicacion = "";
      Router.redibujar();
      return;
    }

    /* Subcategoría: puede mostrar el campo "Otro" */
    if (grupo === "subcategoria") {
      d.subcategoriaSeleccionada = valor;

      $$(".chip", contenedor).forEach((chip) => {
        chip.classList.toggle("activo", chip.dataset.valor === valor);
      });

      $("#bloque-otro").classList.toggle("oculto", valor !== "Otro");
      return;
    }

    /* Gravedad: el texto viene como "2 · Moderada" */
    if (grupo === "severity") {
      d.severity = Number(valor.split(" · ")[0]);
    } else if (grupo === "sex") {
      d.sex =
        Object.keys(SEX_LABELS).find(
          (clave) => SEX_LABELS[clave] === valor
        ) || "NO_ESPECIFICADO";
    } else if (grupo === "eventType") {
      d.eventType =
        Object.keys(EVENT_TYPE_LABELS).find(
          (clave) => EVENT_TYPE_LABELS[clave] === valor
        ) || "COMPLICACION";
    } else {
      d[grupo] = valor;
    }

    $$(".chip", contenedor).forEach((chip) => {
      chip.classList.toggle("activo", chip.dataset.valor === valor);
    });
  },

  /* -------------------------------------------------------
     COMPLICACIONES
     ------------------------------------------------------- */

  async agregarComplicacion() {
    const d = Formulario.datos;
    const categoria = Formulario.categoriaActual();

    let nombreFinal = d.subcategoriaSeleccionada;

    if (d.subcategoriaSeleccionada === "Otro") {
      if (!d.otraComplicacion.trim()) {
        await avisar(
          "Información requerida",
          "Describa el tipo de complicación en el campo «Otro»."
        );
        return;
      }
      nombreFinal = d.otraComplicacion.trim();
    }

    const repetida = d.complications.some(
      (item) =>
        item.category === categoria.name && item.name === nombreFinal
    );

    if (repetida) {
      await avisar(
        "Complicación repetida",
        "Esta complicación ya fue agregada al episodio."
      );
      return;
    }

    d.complications.push({
      id: "C" + Date.now(),
      category: categoria.name,
      categoryId: categoria.id,
      name: nombreFinal,
      primary: d.complications.length === 0,
      other: d.subcategoriaSeleccionada === "Otro",
    });

    d.otraComplicacion = "";

    Router.redibujar();
    aviso("Complicación agregada", "exito");
  },

  quitarComplicacion(indice) {
    const lista = Formulario.datos.complications;
    lista.splice(indice, 1);

    /* Siempre debe quedar una complicación principal */
    if (lista.length > 0 && !lista.some((item) => item.primary)) {
      lista[0].primary = true;
    }

    Router.redibujar();
  },

  marcarPrincipal(indice) {
    Formulario.datos.complications.forEach((item, posicion) => {
      item.primary = posicion === indice;
    });
    Router.redibujar();
  },

  /* -------------------------------------------------------
     VALIDACIONES
     ------------------------------------------------------- */

  async validarPaso(paso) {
    const d = Formulario.datos;

    if (paso === 1) {
      if (!String(d.age).trim()) {
        await avisar("Dato requerido", "Debe indicar la edad.");
        return false;
      }

      if (!numeroValido(d.age) || Number(d.age) < 0) {
        await avisar(
          "Edad no válida",
          "Introduzca un valor numérico positivo."
        );
        return false;
      }

      if (!String(d.weight).trim()) {
        await avisar("Dato requerido", "Debe indicar el peso.");
        return false;
      }

      if (!numeroValido(d.weight) || Number(d.weight) <= 0) {
        await avisar(
          "Peso no válido",
          "Introduzca un valor numérico mayor que cero."
        );
        return false;
      }

      if (d.height && !numeroValido(d.height)) {
        await avisar("Talla no válida", "Introduzca un valor numérico.");
        return false;
      }

      if (
        d.comorbidities.includes(COMORBILIDAD_ALERGIAS) &&
        !d.allergies.trim()
      ) {
        await avisar(
          "Alergias sin detallar",
          "Marcó «Alergias» como comorbilidad. Anote a qué es " +
            "alérgico el paciente, o desmarque la casilla."
        );
        return false;
      }

      return true;
    }

    if (paso === 2) {
      if (!d.eventDate) {
        await avisar(
          "Fecha requerida",
          "Debe indicar la fecha del evento."
        );
        return false;
      }

      if (d.eventDate > hoy()) {
        await avisar(
          "Fecha no válida",
          "La fecha del evento no puede ser posterior a hoy."
        );
        return false;
      }

      if (!d.procedure.trim()) {
        await avisar(
          "Procedimiento requerido",
          "Indique el procedimiento realizado."
        );
        return false;
      }

      return true;
    }

    if (paso === 3) {
      if (d.techniques.length === 0) {
        await avisar(
          "Técnica anestésica",
          "Seleccione al menos una técnica anestésica."
        );
        return false;
      }
      return true;
    }

    if (paso === 4) {
      if (d.complications.length === 0) {
        await avisar(
          "Complicación requerida",
          "Agregue al menos una complicación o incidente al episodio."
        );
        return false;
      }
      return true;
    }

    return true;
  },

  /* -------------------------------------------------------
     NAVEGACIÓN ENTRE PASOS
     ------------------------------------------------------- */

  async siguiente() {
    if (!(await this.validarPaso(Formulario.paso))) return;

    if (Formulario.paso < TOTAL_PASOS) {
      Formulario.paso++;
      Router.redibujar();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  },

  async atras() {
    if (Formulario.paso > 1) {
      Formulario.paso--;
      Router.redibujar();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const salir = await confirmar(
      "Cancelar el reporte",
      "Se perderá la información que ha escrito. ¿Desea salir?",
      "Salir",
      true
    );

    if (salir) Router.ir("INICIO");
  },

  /* -------------------------------------------------------
     ENVÍO DEFINITIVO
     ------------------------------------------------------- */

  async guardar() {
    /* Dos candados contra el doble envío */
    if (Formulario.enviando) return;

    if (Formulario.yaEnviado) {
      await avisar(
        "Este reporte ya fue enviado",
        "No se puede enviar dos veces el mismo registro.\n\n" +
          "Para registrar otro caso, empiece un reporte nuevo."
      );
      Router.ir("EVENTO_NUEVO");
      return;
    }

    /* Se revalidan todos los pasos antes de enviar */
    for (let paso = 1; paso <= 4; paso++) {
      if (!(await this.validarPaso(paso))) {
        Formulario.paso = paso;
        Router.redibujar();
        return;
      }
    }

    const confirmado = await confirmar(
      "Enviar definitivamente",
      "Una vez enviado, este registro NO podrá editarse ni eliminarse.\n\n" +
        "Las aclaraciones posteriores se realizarán mediante un " +
        "addendum trazable.",
      "Enviar",
      true
    );

    if (!confirmado) return;

    const d = Formulario.datos;
    const primaria = d.complications.find((item) => item.primary);
    const id = crearIdEvento(Estado.eventos);

    const evento = {
      id,

      /* Huella única: es lo que impide que Google guarde
         el mismo reporte dos veces */
      uid: crearHuellaEnvio(),

      createdAt: new Date().toISOString(),
      createdBy: Estado.usuario.nombre,
      createdByRole: Estado.usuario.rol,

      sex: d.sex,
      age: Number(d.age),
      ageUnit: d.ageUnit,
      weight: Number(d.weight),
      height: d.height ? Number(d.height) : null,
      asa: d.asa,
      comorbidities: [...d.comorbidities],
      allergies: d.allergies.trim(),

      eventDate: d.eventDate,
      location: d.location,
      specialty: d.specialty,
      procedure: d.procedure.trim(),
      urgency: d.urgency,

      anesthesiaTechniques: [...d.techniques],
      phase: d.phase,
      eventType: d.eventType,

      complications: d.complications.map((item) => ({ ...item })),
      primaryComplication: primaria ? primaria.name : "",

      severity: d.severity,
      severityLabel: SEVERITY_LABELS[d.severity],
      interventions: [...d.interventions],
      outcome: d.outcome,
      preventability: d.preventability,
      narrative: d.narrative.trim(),

      photos: d.photos.map((foto) => ({ ...foto })),

      /* El registro queda cerrado */
      immutable: true,
      addenda: [],
    };

    Formulario.enviando = true;
    Formulario.yaEnviado = true;

    const boton = $("[data-accion='guardar']");
    if (boton) {
      boton.disabled = true;
      boton.textContent = "Enviando…";
    }

    /* -----------------------------------------------------
       Primero se guarda aquí. Nunca se pierde el reporte.
       ----------------------------------------------------- */

    let pendiente = false;

    if (API.configurada()) {
      try {
        const guardado = await API.guardarEvento(evento);

        /*
          Google devuelve el evento ya con los enlaces de las
          fotos en Drive, y sin la imagen pesada.
        */
        Estado.agregarEvento(guardado || evento);

      } catch (error) {
        /* Sin señal: queda en la cola y se envía después */
        const liviano = {
          ...evento,
          photos: evento.photos.map((foto) => ({ ...foto })),
        };

        const quedoGuardado = await Estado.encolar("guardarEvento", {
          evento: liviano,
        });

        if (!quedoGuardado) {
          /*
            No hubo espacio en el teléfono. Sería mucho peor decir
            «guardado» y perderlo: se avisa y se deja el formulario
            intacto para que el reporte no se pierda.
          */
          Formulario.enviando = false;
          Formulario.yaEnviado = false;

          await avisar(
            "No se pudo guardar el reporte",
            "No hubo conexión con Google y tampoco queda espacio en " +
              "este teléfono para guardarlo mientras tanto.\n\n" +
              "El reporte sigue en pantalla: NO cierre la aplicación.\n\n" +
              "Qué hacer:\n" +
              "• Quite algunas fotografías (paso 6) y vuelva a enviar, o\n" +
              "• Busque señal y envíe de nuevo."
          );

          Formulario.paso = evento.photos.length > 0 ? 6 : 7;
          Router.redibujar();
          return;
        }

        Estado.agregarEvento({ ...evento, _pendiente: true });
        pendiente = true;
      }
    } else {
      Estado.agregarEvento(evento);
    }

    Formulario.enviando = false;

    /* Pantalla de confirmación, sin vuelta atrás posible */
    Enviado.mostrar({
      id,
      pendiente,
      complicacion: primaria ? primaria.name : "",
      gravedad: d.severity,
      fotos: evento.photos.length,
    });
  },
};

/* =========================================================
   CONFIRMACIÓN DE ENVÍO
   =========================================================

   Una vez aquí no se puede volver al formulario: el reporte
   quedó cerrado. Al cabo de unos segundos la aplicación
   abre un reporte nuevo, en blanco.
   ========================================================= */

const Enviado = {

  datos: null,
  segundos: 6,
  reloj: null,

  mostrar(datos) {
    this.datos = datos;
    this.segundos = 6;

    /*
      Se borra el rastro del formulario para que ni el botón
      «atrás» del teléfono pueda devolver al reporte enviado.
    */
    Router.historial = [];

    Router.ir("EVENTO_ENVIADO", { reemplazar: true });
  },

  detenerReloj() {
    if (this.reloj) {
      clearInterval(this.reloj);
      this.reloj = null;
    }
  },
};

Pantallas.EVENTO_ENVIADO = {

  sinBarra: true,
  bloqueaRetroceso: true,

  alSalir() {
    Enviado.detenerReloj();
  },

  dibujar() {
    const d = Enviado.datos || {};

    return `
      <div class="pantalla-enviado">

        <div class="sello${d.pendiente ? " sello-espera" : ""}">
          <svg viewBox="0 0 120 120" role="img"
               aria-label="${
                 d.pendiente
                   ? "Reporte guardado, pendiente de envío"
                   : "Reporte enviado"
               }">
            <circle class="sello-anillo" cx="60" cy="60" r="52" />
            ${
              d.pendiente
                ? `<path class="sello-marca" d="M60 32 L60 62 L80 74" />`
                : `<path class="sello-marca" d="M38 62 L54 78 L84 44" />`
            }
          </svg>
        </div>

        <h1 class="enviado-titulo">
          ${d.pendiente ? "Guardado" : "Enviado"}
        </h1>

        <p class="enviado-id">${esc(d.id || "")}</p>

        ${
          d.complicacion
            ? `<p class="enviado-detalle">
                 ${esc(d.complicacion)} ·
                 ${esc(SEVERITY_LABELS[d.gravedad] || "")}
                 ${d.fotos ? " · " + d.fotos + " fotografía(s)" : ""}
               </p>`
            : ""
        }

        <div class="enviado-mensaje">
          ${
            d.pendiente
              ? `<p>
                   No había señal, así que el reporte quedó guardado
                   en este teléfono. Se enviará solo en cuanto vuelva
                   la conexión.
                 </p>
                 <p class="enviado-aviso">
                   No cierre sesión hasta que se haya enviado.
                 </p>`
              : `<p>
                   El reporte quedó registrado y cerrado.
                   No puede editarse ni eliminarse: cualquier
                   aclaración se agrega como addendum.
                 </p>`
          }
        </div>

        <p class="enviado-cuenta" data-cuenta>
          Abriendo un reporte nuevo en ${Enviado.segundos}…
        </p>

        <div class="enviado-acciones">
          <button class="boton" data-accion="otro-ahora">
            ＋ Reportar otro evento
          </button>

          <button class="boton secundario" data-accion="ver-reportes">
            📋 Ver mis reportes
          </button>

          <button class="boton secundario" data-accion="al-inicio">
            Ir al inicio
          </button>
        </div>

      </div>`;
  },

  montar() {
    Enviado.detenerReloj();

    const nuevo = () => {
      Enviado.detenerReloj();
      Formulario.reiniciar();
      Router.historial = [];
      Router.ir("EVENTO_NUEVO", { reemplazar: true });
    };

    const salir = (destino) => {
      Enviado.detenerReloj();
      Router.historial = [];
      Router.ir(destino, { reemplazar: true });
    };

    $("[data-accion='otro-ahora']").addEventListener("click", nuevo);

    $("[data-accion='ver-reportes']").addEventListener("click", () =>
      salir("EVENTOS")
    );

    $("[data-accion='al-inicio']").addEventListener("click", () =>
      salir("INICIO")
    );

    /* Cuenta regresiva hasta el reporte nuevo */
    Enviado.reloj = setInterval(() => {
      Enviado.segundos--;

      const texto = $("[data-cuenta]");

      if (!texto) {
        Enviado.detenerReloj();
        return;
      }

      if (Enviado.segundos <= 0) {
        nuevo();
        return;
      }

      texto.textContent =
        "Abriendo un reporte nuevo en " + Enviado.segundos + "…";
    }, 1000);
  },
};

/* Fila de resumen usada en el paso 7 */
function resumen(etiqueta, valor) {
  return `
    <div class="barra-encabezado" style="margin-bottom:8px">
      <span class="texto-apagado">${esc(etiqueta)}</span>
      <span class="negrita" style="text-align:right">${esc(valor)}</span>
    </div>`;
}
