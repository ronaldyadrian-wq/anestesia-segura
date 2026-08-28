/* =========================================================
   ANESTESIA SEGURA — INFORME DEL PERIODO
   =========================================================

   Arma un informe con las estadísticas que se elijan y lo
   deja listo para guardar como PDF.

   SOBRE EL PDF
   ------------
   No se usa ninguna librería externa. El informe se dibuja
   como una página lista para imprimir y el propio teléfono
   la guarda en PDF:

     · iPhone  → Compartir → Imprimir → Guardar en Archivos
     · Android → Imprimir → Guardar como PDF
     · Computadora → Imprimir → Destino: Guardar como PDF

   Sale mejor formateado que con una librería y funciona
   sin conexión.
   ========================================================= */

const Informe = {

  desde: "",
  hasta: "",
  granularidad: "MES",

  /* Qué se incluye. El orden es el del informe. */
  secciones: {
    resumen: true,
    suspension: true,
    tasaGlobal: true,
    porCategoria: true,
    porComplicacion: true,
    conteoTiempo: true,
    gravedad: false,
    motivos: false,
  },

  reiniciar() {
    this.hasta = hoy();
    this.desde = sumarDias(hoy(), -89);
  },

  algunaSeccion() {
    return Object.values(this.secciones).some(Boolean);
  },
};

const ETIQUETAS_SECCION = {
  resumen: {
    nombre: "Resumen del periodo",
    detalle: "Anestesias realizadas, programadas, suspendidas y urgencias.",
  },
  suspension: {
    nombre: "Tasa de suspensión",
    detalle: "Porcentaje de cirugías programadas que se suspendieron.",
  },
  tasaGlobal: {
    nombre: "Tasa global de complicaciones",
    detalle: "Eventos por cada 1.000 anestesias realizadas.",
  },
  porCategoria: {
    nombre: "Tasa por categoría",
    detalle:
      "Una tasa para respiratorias, otra para cardiovasculares, " +
      "otra para medicamentos, y así con cada categoría.",
  },
  porComplicacion: {
    nombre: "Tasa por complicación específica",
    detalle: "Laringoespasmo, hipotensión, bradicardia…",
  },
  conteoTiempo: {
    nombre: "Número total de eventos por tramo",
    detalle: "Conteo, no tasa. Por semana, mes o año.",
  },
  gravedad: {
    nombre: "Distribución por gravedad",
    detalle: "Cuántos eventos en cada nivel, de near miss a muerte.",
  },
  motivos: {
    nombre: "Motivos de suspensión",
    detalle: "Por qué se suspendieron las cirugías del periodo.",
  },
};

/* =========================================================
   PANTALLA DE CONFIGURACIÓN
   ========================================================= */

Pantallas.INFORME = {

  titulo: "Generar informe",
  soloGestion: true,

  alEntrar() {
    if (!Informe.desde) Informe.reiniciar();
  },

  dibujar() {
    const datos = Incidencias.resumen(Informe.desde, Informe.hasta);

    return `
      <div class="contenido">

        <div class="encabezado">
          <p class="logo">INFORME</p>
          <h1 class="titulo">Armar informe</h1>
          <p class="subtitulo">
            Elija el periodo y qué estadísticas incluir.
            Al final podrá guardarlo en PDF.
          </p>
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">Periodo</h2>

          <div class="grupo-chips" data-chips="informe-atajo"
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
              <label class="etiqueta" style="margin-top:0" for="inf-desde">
                Desde
              </label>
              <input id="inf-desde" class="campo" type="date"
                     data-informe="desde" value="${esc(Informe.desde)}" />
            </div>
            <div>
              <label class="etiqueta" style="margin-top:0" for="inf-hasta">
                Hasta
              </label>
              <input id="inf-hasta" class="campo" type="date"
                     data-informe="hasta" max="${hoy()}"
                     value="${esc(Informe.hasta)}" />
            </div>
          </div>

          <p class="ayuda">
            ${esc(rangoLegible(Informe.desde, Informe.hasta))} ·
            ${datos.dias} días ·
            ${datos.eventos} evento(s) ·
            ${milesLegible(datos.anestesias)} anestesias
          </p>

          ${
            datos.anestesias === 0
              ? `<div class="caja-bloqueo" style="margin-top:12px">
                   ⚠️ No hay actividad quirúrgica registrada que quepa
                   entera en este periodo. Las tasas saldrán en cero.
                   Solo los conteos tienen sentido.
                 </div>`
              : ""
          }
        </div>

        <div class="tarjeta">
          <h2 class="titulo-seccion">¿Qué incluir?</h2>

          ${Object.keys(ETIQUETAS_SECCION)
            .map((clave) => this.dibujarOpcion(clave))
            .join("")}

          <div class="fila-botones" style="margin-top:14px">
            <button class="boton secundario pequeno"
                    data-seleccion="todas" style="flex:1">
              Marcar todas
            </button>
            <button class="boton secundario pequeno"
                    data-seleccion="ninguna" style="flex:1">
              Desmarcar todas
            </button>
          </div>
        </div>

        ${
          Informe.secciones.conteoTiempo
            ? `
          <div class="tarjeta">
            <h2 class="titulo-seccion">Agrupar los conteos por</h2>
            ${dibujarChips(
              ["SEMANA", "MES", "AÑO"],
              Informe.granularidad,
              "granularidad"
            )}
            <p class="ayuda">
              Aplica al «número total de eventos por tramo».
            </p>
          </div>`
            : ""
        }

        <button class="boton" data-accion="ver-informe">
          📄 Generar informe
        </button>

        <p class="ayuda centrado">
          Se abrirá el informe terminado. Desde ahí puede
          guardarlo en PDF o descargarlo en CSV.
        </p>

      </div>`;
  },

  dibujarOpcion(clave) {
    const marcada = Informe.secciones[clave];
    const info = ETIQUETAS_SECCION[clave];

    return `
      <button class="opcion-informe${marcada ? " marcada" : ""}"
              data-seccion="${esc(clave)}"
              aria-pressed="${marcada}">
        <span class="opcion-casilla">${marcada ? "✓" : ""}</span>
        <span class="opcion-texto">
          <span class="opcion-nombre">${esc(info.nombre)}</span>
          <span class="opcion-detalle">${esc(info.detalle)}</span>
        </span>
      </button>`;
  },

  montar() {
    $$("[data-informe]").forEach((campo) => {
      campo.addEventListener("change", () => {
        Informe[campo.dataset.informe] = campo.value;
        Router.redibujar();
      });
    });

    $("[data-chips='informe-atajo']").addEventListener("click", (evento) => {
      const chip = evento.target.closest(".chip");
      if (!chip) return;

      if (chip.dataset.valor === "todo") {
        const fechas = Estado.eventos
          .map((item) => item.eventDate)
          .concat(Estado.actividad.map((item) => item.desde))
          .filter(Boolean)
          .sort();

        Informe.desde = fechas[0] || sumarDias(hoy(), -365);
        Informe.hasta = hoy();
      } else {
        Informe.hasta = hoy();
        Informe.desde = sumarDias(hoy(), -(Number(chip.dataset.valor) - 1));
      }

      Router.redibujar();
    });

    $$("[data-seccion]").forEach((boton) => {
      boton.addEventListener("click", () => {
        const clave = boton.dataset.seccion;
        Informe.secciones[clave] = !Informe.secciones[clave];
        Router.redibujar();
      });
    });

    $$("[data-seleccion]").forEach((boton) => {
      boton.addEventListener("click", () => {
        const valor = boton.dataset.seleccion === "todas";

        Object.keys(Informe.secciones).forEach((clave) => {
          Informe.secciones[clave] = valor;
        });

        Router.redibujar();
      });
    });

    const grupo = $("[data-chips='granularidad']");
    if (grupo) {
      grupo.addEventListener("click", (evento) => {
        const chip = evento.target.closest(".chip");
        if (!chip) return;

        Informe.granularidad = chip.dataset.valor;
        Router.redibujar();
      });
    }

    $("[data-accion='ver-informe']").addEventListener("click", async () => {
      if (!Informe.algunaSeccion()) {
        await avisar(
          "Nada seleccionado",
          "Marque al menos una estadística para incluir en el informe."
        );
        return;
      }

      Router.ir("INFORME_VISTA");
    });
  },
};

/* =========================================================
   EL INFORME TERMINADO
   ========================================================= */

Pantallas.INFORME_VISTA = {

  titulo: "Informe",
  soloGestion: true,

  dibujar() {
    const datos = Incidencias.resumen(Informe.desde, Informe.hasta);
    const s = Informe.secciones;

    return `
      <div class="contenido">

        <div class="acciones-informe">
          <button class="boton" data-accion="imprimir">
            📄 Guardar en PDF
          </button>
          <button class="boton secundario" data-accion="csv-informe">
            📊 Descargar CSV
          </button>
        </div>

        <div class="caja-bloqueo acciones-informe">
          <span class="negrita">Cómo guardarlo en PDF</span><br>
          Al tocar el botón se abre la ventana de impresión.
          En el iPhone elija <span class="negrita">Imprimir</span> y
          luego «Guardar en Archivos». En Android y en la computadora,
          elija como destino
          <span class="negrita">Guardar como PDF</span>.
        </div>

        <article class="informe">

          ${this.encabezado(datos)}

          ${s.resumen ? this.seccionResumen(datos) : ""}
          ${s.suspension ? this.seccionSuspension(datos) : ""}
          ${s.tasaGlobal ? this.seccionTasaGlobal(datos) : ""}
          ${s.porCategoria ? this.seccionCategorias(datos) : ""}
          ${s.porComplicacion ? this.seccionComplicaciones(datos) : ""}
          ${s.conteoTiempo ? this.seccionTiempo() : ""}
          ${s.gravedad ? this.seccionGravedad() : ""}
          ${s.motivos ? this.seccionMotivos() : ""}

          ${this.pie(datos)}

        </article>

      </div>`;
  },

  /* -------------------------------------------------------
     ENCABEZADO
     ------------------------------------------------------- */

  encabezado(datos) {
    return `
      <header class="informe-encabezado">
        <p class="informe-marca">ANESTESIA SEGURA</p>
        <h1 class="informe-titulo">Informe de seguridad anestésica</h1>
        <p class="informe-servicio">${esc(CONFIG.NOMBRE_SERVICIO)}</p>

        <dl class="informe-ficha">
          <div>
            <dt>Periodo</dt>
            <dd>${esc(rangoLegible(datos.desde, datos.hasta))}</dd>
          </div>
          <div>
            <dt>Duración</dt>
            <dd>${datos.dias} días</dd>
          </div>
          <div>
            <dt>Generado</dt>
            <dd>${esc(fechaLegible(hoy()))}</dd>
          </div>
          <div>
            <dt>Por</dt>
            <dd>${esc(Estado.usuario.nombre)}</dd>
          </div>
        </dl>
      </header>`;
  },

  /* -------------------------------------------------------
     SECCIONES
     ------------------------------------------------------- */

  seccionResumen(datos) {
    return `
      <section class="informe-seccion">
        <h2>Resumen del periodo</h2>

        <table class="informe-tabla">
          <tbody>
            <tr>
              <th scope="row">Cirugías programadas</th>
              <td>${milesLegible(datos.programadas)}</td>
            </tr>
            <tr>
              <th scope="row">Anestesias realizadas</th>
              <td>${milesLegible(datos.anestesias)}</td>
            </tr>
            <tr>
              <th scope="row">Cirugías suspendidas</th>
              <td>${milesLegible(datos.suspendidas)}</td>
            </tr>
            <tr>
              <th scope="row">De urgencia o emergencia</th>
              <td>${milesLegible(datos.urgencias)}</td>
            </tr>
            <tr>
              <th scope="row">Eventos registrados</th>
              <td>${datos.eventos}</td>
            </tr>
            <tr>
              <th scope="row">Eventos graves (gravedad 3 a 5)</th>
              <td>${datos.graves}</td>
            </tr>
          </tbody>
        </table>

        <p class="informe-nota">
          El denominador se obtuvo de ${datos.periodos.length}
          periodo(s) de actividad quirúrgica registrados que caen
          enteros dentro de estas fechas.
          ${
            datos.parciales.length
              ? " Quedaron fuera " + datos.parciales.length +
                " periodo(s) que el rango parte por la mitad."
              : ""
          }
        </p>
      </section>`;
  },

  seccionSuspension(datos) {
    return `
      <section class="informe-seccion">
        <h2>Tasa de suspensión</h2>

        <p class="informe-cifra">
          ${tasaLegible(datos.tasaSuspension)}<span>%</span>
        </p>

        <p class="informe-lectura">
          De ${milesLegible(datos.programadas)} cirugías programadas,
          se suspendieron ${milesLegible(datos.suspendidas)}.
        </p>
      </section>`;
  },

  seccionTasaGlobal(datos) {
    return `
      <section class="informe-seccion">
        <h2>Tasa global de complicaciones</h2>

        <p class="informe-cifra">
          ${tasaLegible(datos.tasaGlobal)}<span>por 1.000</span>
        </p>

        <p class="informe-lectura">
          Se registraron ${datos.eventos} evento(s) en
          ${milesLegible(datos.anestesias)} anestesias realizadas.
        </p>

        <table class="informe-tabla">
          <tbody>
            <tr>
              <th scope="row">Eventos graves (3 a 5)</th>
              <td>
                ${datos.graves} ·
                ${tasaLegible(datos.tasaGraves)} por 1.000
              </td>
            </tr>
            <tr>
              <th scope="row">Considerados prevenibles</th>
              <td>
                ${datos.prevenibles} ·
                ${tasaLegible(
                  porcentaje(datos.prevenibles, datos.eventos)
                )}% de los eventos
              </td>
            </tr>
          </tbody>
        </table>
      </section>`;
  },

  seccionCategorias(datos) {
    if (datos.porCategoria.length === 0) {
      return this.seccionVacia(
        "Tasa por categoría",
        "No se registraron eventos en este periodo."
      );
    }

    return `
      <section class="informe-seccion">
        <h2>Tasa por categoría</h2>

        <table class="informe-tabla">
          <thead>
            <tr>
              <th scope="col">Categoría</th>
              <th scope="col">Casos</th>
              <th scope="col">Por 1.000</th>
            </tr>
          </thead>
          <tbody>
            ${datos.porCategoria
              .map(
                (item) => `
              <tr>
                <th scope="row">${esc(item.nombre)}</th>
                <td>${item.casos}</td>
                <td>
                  ${
                    datos.anestesias
                      ? tasaLegible(item.tasa) +
                        (item.estable ? "" : " ⚠︎")
                      : "—"
                  }
                </td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>

        ${this.notaEstabilidad(datos.porCategoria)}
      </section>`;
  },

  seccionComplicaciones(datos) {
    if (datos.porComplicacion.length === 0) {
      return this.seccionVacia(
        "Tasa por complicación específica",
        "No se registraron eventos en este periodo."
      );
    }

    return `
      <section class="informe-seccion">
        <h2>Tasa por complicación específica</h2>

        <table class="informe-tabla">
          <thead>
            <tr>
              <th scope="col">Complicación</th>
              <th scope="col">Categoría</th>
              <th scope="col">Casos</th>
              <th scope="col">Por 1.000</th>
            </tr>
          </thead>
          <tbody>
            ${datos.porComplicacion
              .map(
                (item) => `
              <tr>
                <th scope="row">${esc(item.nombre)}</th>
                <td class="informe-secundario">${esc(item.categoria)}</td>
                <td>${item.casos}</td>
                <td>
                  ${
                    datos.anestesias
                      ? tasaLegible(item.tasa) +
                        (item.estable ? "" : " ⚠︎")
                      : "—"
                  }
                </td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>

        ${this.notaEstabilidad(datos.porComplicacion)}
      </section>`;
  },

  seccionTiempo() {
    const tramos = Incidencias.porTiempo(
      Informe.desde,
      Informe.hasta,
      Informe.granularidad
    );

    const nombre = {
      SEMANA: "semana",
      MES: "mes",
      AÑO: "año",
    }[Informe.granularidad];

    if (tramos.length === 0) {
      return this.seccionVacia(
        "Número total de eventos por " + nombre,
        "No se registraron eventos en este periodo."
      );
    }

    const total = tramos.reduce((suma, t) => suma + t.eventos, 0);

    return `
      <section class="informe-seccion">
        <h2>Número total de eventos por ${esc(nombre)}</h2>

        <table class="informe-tabla">
          <thead>
            <tr>
              <th scope="col">${esc(
                nombre.charAt(0).toUpperCase() + nombre.slice(1)
              )}</th>
              <th scope="col">Eventos</th>
              <th scope="col">Graves</th>
              <th scope="col">Anestesias</th>
              <th scope="col">Por 1.000</th>
            </tr>
          </thead>
          <tbody>
            ${tramos
              .map(
                (tramo) => `
              <tr>
                <th scope="row">${esc(tramo.etiqueta)}</th>
                <td>${tramo.eventos}</td>
                <td>${tramo.graves}</td>
                <td>${
                  tramo.anestesias ? milesLegible(tramo.anestesias) : "—"
                }</td>
                <td>${
                  tramo.tasa
                    ? tasaLegible(tramo.tasa)
                    : tramo.cortado
                    ? "parcial"
                    : "—"
                }</td>
              </tr>`
              )
              .join("")}
            <tr class="informe-total">
              <th scope="row">Total</th>
              <td>${total}</td>
              <td>${tramos.reduce((s, t) => s + t.graves, 0)}</td>
              <td colspan="2"></td>
            </tr>
          </tbody>
        </table>

        <p class="informe-nota">
          El conteo de eventos siempre es exacto. La tasa queda en
          blanco cuando no se puede calcular sin distorsionarla:
          «—» significa que falta registrar la actividad quirúrgica
          de ese tramo, y «parcial» que el periodo consultado corta
          el tramo por la mitad, de modo que dividir sus eventos
          entre el denominador completo daría una cifra más baja
          que la real.
        </p>
      </section>`;
  },

  seccionGravedad() {
    const niveles = Incidencias.porGravedad(Informe.desde, Informe.hasta);
    const total = niveles.reduce((suma, n) => suma + n.casos, 0);

    if (total === 0) {
      return this.seccionVacia(
        "Distribución por gravedad",
        "No se registraron eventos en este periodo."
      );
    }

    return `
      <section class="informe-seccion">
        <h2>Distribución por gravedad</h2>

        <table class="informe-tabla">
          <thead>
            <tr>
              <th scope="col">Nivel</th>
              <th scope="col">Casos</th>
              <th scope="col">% del total</th>
            </tr>
          </thead>
          <tbody>
            ${niveles
              .map(
                (nivel) => `
              <tr>
                <th scope="row">
                  ${nivel.nivel} · ${esc(nivel.etiqueta)}
                </th>
                <td>${nivel.casos}</td>
                <td>${tasaLegible(nivel.porcentaje)}%</td>
              </tr>`
              )
              .join("")}
            <tr class="informe-total">
              <th scope="row">Total</th>
              <td>${total}</td>
              <td>100,0%</td>
            </tr>
          </tbody>
        </table>
      </section>`;
  },

  seccionMotivos() {
    const motivos = Incidencias.motivosSuspension(
      Informe.desde,
      Informe.hasta
    );

    if (motivos.length === 0) {
      return this.seccionVacia(
        "Motivos de suspensión",
        "No se desglosaron motivos de suspensión en este periodo."
      );
    }

    const total = motivos.reduce((suma, m) => suma + m.casos, 0);

    return `
      <section class="informe-seccion">
        <h2>Motivos de suspensión</h2>

        <table class="informe-tabla">
          <thead>
            <tr>
              <th scope="col">Motivo</th>
              <th scope="col">Casos</th>
              <th scope="col">% de las suspensiones</th>
            </tr>
          </thead>
          <tbody>
            ${motivos
              .map(
                (motivo) => `
              <tr>
                <th scope="row">${esc(motivo.nombre)}</th>
                <td>${motivo.casos}</td>
                <td>${tasaLegible(motivo.porcentaje)}%</td>
              </tr>`
              )
              .join("")}
            <tr class="informe-total">
              <th scope="row">Total desglosado</th>
              <td>${total}</td>
              <td>100,0%</td>
            </tr>
          </tbody>
        </table>
      </section>`;
  },

  seccionVacia(titulo, mensaje) {
    return `
      <section class="informe-seccion">
        <h2>${esc(titulo)}</h2>
        <p class="informe-lectura">${esc(mensaje)}</p>
      </section>`;
  },

  notaEstabilidad(lista) {
    const inestables = lista.filter((item) => !item.estable).length;
    if (inestables === 0) return "";

    return `
      <p class="informe-nota">
        ⚠︎ ${inestables} cifra(s) provienen de menos de 5 casos.
        Con tan pocos casos la tasa por mil varía mucho de un periodo
        a otro: describe lo ocurrido, pero no permite afirmar que
        exista una tendencia.
      </p>`;
  },

  pie(datos) {
    return `
      <footer class="informe-pie">
        <p>
          <span class="negrita">Cómo leer estas cifras.</span>
          Todas las tasas se calculan sobre las
          ${milesLegible(datos.anestesias)} anestesias realizadas que
          fueron registradas para este periodo. Si falta actividad por
          registrar, las tasas aparecerán más altas de lo real.
        </p>
        <p>
          Registro de investigación con datos anonimizados.
          Este informe no contiene identificadores directos de
          pacientes. Sistema de carácter no punitivo.
        </p>
        <p class="informe-generado">
          Anestesia Segura · versión ${esc(CONFIG.VERSION)} ·
          generado el ${esc(fechaLegible(hoy()))}
          por ${esc(Estado.usuario.nombre)}
        </p>
      </footer>`;
  },

  montar() {
    $("[data-accion='imprimir']").addEventListener("click", () => {
      window.print();
    });

    $("[data-accion='csv-informe']").addEventListener("click", () => {
      const datos = Incidencias.resumen(Informe.desde, Informe.hasta);
      descargarCSV(
        this.csv(datos),
        "informe-" + Informe.desde + "-a-" + Informe.hasta + ".csv"
      );
      aviso("Archivo descargado", "exito");
    });
  },

  /* -------------------------------------------------------
     EL MISMO INFORME EN CSV
     Una fila por indicador, para llevarlo a Excel.
     ------------------------------------------------------- */

  csv(datos) {
    const s = Informe.secciones;
    const filas = [];

    const agregar = (seccion, indicador, valor, unidad, casos, denom) =>
      filas.push([
        seccion,
        indicador,
        valor,
        unidad || "",
        casos === undefined ? "" : casos,
        denom === undefined ? "" : denom,
        datos.desde,
        datos.hasta,
      ]);

    if (s.resumen) {
      agregar("Resumen", "Cirugías programadas", datos.programadas, "cirugías");
      agregar("Resumen", "Anestesias realizadas", datos.anestesias, "anestesias");
      agregar("Resumen", "Cirugías suspendidas", datos.suspendidas, "cirugías");
      agregar("Resumen", "Urgencias", datos.urgencias, "cirugías");
      agregar("Resumen", "Eventos registrados", datos.eventos, "eventos");
      agregar("Resumen", "Eventos graves", datos.graves, "eventos");
    }

    if (s.suspension) {
      agregar(
        "Tasa de suspensión", "Suspensión", datos.tasaSuspension,
        "%", datos.suspendidas, datos.programadas
      );
    }

    if (s.tasaGlobal) {
      agregar(
        "Tasa global", "Complicaciones", datos.tasaGlobal,
        "por 1000", datos.eventos, datos.anestesias
      );
      agregar(
        "Tasa global", "Eventos graves", datos.tasaGraves,
        "por 1000", datos.graves, datos.anestesias
      );
    }

    if (s.porCategoria) {
      datos.porCategoria.forEach((item) =>
        agregar(
          "Tasa por categoría", item.nombre, item.tasa,
          "por 1000", item.casos, datos.anestesias
        )
      );
    }

    if (s.porComplicacion) {
      datos.porComplicacion.forEach((item) =>
        agregar(
          "Tasa por complicación", item.nombre, item.tasa,
          "por 1000", item.casos, datos.anestesias
        )
      );
    }

    if (s.conteoTiempo) {
      Incidencias.porTiempo(
        datos.desde, datos.hasta, Informe.granularidad
      ).forEach((tramo) =>
        agregar(
          "Eventos por " + Informe.granularidad.toLowerCase(),
          tramo.etiqueta,
          tramo.eventos,
          "eventos",
          tramo.eventos,
          tramo.anestesias || ""
        )
      );
    }

    if (s.gravedad) {
      Incidencias.porGravedad(datos.desde, datos.hasta).forEach((nivel) =>
        agregar(
          "Gravedad",
          nivel.nivel + " · " + nivel.etiqueta,
          nivel.casos,
          "eventos",
          nivel.casos,
          datos.eventos
        )
      );
    }

    if (s.motivos) {
      Incidencias.motivosSuspension(datos.desde, datos.hasta).forEach(
        (motivo) =>
          agregar(
            "Motivos de suspensión", motivo.nombre, motivo.casos,
            "cirugías", motivo.casos, datos.suspendidas
          )
      );
    }

    return armarCSV(
      [
        "Seccion", "Indicador", "Valor", "Unidad",
        "Numerador", "Denominador", "Desde", "Hasta",
      ],
      filas
    );
  },
};
