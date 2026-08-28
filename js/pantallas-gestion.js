/* =========================================================
   ANESTESIA SEGURA — MÓDULO DE GESTIÓN
   Actividad quirúrgica, incidencias, dashboard,
   análisis, usuarios y exportación.
   ========================================================= */

/* =========================================================
   ACTIVIDAD QUIRÚRGICA (DENOMINADORES)
   ========================================================= */

const FormActividad = {
  desde: "",
  hasta: "",
  scheduled: "",
  completed: "",
  cancelled: "",
  emergency: "",
  reasons: {},

  reiniciar() {
    const semana = semanaAnterior();

    this.desde = semana.desde;
    this.hasta = semana.hasta;
    this.scheduled = "";
    this.completed = "";
    this.cancelled = "";
    this.emergency = "";
    this.reasons = {};
  },
};

Pantallas.ACTIVIDAD = {

  titulo: "Actividad quirúrgica",
  soloGestion: true,

  alEntrar() {
    if (!FormActividad.desde) FormActividad.reiniciar();
  },

  dibujar() {
    const f = FormActividad;
    const dias = diasEntre(f.desde, f.hasta);

    /* ¿Este rango choca con uno ya registrado? */
    const choque = Estado.actividad.find(
      (periodo) =>
        periodo.desde &&
        periodo.hasta &&
        rangosSeSolapan(f.desde, f.hasta, periodo.desde, periodo.hasta)
    );

    return `
      <div class="contenido">

        <div class="encabezado">
          <p class="logo">ACTIVIDAD QUIRÚRGICA</p>
          <h1 class="titulo">Denominadores</h1>
          <p class="subtitulo">
            Registre el volumen quirúrgico del periodo para poder
            calcular las tasas de incidencia.
          </p>
        </div>

        <div class="aviso-privacidad">
          <strong>📊 POR QUÉ IMPORTA</strong>
          Sin este dato no hay tasas, solo conteos.<br><br>
          15 complicaciones en 742 anestesias = 20,2 por cada 1.000.<br>
          Las mismas 15 en 3.000 anestesias = 5,0 por cada 1.000.
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Periodo</h2>

          <div class="fila-botones" style="margin-bottom:14px">
            <button class="boton secundario pequeno"
                    data-atajo="semana" style="flex:1">
              Semana pasada
            </button>
            <button class="boton secundario pequeno"
                    data-atajo="mes" style="flex:1">
              Mes pasado
            </button>
          </div>

          <div class="fila">
            <div>
              <label class="etiqueta" style="margin-top:0" for="a-desde">
                Desde *
              </label>
              <input id="a-desde" class="campo" type="date"
                     data-actividad="desde"
                     max="${hoy()}"
                     value="${esc(f.desde)}" />
            </div>
            <div>
              <label class="etiqueta" style="margin-top:0" for="a-hasta">
                Hasta *
              </label>
              <input id="a-hasta" class="campo" type="date"
                     data-actividad="hasta"
                     max="${hoy()}"
                     value="${esc(f.hasta)}" />
            </div>
          </div>

          <p class="ayuda">
            ${
              dias > 0
                ? esc(rangoLegible(f.desde, f.hasta)) +
                  " · " + dias + " día" + (dias === 1 ? "" : "s")
                : "Revise las fechas: el «hasta» debe ser posterior al «desde»."
            }
          </p>

          ${
            choque
              ? `<div class="caja-bloqueo" style="margin-top:12px">
                   ⚠️ <span class="negrita">Este periodo se cruza con uno
                   ya registrado</span> (${esc(
                     rangoLegible(choque.desde, choque.hasta)
                   )}).
                   <br><br>
                   Si guarda igual, esas cirugías se contarían dos veces
                   y las tasas saldrían más bajas de lo real.
                 </div>`
              : ""
          }
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Volumen del periodo</h2>

          <label class="etiqueta" style="margin-top:0" for="a-programadas">
            Cirugías programadas *
          </label>
          <input id="a-programadas" class="campo" type="number"
                 inputmode="numeric" min="0" step="1"
                 data-actividad="scheduled"
                 placeholder="0" value="${esc(f.scheduled)}" />

          <label class="etiqueta" for="a-realizadas">
            Anestesias realizadas *
          </label>
          <input id="a-realizadas" class="campo" type="number"
                 inputmode="numeric" min="0" step="1"
                 data-actividad="completed"
                 placeholder="0" value="${esc(f.completed)}" />
          <p class="ayuda">
            Este es el denominador de todas las tasas.
            Incluya electivas y urgencias.
          </p>

          <label class="etiqueta" for="a-suspendidas">
            Cirugías suspendidas
          </label>
          <input id="a-suspendidas" class="campo" type="number"
                 inputmode="numeric" min="0" step="1"
                 data-actividad="cancelled"
                 placeholder="0" value="${esc(f.cancelled)}" />

          <label class="etiqueta" for="a-urgencias">
            De las realizadas, ¿cuántas fueron urgencia o emergencia?
          </label>
          <input id="a-urgencias" class="campo" type="number"
                 inputmode="numeric" min="0" step="1"
                 data-actividad="emergency"
                 placeholder="0" value="${esc(f.emergency)}" />
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Motivos de suspensión</h2>
          <p class="ayuda" style="margin-top:0">
            Opcional. La suma no puede superar el total de suspendidas.
          </p>

          ${CANCELLATION_REASONS.map(
            (motivo) => `
            <div class="motivo-fila">
              <span class="motivo-nombre">${esc(motivo)}</span>
              <input class="campo" type="number"
                     inputmode="numeric" min="0" step="1"
                     data-motivo="${esc(motivo)}"
                     placeholder="0"
                     value="${esc(f.reasons[motivo] || "")}" />
            </div>`
          ).join("")}
        </div>

        <button class="boton" data-accion="guardar-actividad">
          ✓ Guardar periodo
        </button>

        <div class="tarjeta mt-15">
          <h2 class="titulo-seccion">
            Periodos registrados (${Estado.actividad.length})
          </h2>

          ${
            Estado.actividad.length === 0
              ? `<p class="vacio">Todavía no hay periodos registrados.</p>`
              : Estado.actividad
                  .map(
                    (item) => `
                    <div class="fila-lista sin-accion">
                      <div>
                        <div class="lista-nombre">
                          ${esc(rangoLegible(item.desde, item.hasta))}
                        </div>
                        <div class="lista-detalle">
                          ${item.completed} anestesias ·
                          ${item.cancelled} suspendidas ·
                          ${item.emergency} urgencias
                        </div>
                        <div class="lista-detalle">
                          Suspensión: ${porcentaje(
                            item.cancelled,
                            item.scheduled
                          )}% · registrado por ${esc(item.createdBy || "—")}
                        </div>
                      </div>
                      ${
                        item._pendiente
                          ? `<span class="insignia g2">SIN ENVIAR</span>`
                          : ""
                      }
                    </div>`
                  )
                  .join("")
          }
        </div>

      </div>`;
  },

  montar() {
    const f = FormActividad;

    $$("[data-actividad]").forEach((campo) => {
      campo.addEventListener("input", () => {
        f[campo.dataset.actividad] = campo.value;

        /* Las fechas cambian el aviso de cruce: se redibuja */
        if (["desde", "hasta"].includes(campo.dataset.actividad)) {
          Router.redibujar();
        }
      });
    });

    $$("[data-motivo]").forEach((campo) => {
      campo.addEventListener("input", () => {
        f.reasons[campo.dataset.motivo] = campo.value;
      });
    });

    $$("[data-atajo]").forEach((boton) => {
      boton.addEventListener("click", () => {
        const rango =
          boton.dataset.atajo === "semana"
            ? semanaAnterior()
            : mesAnterior();

        f.desde = rango.desde;
        f.hasta = rango.hasta;
        Router.redibujar();
      });
    });

    $("[data-accion='guardar-actividad']").addEventListener("click", () =>
      this.guardar()
    );
  },

  async guardar() {
    const f = FormActividad;

    if (!f.desde || !f.hasta) {
      await avisar(
        "Fechas requeridas",
        "Indique desde qué fecha y hasta qué fecha va el periodo."
      );
      return;
    }

    if (f.hasta < f.desde) {
      await avisar(
        "Fechas invertidas",
        "La fecha «hasta» debe ser igual o posterior a la de «desde»."
      );
      return;
    }

    if (f.hasta > hoy()) {
      await avisar(
        "Fecha futura",
        "No se puede registrar actividad de un periodo que aún no terminó."
      );
      return;
    }

    const dias = diasEntre(f.desde, f.hasta);

    if (dias > 400) {
      await avisar(
        "Periodo demasiado largo",
        "Registre periodos de a lo sumo un año. Si necesita varios " +
          "años, registre uno por uno."
      );
      return;
    }

    const programadas = Number(f.scheduled || 0);
    const realizadas = Number(f.completed || 0);
    const suspendidas = Number(f.cancelled || 0);
    const urgencias = Number(f.emergency || 0);

    if (![f.scheduled, f.completed].every(numeroValido)) {
      await avisar(
        "Datos incompletos",
        "Debe indicar las cirugías programadas y las anestesias realizadas."
      );
      return;
    }

    if ([programadas, realizadas, suspendidas, urgencias].some((n) => n < 0)) {
      await avisar(
        "Valores no válidos",
        "Los números no pueden ser negativos."
      );
      return;
    }

    if (programadas > 0 && realizadas + suspendidas > programadas) {
      await avisar(
        "Revise los totales",
        "Realizadas (" + realizadas + ") + suspendidas (" + suspendidas +
          ") no puede superar las programadas (" + programadas + ").\n\n" +
          "Si hubo urgencias no programadas, súmelas a las programadas."
      );
      return;
    }

    if (urgencias > realizadas) {
      await avisar(
        "Revise las urgencias",
        "Las urgencias no pueden superar las anestesias realizadas."
      );
      return;
    }

    const motivos = {};

    Object.keys(f.reasons).forEach((clave) => {
      const valor = Number(f.reasons[clave]) || 0;
      if (valor > 0) motivos[clave] = valor;
    });

    const totalMotivos = Object.values(motivos).reduce(
      (suma, valor) => suma + valor,
      0
    );

    if (totalMotivos > suspendidas) {
      await avisar(
        "Revise las suspensiones",
        "La suma de los motivos (" + totalMotivos +
          ") no puede superar el total de cirugías suspendidas (" +
          suspendidas + ")."
      );
      return;
    }

    /* Aviso de solapamiento: contar dos veces arruina las tasas */
    const choque = Estado.actividad.find(
      (periodo) =>
        periodo.desde &&
        periodo.hasta &&
        rangosSeSolapan(f.desde, f.hasta, periodo.desde, periodo.hasta)
    );

    if (choque) {
      const seguir = await confirmar(
        "Periodos que se cruzan",
        "Ya hay un periodo registrado del " +
          rangoLegible(choque.desde, choque.hasta) +
          ", y se cruza con el que está guardando.\n\n" +
          "Las cirugías de los días repetidos se contarían dos veces " +
          "y las tasas de incidencia saldrían más bajas de lo real.\n\n" +
          "¿Guardar de todos modos?",
        "Guardar igual",
        true
      );

      if (!seguir) return;
    }

    const confirmado = await confirmar(
      "Guardar el periodo",
      rangoLegible(f.desde, f.hasta) + "\n\n" +
        realizadas + " anestesias realizadas\n" +
        programadas + " programadas · " + suspendidas + " suspendidas\n\n" +
        "Quedará registrado como dato cerrado para el análisis.",
      "Guardar"
    );

    if (!confirmado) return;

    const registro = {
      id: crearIdActividad(),
      uid: crearHuellaEnvio(),
      createdAt: new Date().toISOString(),
      createdBy: Estado.usuario.nombre,
      createdByRole: Estado.usuario.rol,
      desde: f.desde,
      hasta: f.hasta,
      dias,
      scheduled: programadas,
      completed: realizadas,
      cancelled: suspendidas,
      emergency: urgencias,
      cancellationReasons: motivos,
      immutable: true,
    };

    if (API.configurada()) {
      try {
        await API.guardarActividad(registro);
        Estado.agregarActividad(registro);
        aviso("Periodo guardado", "exito");
      } catch (error) {
        await Estado.encolar("guardarActividad", { actividad: registro });
        Estado.agregarActividad({ ...registro, _pendiente: true });
        aviso("Guardado aquí — se enviará con señal", "error");
      }
    } else {
      Estado.agregarActividad(registro);
      aviso("Periodo guardado", "exito");
    }

    FormActividad.reiniciar();
    Router.redibujar();
    window.scrollTo({ top: 0, behavior: "smooth" });
  },
};

/* =========================================================
   INCIDENCIAS
   =========================================================
   «De cada 1.000 anestesias hubo 3 laringoespasmos.»
   ========================================================= */

const RangoIncidencias = {
  desde: "",
  hasta: "",
  vista: "COMPLICACION",

  reiniciar() {
    /* Por omisión, los últimos 90 días */
    this.hasta = hoy();
    this.desde = sumarDias(hoy(), -89);
  },
};

Pantallas.INCIDENCIAS = {

  titulo: "Incidencias",
  soloGestion: true,

  alEntrar() {
    if (!RangoIncidencias.desde) RangoIncidencias.reiniciar();
  },

  dibujar() {
    const r = RangoIncidencias;
    const datos = Incidencias.resumen(r.desde, r.hasta);

    const lista =
      r.vista === "COMPLICACION"
        ? datos.porComplicacion
        : datos.porCategoria;

    return `
      <div class="contenido">

        <div class="encabezado">
          <p class="logo">INCIDENCIAS</p>
          <h1 class="titulo">Tasas del periodo</h1>
          <p class="subtitulo">
            Cuántas veces ocurrió cada complicación por cada
            1.000 anestesias realizadas.
          </p>
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Periodo a consultar</h2>

          <div class="grupo-chips" data-chips="atajo-rango"
               style="margin-bottom:14px">
            <button type="button" class="chip" data-valor="30">
              Últimos 30 días
            </button>
            <button type="button" class="chip" data-valor="90">
              Últimos 90 días
            </button>
            <button type="button" class="chip" data-valor="365">
              Último año
            </button>
            <button type="button" class="chip" data-valor="todo">
              Todo
            </button>
          </div>

          <div class="fila">
            <div>
              <label class="etiqueta" style="margin-top:0" for="i-desde">
                Desde
              </label>
              <input id="i-desde" class="campo" type="date"
                     data-rango="desde" value="${esc(r.desde)}" />
            </div>
            <div>
              <label class="etiqueta" style="margin-top:0" for="i-hasta">
                Hasta
              </label>
              <input id="i-hasta" class="campo" type="date"
                     data-rango="hasta" max="${hoy()}"
                     value="${esc(r.hasta)}" />
            </div>
          </div>

          <p class="ayuda">
            ${esc(rangoLegible(r.desde, r.hasta))} ·
            ${datos.dias} días
          </p>
        </div>

        ${this.dibujarDenominador(datos)}

        ${
          datos.anestesias === 0
            ? ""
            : `
          ${this.dibujarTitular(datos)}

          <div class="fila-metricas">
            <div class="metrica">
              <div class="metrica-numero">${datos.eventos}</div>
              <div class="metrica-etiqueta">Eventos en el periodo</div>
            </div>
            <div class="metrica">
              <div class="metrica-numero">
                ${tasaLegible(datos.tasaGlobal)}
              </div>
              <div class="metrica-etiqueta">Eventos por 1.000</div>
            </div>
          </div>

          <div class="fila-metricas">
            <div class="metrica">
              <div class="metrica-numero">${datos.graves}</div>
              <div class="metrica-etiqueta">Graves (gravedad 3-5)</div>
            </div>
            <div class="metrica">
              <div class="metrica-numero">
                ${tasaLegible(datos.tasaGraves)}
              </div>
              <div class="metrica-etiqueta">Graves por 1.000</div>
            </div>
          </div>`
        }

        <div class="tarjeta">
          <h2 class="titulo-seccion">Detalle</h2>

          ${dibujarChips(
            ["Por complicación", "Por categoría"],
            r.vista === "COMPLICACION"
              ? "Por complicación"
              : "Por categoría",
            "vista-incidencia"
          )}

          <p class="ayuda">
            ${
              r.vista === "COMPLICACION"
                ? "Complicación específica: laringoespasmo, hipotensión…"
                : "Agrupado por sistema: respiratoria, cardiovascular…"
            }
          </p>

          <div class="separador"></div>

          ${
            lista.length === 0
              ? `<p class="vacio">
                   No hay eventos registrados en este periodo.
                 </p>`
              : lista
                  .map((item) => this.dibujarLinea(item, datos))
                  .join("")
          }
        </div>

        ${
          lista.some((item) => !item.estable)
            ? `<div class="caja-bloqueo">
                 <span class="negrita">Sobre las cifras marcadas ⚠︎</span><br>
                 Con menos de 5 casos, la tasa por mil salta mucho de un
                 periodo a otro. Sirve para describir lo que pasó, pero
                 todavía no para afirmar que hay una tendencia.
               </div>`
            : ""
        }

        <div class="tarjeta">
          <h2 class="titulo-seccion">Llevarse los datos</h2>
          <p class="ayuda" style="margin-top:0">
            El informe reúne todas las estadísticas y se guarda en PDF.
            El CSV trae la tabla de complicaciones para Excel.
          </p>
          <button class="boton" data-accion="informe-de-aqui">
            📄 Generar informe en PDF
          </button>
          <button class="boton secundario"
                  data-accion="exportar-incidencias">
            📊 Descargar CSV de esta tabla
          </button>
        </div>

      </div>`;
  },

  /* -------------------------------------------------------
     TITULAR
     La frase que se puede leer en voz alta en una sesión
     del servicio, con lo más frecuente del periodo.
     ------------------------------------------------------- */

  dibujarTitular(datos) {
    const primera = datos.porComplicacion[0];
    if (!primera) return "";

    const segunda = datos.porComplicacion[1];

    return `
      <div class="titular">
        <p class="titular-etiqueta">Lo más frecuente del periodo</p>

        <p class="titular-frase">
          ${esc(Incidencias.frase(primera, datos.anestesias))}
        </p>

        ${
          segunda
            ? `<p class="titular-segunda">
                 Le sigue: ${esc(
                   Incidencias.frase(segunda, datos.anestesias)
                 )}
               </p>`
            : ""
        }

        ${
          !primera.estable
            ? `<p class="titular-nota">
                 ⚠︎ Con menos de 5 casos, esta cifra todavía no es
                 estable: sirve para describir, no para concluir.
               </p>`
            : ""
        }
      </div>`;
  },

  /* -------------------------------------------------------
     TARJETA DEL DENOMINADOR
     Siempre visible: es lo que da sentido a las tasas.
     ------------------------------------------------------- */

  dibujarDenominador(datos) {
    if (datos.anestesias === 0) {
      return `
        <div class="aviso-privacidad">
          <strong>⚠️ SIN DENOMINADOR PARA ESTE PERIODO</strong>
          No hay ningún periodo de actividad quirúrgica que quepa
          entero dentro de estas fechas, así que no se pueden
          calcular tasas.
          ${
            datos.parciales.length
              ? "<br><br>Hay " + datos.parciales.length +
                " periodo(s) que se cruzan parcialmente con el rango. " +
                "No se cuentan porque no se sabe cuántas de sus " +
                "cirugías cayeron dentro."
              : ""
          }
          <br><br>
          Vaya a «Actividad quirúrgica» y registre el volumen del
          periodo, o amplíe las fechas de la consulta.
        </div>`;
    }

    return `
      <div class="tarjeta">
        <h2 class="titulo-seccion">Denominador</h2>

        <div class="barra-encabezado" style="margin-bottom:10px">
          <span class="texto-apagado">Anestesias realizadas</span>
          <span class="negrita">${milesLegible(datos.anestesias)}</span>
        </div>

        <div class="barra-encabezado" style="margin-bottom:10px">
          <span class="texto-apagado">Programadas</span>
          <span class="negrita">${milesLegible(datos.programadas)}</span>
        </div>

        <div class="barra-encabezado" style="margin-bottom:10px">
          <span class="texto-apagado">Suspendidas</span>
          <span class="negrita">
            ${milesLegible(datos.suspendidas)}
            (${tasaLegible(datos.tasaSuspension)}%)
          </span>
        </div>

        <div class="barra-encabezado">
          <span class="texto-apagado">Urgencias</span>
          <span class="negrita">${milesLegible(datos.urgencias)}</span>
        </div>

        <p class="ayuda">
          Sumado de ${datos.periodos.length} periodo(s) registrado(s)
          que caen enteros dentro de estas fechas.
          ${
            datos.parciales.length
              ? " Se dejaron fuera " + datos.parciales.length +
                " periodo(s) que quedan partidos por el rango."
              : ""
          }
        </p>
      </div>`;
  },

  /* -------------------------------------------------------
     UNA LÍNEA DE INCIDENCIA
     Muestra siempre casos, denominador y tasa juntos.
     ------------------------------------------------------- */

  dibujarLinea(item, datos) {
    /*
      Un mismo evento puede traer varias complicaciones, así que la
      suma de casos puede superar el total de eventos. Se recorta
      al 100% para que la barra no se salga de su caja.
    */
    const proporcion =
      datos.eventos > 0
        ? Math.min(100, (item.casos / datos.eventos) * 100)
        : 0;

    return `
      <div class="barra-item">
        <div class="barra-encabezado">
          <span class="barra-nombre">
            ${item.icono ? item.icono + " " : ""}${esc(item.nombre)}
          </span>
          <span class="barra-valor">
            ${
              datos.anestesias
                ? tasaLegible(item.tasa) + " ‰"
                : item.casos + " casos"
            }
          </span>
        </div>

        <div class="barra-fondo">
          <div class="barra-relleno${
            item.graves > 0 ? " grave" : ""
          }" style="width:${proporcion.toFixed(1)}%"></div>
        </div>

        <p class="ayuda" style="margin-top:5px">
          ${item.casos} caso${item.casos === 1 ? "" : "s"}
          ${
            datos.anestesias
              ? " en " + milesLegible(datos.anestesias) + " anestesias"
              : ""
          }
          ${
            item.categoria && item.categoria !== item.nombre
              ? " · " + esc(item.categoria)
              : ""
          }
          ${
            item.graves
              ? " · <span class=\"texto-peligro\">" +
                item.graves + " grave(s)</span>"
              : ""
          }
          ${
            !item.estable && datos.anestesias
              ? " · <span class=\"texto-apagado\">⚠︎ cifra poco estable</span>"
              : ""
          }
        </p>
      </div>`;
  },

  montar() {
    const r = RangoIncidencias;

    $$("[data-rango]").forEach((campo) => {
      campo.addEventListener("change", () => {
        r[campo.dataset.rango] = campo.value;
        Router.redibujar();
      });
    });

    $("[data-chips='atajo-rango']").addEventListener("click", (evento) => {
      const chip = evento.target.closest(".chip");
      if (!chip) return;

      if (chip.dataset.valor === "todo") {
        const fechas = Estado.eventos
          .map((item) => item.eventDate)
          .concat(Estado.actividad.map((item) => item.desde))
          .filter(Boolean)
          .sort();

        r.desde = fechas[0] || sumarDias(hoy(), -365);
        r.hasta = hoy();
      } else {
        r.hasta = hoy();
        r.desde = sumarDias(hoy(), -(Number(chip.dataset.valor) - 1));
      }

      Router.redibujar();
    });

    $("[data-chips='vista-incidencia']").addEventListener(
      "click",
      (evento) => {
        const chip = evento.target.closest(".chip");
        if (!chip) return;

        r.vista =
          chip.dataset.valor === "Por categoría"
            ? "CATEGORIA"
            : "COMPLICACION";

        Router.redibujar();
      }
    );

    /* Lleva el mismo rango al informe, para no reescribirlo */
    $("[data-accion='informe-de-aqui']").addEventListener("click", () => {
      Informe.desde = r.desde;
      Informe.hasta = r.hasta;
      Router.ir("INFORME");
    });

    $("[data-accion='exportar-incidencias']").addEventListener(
      "click",
      async () => {
        const datos = Incidencias.resumen(r.desde, r.hasta);

        if (datos.porComplicacion.length === 0) {
          await avisar(
            "Sin datos",
            "No hay eventos registrados en este periodo."
          );
          return;
        }

        descargarCSV(
          Incidencias.csv(datos),
          "incidencias-" + r.desde + "-a-" + r.hasta + ".csv"
        );

        aviso("Archivo descargado", "exito");
      }
    );
  },
};

/* =========================================================
   DASHBOARD
   ========================================================= */

Pantallas.DASHBOARD = {

  titulo: "Dashboard",
  soloGestion: true,

  dibujar() {
    const eventos = Estado.eventos;
    const actividad = Estado.actividad;

    const sumar = (campo) =>
      actividad.reduce(
        (suma, item) => suma + Number(item[campo] || 0),
        0
      );

    const totalAnestesias = sumar("completed");
    const totalProgramadas = sumar("scheduled");
    const totalSuspendidas = sumar("cancelled");
    const totalUrgencias = sumar("emergency");

    const tasa = eventosPorMil(eventos.length, totalAnestesias);
    const tasaSuspension = porcentaje(totalSuspendidas, totalProgramadas);

    /* Distribución de gravedad */
    const gravedad = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    eventos.forEach((evento) => {
      const nivel = Number(evento.severity);
      if (gravedad[nivel] !== undefined) gravedad[nivel]++;
    });

    const graves = gravedad[3] + gravedad[4] + gravedad[5];

    /* Complicaciones más frecuentes, con su tasa */
    const porComplicacion = {};

    eventos.forEach((evento) => {
      (evento.complications || []).forEach((complicacion) => {
        porComplicacion[complicacion.name] =
          (porComplicacion[complicacion.name] || 0) + 1;
      });
    });

    const topComplicaciones = Object.entries(porComplicacion)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    /* Motivos de suspensión acumulados */
    const motivos = {};

    actividad.forEach((item) => {
      Object.entries(item.cancellationReasons || {}).forEach(
        ([motivo, cantidad]) => {
          motivos[motivo] = (motivos[motivo] || 0) + Number(cantidad);
        }
      );
    });

    const topMotivos = Object.entries(motivos)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const maxMotivo = topMotivos.length ? topMotivos[0][1] : 0;

    /* Rango cubierto por los periodos registrados */
    const fechas = actividad
      .map((item) => item.desde)
      .concat(actividad.map((item) => item.hasta))
      .filter(Boolean)
      .sort();

    return `
      <div class="contenido">

        <div class="encabezado">
          <p class="logo">DASHBOARD</p>
          <h1 class="titulo">Seguridad anestésica</h1>
          <p class="subtitulo">
            Acumulado de todo lo registrado${
              fechas.length
                ? " · " +
                  esc(
                    rangoLegible(fechas[0], fechas[fechas.length - 1])
                  )
                : ""
            }
          </p>
        </div>

        ${
          totalAnestesias === 0
            ? `<div class="aviso-privacidad">
                 <strong>⚠️ FALTAN DENOMINADORES</strong>
                 Todavía no ha registrado actividad quirúrgica, así que
                 no se pueden calcular tasas. Vaya a «Actividad
                 quirúrgica» y registre al menos un periodo.
               </div>`
            : ""
        }

        <div class="fila-metricas">
          <div class="metrica">
            <div class="metrica-numero">${totalAnestesias}</div>
            <div class="metrica-etiqueta">Anestesias realizadas</div>
          </div>
          <div class="metrica">
            <div class="metrica-numero">${eventos.length}</div>
            <div class="metrica-etiqueta">Eventos registrados</div>
          </div>
        </div>

        <div class="fila-metricas">
          <div class="metrica">
            <div class="metrica-numero">${tasa}</div>
            <div class="metrica-etiqueta">Eventos por 1.000 anestesias</div>
          </div>
          <div class="metrica">
            <div class="metrica-numero">${graves}</div>
            <div class="metrica-etiqueta">Eventos graves (3-5)</div>
          </div>
        </div>

        <div class="fila-metricas">
          <div class="metrica">
            <div class="metrica-numero">${tasaSuspension}%</div>
            <div class="metrica-etiqueta">Tasa de suspensión</div>
          </div>
          <div class="metrica">
            <div class="metrica-numero">${totalUrgencias}</div>
            <div class="metrica-etiqueta">Cirugías de urgencia</div>
          </div>
        </div>

        <button class="boton" data-ir="INCIDENCIAS">
          🔍 Ver incidencias por periodo
        </button>

        <div class="tarjeta mt-15">
          <h2 class="titulo-seccion">Distribución por gravedad</h2>

          ${
            eventos.length === 0
              ? `<p class="vacio">Sin eventos registrados.</p>`
              : Object.keys(SEVERITY_LABELS)
                  .map((nivel) =>
                    dibujarBarra(
                      nivel + " · " + SEVERITY_LABELS[nivel],
                      gravedad[nivel],
                      eventos.length,
                      Number(nivel) >= 4
                        ? "grave"
                        : Number(nivel) >= 2
                        ? "moderada"
                        : ""
                    )
                  )
                  .join("")
          }
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Complicaciones más frecuentes</h2>

          ${
            topComplicaciones.length === 0
              ? `<p class="vacio">Sin datos suficientes.</p>`
              : topComplicaciones
                  .map(
                    ([nombre, casos]) => `
                    <div class="barra-item">
                      <div class="barra-encabezado">
                        <span class="barra-nombre">${esc(nombre)}</span>
                        <span class="barra-valor">
                          ${
                            totalAnestesias
                              ? eventosPorMil(casos, totalAnestesias) + " ‰"
                              : casos
                          }
                        </span>
                      </div>
                      <div class="barra-fondo">
                        <div class="barra-relleno" style="width:${(
                          (casos / topComplicaciones[0][1]) *
                          100
                        ).toFixed(1)}%"></div>
                      </div>
                      <p class="ayuda" style="margin-top:5px">
                        ${casos} caso${casos === 1 ? "" : "s"}${
                      totalAnestesias
                        ? " en " + totalAnestesias + " anestesias"
                        : ""
                    }
                      </p>
                    </div>`
                  )
                  .join("")
          }
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Motivos de suspensión</h2>

          ${
            topMotivos.length === 0
              ? `<p class="vacio">
                   Sin motivos de suspensión registrados.
                 </p>`
              : topMotivos
                  .map(([nombre, cantidad]) =>
                    dibujarBarra(nombre, cantidad, maxMotivo, "moderada")
                  )
                  .join("")
          }
        </div>

        <div class="caja-bloqueo">
          Las tasas se calculan sobre el total de anestesias realizadas
          registradas en «Actividad quirúrgica». Si faltan periodos por
          registrar, las tasas aparecerán más altas de lo real.
        </div>

      </div>`;
  },
};

/* =========================================================
   ANÁLISIS DE DATOS
   ========================================================= */

const FiltrosAnalisis = {
  gravedad: "TODAS",
  especialidad: "TODAS",
  tipo: "TODOS",
};

Pantallas.ANALISIS = {

  titulo: "Análisis de datos",
  soloGestion: true,

  filtrar() {
    return Estado.eventos.filter((evento) => {
      const okGravedad =
        FiltrosAnalisis.gravedad === "TODAS" ||
        String(evento.severity) === FiltrosAnalisis.gravedad;

      const okEspecialidad =
        FiltrosAnalisis.especialidad === "TODAS" ||
        evento.specialty === FiltrosAnalisis.especialidad;

      const okTipo =
        FiltrosAnalisis.tipo === "TODOS" ||
        EVENT_TYPE_LABELS[evento.eventType] === FiltrosAnalisis.tipo;

      return okGravedad && okEspecialidad && okTipo;
    });
  },

  dibujar() {
    const filtrados = this.filtrar();

    const denominador = Estado.actividad.reduce(
      (suma, item) => suma + Number(item.completed || 0),
      0
    );

    const agrupar = (obtener) => {
      const conteo = {};

      filtrados.forEach((evento) => {
        const valores = obtener(evento);

        (Array.isArray(valores) ? valores : [valores])
          .filter(Boolean)
          .forEach((valor) => {
            conteo[valor] = (conteo[valor] || 0) + 1;
          });
      });

      return Object.entries(conteo).sort((a, b) => b[1] - a[1]);
    };

    const porEspecialidad = agrupar((evento) => evento.specialty);
    const porTecnica = agrupar((evento) => evento.anesthesiaTechniques);
    const porFase = agrupar((evento) => evento.phase);
    const porUbicacion = agrupar((evento) => evento.location);

    const prevenibles = filtrados.filter((evento) =>
      ["Sí", "Probablemente sí"].includes(evento.preventability)
    ).length;

    const opcionesEspecialidad = [
      "TODAS",
      ...Array.from(
        new Set(Estado.eventos.map((evento) => evento.specialty))
      ).sort(),
    ];

    const bloque = (titulo, lista) => `
      <div class="tarjeta">
        <h2 class="titulo-seccion">${esc(titulo)}</h2>
        ${
          lista.length === 0
            ? `<p class="vacio">Sin datos con estos filtros.</p>`
            : lista
                .map(([nombre, cantidad]) =>
                  dibujarBarra(nombre, cantidad, lista[0][1])
                )
                .join("")
        }
      </div>`;

    return `
      <div class="contenido">

        <div class="encabezado">
          <p class="logo">ANÁLISIS</p>
          <h1 class="titulo">Análisis de datos</h1>
          <p class="subtitulo">
            Dónde y cuándo se concentran los eventos.
          </p>
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Filtros</h2>

          <label class="etiqueta" style="margin-top:0">Gravedad</label>
          ${dibujarChips(
            ["TODAS", "0", "1", "2", "3", "4", "5"],
            FiltrosAnalisis.gravedad,
            "f-gravedad"
          )}

          <label class="etiqueta">Tipo de evento</label>
          ${dibujarChips(
            ["TODOS", ...EVENT_TYPES.map((t) => EVENT_TYPE_LABELS[t])],
            FiltrosAnalisis.tipo,
            "f-tipo"
          )}

          <label class="etiqueta">Especialidad</label>
          ${dibujarChips(
            opcionesEspecialidad,
            FiltrosAnalisis.especialidad,
            "f-especialidad"
          )}
        </div>

        <div class="fila-metricas">
          <div class="metrica">
            <div class="metrica-numero">${filtrados.length}</div>
            <div class="metrica-etiqueta">Eventos filtrados</div>
          </div>
          <div class="metrica">
            <div class="metrica-numero">
              ${eventosPorMil(filtrados.length, denominador)}
            </div>
            <div class="metrica-etiqueta">Por 1.000 anestesias</div>
          </div>
        </div>

        <div class="fila-metricas">
          <div class="metrica">
            <div class="metrica-numero">${prevenibles}</div>
            <div class="metrica-etiqueta">Considerados prevenibles</div>
          </div>
          <div class="metrica">
            <div class="metrica-numero">
              ${porcentaje(prevenibles, filtrados.length)}%
            </div>
            <div class="metrica-etiqueta">Del total filtrado</div>
          </div>
        </div>

        ${bloque("Eventos por especialidad", porEspecialidad)}
        ${bloque("Eventos por técnica anestésica", porTecnica)}
        ${bloque("Eventos por fase anestésica", porFase)}
        ${bloque("Eventos por ubicación", porUbicacion)}

        <div class="tarjeta">
          <h2 class="titulo-seccion">Exportar lo filtrado</h2>
          <p class="ayuda" style="margin-top:0">
            Descarga un CSV con los ${filtrados.length} eventos
            que está viendo.
          </p>
          <button class="boton" data-accion="exportar-filtrado">
            📤 Descargar CSV filtrado
          </button>
        </div>

      </div>`;
  },

  montar() {
    const grupos = {
      "f-gravedad": "gravedad",
      "f-especialidad": "especialidad",
      "f-tipo": "tipo",
    };

    Object.entries(grupos).forEach(([selector, propiedad]) => {
      const contenedor = $(`[data-chips='${selector}']`);
      if (!contenedor) return;

      contenedor.addEventListener("click", (evento) => {
        const chip = evento.target.closest(".chip");
        if (!chip) return;

        FiltrosAnalisis[propiedad] = chip.dataset.valor;
        Router.redibujar();
      });
    });

    $("[data-accion='exportar-filtrado']").addEventListener(
      "click",
      async () => {
        const filtrados = this.filtrar();

        if (filtrados.length === 0) {
          await avisar(
            "Sin datos",
            "No hay eventos que coincidan con los filtros."
          );
          return;
        }

        descargarCSV(
          crearCSVEventos(filtrados),
          "eventos-filtrados-" + hoy() + ".csv"
        );

        aviso("Archivo descargado", "exito");
      }
    );
  },
};

/* =========================================================
   USUARIOS Y PERMISOS
   ========================================================= */

const FormUsuario = {
  abierto: false,
  nombre: "",
  correo: "",
  rol: ROLES.ANESTESIOLOGO,

  limpiar() {
    this.abierto = false;
    this.nombre = "";
    this.correo = "";
    this.rol = ROLES.ANESTESIOLOGO;
  },
};

Pantallas.USUARIOS = {

  titulo: "Usuarios y permisos",
  soloGestion: true,

  /*
    La pantalla se dibuja de inmediato con la última lista
    conocida, y la lista fresca llega después. Google tarda
    unos segundos y no tiene sentido mirar una pantalla en
    blanco mientras tanto.
  */
  async alCargar() {
    if (!API.configurada()) return;

    Estado.usuarios = await API.listarUsuarios();
    Estado.guardarLocal();
  },

  /*
    Las versiones nuevas del script devuelven la lista ya
    actualizada dentro de la misma respuesta, y así se ahorra
    un viaje de un par de segundos. Si el script todavía es de
    una versión anterior, se pide aparte.
  */
  async refrescarLista(respuesta) {
    if (respuesta && respuesta.usuarios) {
      Estado.usuarios = respuesta.usuarios;
    } else {
      Estado.usuarios = await API.listarUsuarios();
    }

    Estado.guardarLocal();
  },

  dibujar() {
    const f = FormUsuario;

    return `
      <div class="contenido">

        <div class="encabezado">
          <p class="logo">USUARIOS</p>
          <h1 class="titulo">Accesos del servicio</h1>
          <p class="subtitulo">
            Cada persona entra con su correo y una contraseña
            que solo ella conoce.
          </p>
        </div>

        ${
          !API.configurada()
            ? `<div class="aviso-privacidad">
                 <strong>⚙️ MODO DE PRUEBA</strong>
                 Sin conexión a Google no hay usuarios reales que
                 administrar.
               </div>`
            : `
          <button class="boton" data-accion="alternar-crear">
            ${f.abierto ? "Cancelar" : "＋ Crear usuario"}
          </button>

          ${f.abierto ? this.dibujarFormulario(f) : ""}

          <div class="tarjeta mt-15">
            <h2 class="titulo-seccion">
              Usuarios registrados (${Estado.usuarios.length})
            </h2>

            ${
              Estado.usuarios.length === 0
                ? `<p class="vacio">Todavía no hay usuarios creados.</p>`
                : Estado.usuarios
                    .map((usuario) => this.dibujarUsuario(usuario))
                    .join("")
            }
          </div>`
        }

        <div class="caja-bloqueo">
          <span class="negrita">Cómo funcionan los accesos</span><br>
          Al crear un usuario, el sistema genera una clave temporal
          que usted le entrega. Vence en 72 horas y la persona está
          obligada a cambiarla al entrar.
          <br><br>
          Después, nadie puede ver esa contraseña: en la hoja solo
          queda una huella cifrada. Si alguien la olvida, use
          «Restablecer contraseña».
        </div>

        <div class="caja-bloqueo">
          Administrador, Jefatura clínica y Jefatura administrativa
          tienen el mismo nivel de acceso.
          Anestesiólogo, Residente y Recuperación solo ven
          sus propios reportes.
        </div>

      </div>`;
  },

  dibujarFormulario(f) {
    return `
      <div class="tarjeta mt-15">
        <h2 class="titulo-seccion">Nuevo usuario</h2>

        <label class="etiqueta" style="margin-top:0" for="u-nombre">
          Nombre completo *
        </label>
        <input id="u-nombre" class="campo" type="text"
               data-usuario="nombre"
               placeholder="Ejemplo: Dr. Luis Vargas"
               value="${esc(f.nombre)}" />
        <p class="ayuda">
          Con este nombre quedarán firmados sus reportes.
        </p>

        <label class="etiqueta" for="u-correo">
          Correo electrónico *
        </label>
        <input id="u-correo" class="campo" type="email"
               data-usuario="correo"
               autocapitalize="none" spellcheck="false"
               placeholder="luis.vargas@ejemplo.com"
               value="${esc(f.correo)}" />
        <p class="ayuda">
          Es lo que escribirá para entrar. No se le envía ningún correo.
        </p>

        <label class="etiqueta">Rol</label>
        ${dibujarChips(
          Object.values(ROLES).map((rol) => ROLE_NAMES[rol]),
          ROLE_NAMES[f.rol],
          "u-rol"
        )}

        <button class="boton mt-15" data-accion="crear-usuario">
          ✓ Crear y generar clave temporal
        </button>
      </div>`;
  },

  dibujarUsuario(usuario) {
    const activo = usuario.activo !== false;
    const sinReportes = (usuario.reportes || 0) === 0;
    const esYo = usuario.correo === Estado.usuario.correo;

    return `
      <div class="fila-lista sin-accion" style="display:block">
        <div class="lista-nombre">
          ${esc(usuario.nombre)}
          ${esYo ? ' <span class="insignia g1">USTED</span>' : ""}
        </div>

        <div class="lista-detalle">${esc(usuario.correo)}</div>
        <div class="lista-detalle">
          ${esc(ROLE_NAMES[usuario.rol] || usuario.rol)} ·
          ${usuario.reportes || 0} reporte(s)
        </div>

        <div style="margin-top:8px">
          <span class="insignia ${activo ? "g0" : "g4"}">
            ${activo ? "ACTIVO" : "DESACTIVADO"}
          </span>
          ${
            usuario.debeCambiar
              ? `<span class="insignia g2" style="margin-left:5px">
                   CLAVE TEMPORAL SIN USAR
                 </span>`
              : ""
          }
          ${
            usuario.ultimoIngreso
              ? `<span class="lista-detalle" style="margin-left:5px">
                   Último ingreso: ${esc(
                     fechaLegible(usuario.ultimoIngreso)
                   )}
                 </span>`
              : ""
          }
        </div>

        ${
          esYo
            ? ""
            : `
        <div class="fila-botones" style="margin-top:12px;flex-wrap:wrap">
          <button class="boton secundario pequeno"
                  data-restablecer="${esc(usuario.id)}">
            🔑 Restablecer clave
          </button>

          <button class="boton ${activo ? "peligro" : "secundario"} pequeno"
                  data-alternar="${esc(usuario.id)}">
            ${activo ? "Desactivar" : "Activar"}
          </button>

          ${
            sinReportes
              ? `<button class="boton peligro pequeno"
                         data-eliminar="${esc(usuario.id)}">
                   Eliminar
                 </button>`
              : ""
          }
        </div>

        ${
          sinReportes
            ? ""
            : `<p class="ayuda">
                 No se puede eliminar: tiene reportes registrados y
                 quedarían sin responsable identificable.
               </p>`
        }`
        }
      </div>`;
  },

  montar() {
    const f = FormUsuario;

    const alternar = $("[data-accion='alternar-crear']");
    if (alternar) {
      alternar.addEventListener("click", () => {
        f.abierto = !f.abierto;
        Router.redibujar();
      });
    }

    $$("[data-usuario]").forEach((campo) => {
      campo.addEventListener("input", () => {
        f[campo.dataset.usuario] = campo.value;
      });
    });

    const grupoRol = $("[data-chips='u-rol']");
    if (grupoRol) {
      grupoRol.addEventListener("click", (evento) => {
        const chip = evento.target.closest(".chip");
        if (!chip) return;

        f.rol =
          Object.keys(ROLE_NAMES).find(
            (clave) => ROLE_NAMES[clave] === chip.dataset.valor
          ) || ROLES.ANESTESIOLOGO;

        $$(".chip", grupoRol).forEach((otro) => {
          otro.classList.toggle(
            "activo",
            otro.dataset.valor === chip.dataset.valor
          );
        });
      });
    }

    const crear = $("[data-accion='crear-usuario']");
    if (crear) crear.addEventListener("click", () => this.crear());

    $$("[data-alternar]").forEach((boton) => {
      boton.addEventListener("click", () =>
        this.alternarEstado(boton.dataset.alternar)
      );
    });

    $$("[data-restablecer]").forEach((boton) => {
      boton.addEventListener("click", () =>
        this.restablecer(boton.dataset.restablecer)
      );
    });

    $$("[data-eliminar]").forEach((boton) => {
      boton.addEventListener("click", () =>
        this.eliminar(boton.dataset.eliminar)
      );
    });
  },

  async crear() {
    const f = FormUsuario;

    if (!f.nombre.trim()) {
      await avisar("Nombre requerido", "Escriba el nombre de la persona.");
      return;
    }

    const correo = f.correo.trim().toLowerCase();

    if (correo.indexOf("@") < 1 || correo.indexOf(".") < 0) {
      await avisar(
        "Correo no válido",
        "Escriba un correo electrónico completo."
      );
      return;
    }

    const boton = $("[data-accion='crear-usuario']");
    boton.disabled = true;
    boton.textContent = "Creando…";

    try {
      const datos = await API.crearUsuario({
        nombre: f.nombre.trim(),
        correo,
        rol: f.rol,
      });

      await this.refrescarLista(datos);

      const nombre = f.nombre.trim();
      const rol = ROLE_NAMES[f.rol];

      FormUsuario.limpiar();
      Router.redibujar();

      await this.mostrarClave(
        "✓ Usuario creado",
        nombre,
        correo,
        datos.claveTemporal,
        datos.horasValida,
        rol
      );

    } catch (error) {
      boton.disabled = false;
      boton.textContent = "✓ Crear y generar clave temporal";
      await avisar("No se pudo crear", explicarError(error));
    }
  },

  /*
    La clave temporal se muestra una sola vez. Después ya no
    existe en ningún lado, solo su huella.
  */
  async mostrarClave(titulo, nombre, correo, clave, horas, rol) {
    await avisar(
      titulo,
      nombre +
        (rol ? "\n" + rol : "") +
        "\n\n" +
        "Correo: " + correo + "\n" +
        "Clave temporal: " + clave + "\n\n" +
        "Anótela o cópiela AHORA: esta es la única vez que se muestra.\n\n" +
        "Vence en " + horas + " horas. Al entrar, la persona tendrá " +
        "que crear su propia contraseña.\n\n" +
        "Entréguesela en privado, no en un grupo."
    );
  },

  async restablecer(id) {
    const usuario = Estado.usuarios.find((item) => item.id === id);
    if (!usuario) return;

    const seguir = await confirmar(
      "Restablecer contraseña",
      "Se generará una clave temporal nueva para " +
        usuario.nombre + ".\n\n" +
        "Su contraseña actual dejará de funcionar de inmediato.",
      "Generar clave"
    );

    if (!seguir) return;

    try {
      const datos = await API.restablecerClave(id);

      await this.refrescarLista(datos);
      Router.redibujar();

      await this.mostrarClave(
        "🔑 Contraseña restablecida",
        datos.nombre,
        datos.correo,
        datos.claveTemporal,
        datos.horasValida
      );

    } catch (error) {
      await avisar("No se pudo restablecer", explicarError(error));
    }
  },

  async alternarEstado(id) {
    const usuario = Estado.usuarios.find((item) => item.id === id);
    if (!usuario) return;

    const activar = usuario.activo === false;

    const confirmado = await confirmar(
      activar ? "Activar acceso" : "Desactivar acceso",
      activar
        ? usuario.nombre + " podrá volver a ingresar con su contraseña."
        : usuario.nombre + " no podrá ingresar más.\n\n" +
            "Sus " + (usuario.reportes || 0) + " reporte(s) se conservan " +
            "intactos, con su nombre.",
      activar ? "Activar" : "Desactivar",
      !activar
    );

    if (!confirmado) return;

    try {
      const datos = await API.cambiarEstadoUsuario(id, activar);

      await this.refrescarLista(datos);
      Router.redibujar();

      aviso(activar ? "Acceso activado" : "Acceso desactivado", "exito");

    } catch (error) {
      await avisar("No se pudo cambiar", explicarError(error));
    }
  },

  async eliminar(id) {
    const usuario = Estado.usuarios.find((item) => item.id === id);
    if (!usuario) return;

    const confirmado = await confirmar(
      "Eliminar usuario",
      "Se borrará definitivamente a " + usuario.nombre + ".\n\n" +
        "Esta persona no tiene reportes registrados, así que no se " +
        "pierde ninguna trazabilidad.\n\n" +
        "La acción no se puede deshacer.",
      "Eliminar",
      true
    );

    if (!confirmado) return;

    try {
      const datos = await API.eliminarUsuario(id);

      await this.refrescarLista(datos);
      Router.redibujar();

      aviso("Usuario eliminado", "exito");

    } catch (error) {
      await avisar("No se pudo eliminar", explicarError(error));
    }
  },
};

/* =========================================================
   EXPORTACIÓN
   ========================================================= */

const Exportacion = { tipo: "EVENTOS" };

Pantallas.EXPORTAR = {

  titulo: "Exportar datos",
  soloGestion: true,

  dibujar() {
    const cuantos = {
      EVENTOS: Estado.eventos.length,
      ACTIVIDAD: Estado.actividad.length,
    };

    return `
      <div class="contenido">

        <div class="encabezado">
          <p class="logo">EXPORTACIÓN</p>
          <h1 class="titulo">Extraer datos</h1>
          <p class="subtitulo">
            Descargue la información para analizarla en Excel,
            SPSS, R o Jamovi.
          </p>
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">¿Qué desea exportar?</h2>

          ${dibujarChips(
            ["EVENTOS", "ACTIVIDAD"],
            Exportacion.tipo,
            "tipo-export"
          )}

          <p class="ayuda">
            ${
              Exportacion.tipo === "EVENTOS"
                ? cuantos.EVENTOS +
                  " evento(s), un renglón por reporte con las 29 columnas."
                : cuantos.ACTIVIDAD +
                  " periodo(s) de actividad quirúrgica."
            }
          </p>

          <button class="boton mt-15" data-accion="descargar">
            📤 Descargar CSV
          </button>
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Tasas de incidencia</h2>
          <p class="ayuda" style="margin-top:0">
            Para exportar las tasas por complicación de un periodo
            concreto, use la pantalla de incidencias.
          </p>
          <button class="boton secundario" data-ir="INCIDENCIAS">
            🔍 Ir a incidencias
          </button>
        </div>

        ${
          API.configurada()
            ? `<div class="tarjeta">
                 <h2 class="titulo-seccion">Hoja de cálculo</h2>
                 <p class="mb-0" style="line-height:1.6">
                   Todos los datos están siempre disponibles en la hoja
                   de cálculo de Google del estudio, que se actualiza
                   sola con cada reporte.
                 </p>
               </div>`
            : ""
        }

        <div class="tarjeta">
          <h2 class="titulo-seccion">Privacidad</h2>
          <p class="mb-0 texto-apagado" style="line-height:1.6">
            La exportación institucional debe excluir identificadores
            directos del paciente.
            <br><br>
            Para análisis se recomienda trabajar con el identificador
            interno del evento y las iniciales únicamente.
            <br><br>
            El archivo descargado queda en su dispositivo:
            no lo comparta por canales abiertos.
          </p>
        </div>

      </div>`;
  },

  montar() {
    $("[data-chips='tipo-export']").addEventListener("click", (evento) => {
      const chip = evento.target.closest(".chip");
      if (!chip) return;

      Exportacion.tipo = chip.dataset.valor;
      Router.redibujar();
    });

    $("[data-accion='descargar']").addEventListener("click", async () => {
      const esEventos = Exportacion.tipo === "EVENTOS";
      const datos = esEventos ? Estado.eventos : Estado.actividad;

      if (datos.length === 0) {
        await avisar(
          "Sin datos",
          "Todavía no hay registros para exportar."
        );
        return;
      }

      descargarCSV(
        esEventos ? crearCSVEventos(datos) : crearCSVActividad(datos),
        (esEventos ? "eventos-" : "actividad-") + hoy() + ".csv"
      );

      aviso("Archivo descargado", "exito");
    });
  },
};
