/* =========================================================
   ANESTESIA SEGURA — NÚCLEO
   Utilidades, validaciones, estadística y ventanas de aviso.
   ========================================================= */

/* ---------------------------------------------------------
   ATAJOS DE PANTALLA
   --------------------------------------------------------- */

const $ = (selector, contexto) =>
  (contexto || document).querySelector(selector);

const $$ = (selector, contexto) =>
  Array.from((contexto || document).querySelectorAll(selector));

/*
  Convierte cualquier texto en texto seguro para mostrar.
  Evita que un texto escrito por el usuario rompa la página.
*/
function esc(valor) {
  if (valor === null || valor === undefined) return "";
  return String(valor)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* ---------------------------------------------------------
   VENTANAS DE AVISO
   Reemplazan a los Alert.alert() de la versión móvil.
   --------------------------------------------------------- */

function cerrarModal() {
  const abierto = $(".fondo-modal");
  if (abierto) abierto.remove();
}

/*
  Muestra una ventana y devuelve una promesa con el texto
  del botón que se presionó.
*/
function ventana({ titulo, mensaje, botones }) {
  cerrarModal();

  return new Promise((resolver) => {
    const fondo = document.createElement("div");
    fondo.className = "fondo-modal";

    const lista = botones || [{ texto: "Aceptar" }];

    fondo.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true">
        <h3>${esc(titulo)}</h3>
        ${mensaje ? `<p>${esc(mensaje)}</p>` : ""}
        <div class="acciones-modal"></div>
      </div>
    `;

    const acciones = $(".acciones-modal", fondo);

    lista.forEach((boton, indice) => {
      const elemento = document.createElement("button");
      elemento.className =
        "boton" +
        (boton.estilo === "secundario" ? " secundario" : "") +
        (boton.estilo === "peligro" ? " peligro" : "");
      elemento.textContent = boton.texto;
      elemento.addEventListener("click", () => {
        fondo.remove();
        resolver(boton.texto);
      });
      acciones.appendChild(elemento);
      void indice;
    });

    /* Cerrar tocando fuera solo si hay una salida segura */
    fondo.addEventListener("click", (evento) => {
      if (evento.target === fondo && lista.length > 1) {
        fondo.remove();
        resolver(null);
      }
    });

    document.body.appendChild(fondo);
  });
}

/* Aviso simple con un solo botón */
function avisar(titulo, mensaje) {
  return ventana({
    titulo,
    mensaje,
    botones: [{ texto: "Aceptar" }],
  });
}

/* Pregunta de sí o no. Devuelve true o false. */
async function confirmar(titulo, mensaje, textoConfirmar, peligroso) {
  const respuesta = await ventana({
    titulo,
    mensaje,
    botones: [
      { texto: "Cancelar", estilo: "secundario" },
      {
        texto: textoConfirmar || "Continuar",
        estilo: peligroso ? "peligro" : undefined,
      },
    ],
  });

  return respuesta === (textoConfirmar || "Continuar");
}

/* ---------------------------------------------------------
   INDICADOR DE «TRABAJANDO»
   -------------------------------------------------------
   Google tarda entre dos y tres segundos en responder.
   Esta barra hace visible que la aplicación está esperando
   y no que se quedó trabada.
   --------------------------------------------------------- */

let tareasEnCurso = 0;

function mostrarTrabajando() {
  tareasEnCurso++;

  if ($(".barra-trabajando")) return;

  const barra = document.createElement("div");
  barra.className = "barra-trabajando";
  barra.setAttribute("role", "status");
  barra.setAttribute("aria-label", "Comunicando con Google");
  document.body.appendChild(barra);
}

function ocultarTrabajando() {
  tareasEnCurso = Math.max(0, tareasEnCurso - 1);

  if (tareasEnCurso > 0) return;

  const barra = $(".barra-trabajando");
  if (barra) barra.remove();
}

/*
  Envuelve cualquier llamada a Google: enciende la barra,
  la apaga al terminar pase lo que pase.
*/
async function conIndicador(promesa) {
  mostrarTrabajando();

  try {
    return await promesa;
  } finally {
    ocultarTrabajando();
  }
}

/* Mensaje breve que se desvanece */
let temporizadorAviso = null;

function aviso(texto, tipo) {
  const anterior = $(".aviso-flotante");
  if (anterior) anterior.remove();
  if (temporizadorAviso) clearTimeout(temporizadorAviso);

  const elemento = document.createElement("div");
  elemento.className = "aviso-flotante" + (tipo ? " " + tipo : "");
  elemento.textContent = texto;
  document.body.appendChild(elemento);

  temporizadorAviso = setTimeout(() => elemento.remove(), 2800);
}

/* ---------------------------------------------------------
   VALIDACIONES
   (idénticas a las de la versión móvil)
   --------------------------------------------------------- */

/*
  El registro dejó de pedir iniciales del paciente: los pacientes
  son menores de edad y se decidió que fuera anónimo del todo.
  Por eso ya no existen limpiarIniciales() ni inicialesValidas().
*/

/*
  Lista de comorbilidades con el detalle de las alergias metido
  dentro, para leerlo todo de un vistazo:

    Respiratoria | Alergias: penicilina, látex

  Se usa igual en la aplicación, en la hoja de cálculo y en el CSV,
  para que digan exactamente lo mismo.
*/
function comorbilidadesConAlergias(evento) {
  const lista = evento.comorbidities || [];
  const alergias = String(evento.allergies || "").trim();

  return lista.map((item) =>
    item === COMORBILIDAD_ALERGIAS && alergias
      ? item + ": " + alergias
      : item
  );
}

function numeroValido(valor) {
  if (valor === undefined || valor === null || valor === "") return false;
  return !isNaN(Number(valor));
}

/* ---------------------------------------------------------
   ESTADÍSTICA
   --------------------------------------------------------- */

function porcentaje(numero, total) {
  if (!total || total === 0) return "0.0";
  return ((numero / total) * 100).toFixed(1);
}

function eventosPorMil(eventos, anestesias) {
  if (!anestesias || anestesias === 0) return "0.0";
  return ((eventos / anestesias) * 1000).toFixed(1);
}

/* ---------------------------------------------------------
   FORMATO NUMÉRICO EN CASTELLANO
   Coma decimal y punto de miles: 1.240 y 6,0
   --------------------------------------------------------- */

function milesLegible(numero) {
  /*
    Se arma a mano el punto de miles. toLocaleString devuelve
    espacios en algunos navegadores, y en Costa Rica el
    separador es el punto.
  */
  const entero = Math.round(Number(numero) || 0);
  const signo = entero < 0 ? "-" : "";

  return (
    signo +
    String(Math.abs(entero)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  );
}

function tasaLegible(valor) {
  return String(valor).replace(".", ",");
}

/* ---------------------------------------------------------
   FECHAS E IDENTIFICADORES
   --------------------------------------------------------- */

function hoy() {
  const fecha = new Date();
  const desfase = fecha.getTimezoneOffset() * 60000;
  return new Date(fecha - desfase).toISOString().slice(0, 10);
}

function fechaLegible(iso) {
  if (!iso) return "";

  /*
    Una fecha suelta tipo 2026-08-27 la interpreta el navegador
    como hora de Greenwich, y en Costa Rica mostraría el día
    anterior. Por eso se arma a mano como fecha local.
  */
  const soloFecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));

  const fecha = soloFecha
    ? new Date(
        Number(soloFecha[1]),
        Number(soloFecha[2]) - 1,
        Number(soloFecha[3])
      )
    : new Date(iso);

  if (isNaN(fecha.getTime())) return iso;

  return fecha.toLocaleDateString("es-CR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/*
  Devuelve el nombre con el que saludar, saltando el
  tratamiento profesional ("Dr. Ana" → "Ana").
*/
function nombreDeSaludo(nombreCompleto) {
  const tratamientos = [
    "dr", "dra", "doctor", "doctora", "lic", "licda",
    "sr", "sra", "srta", "msc", "dr.", "dra.",
  ];

  const partes = String(nombreCompleto || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  for (const parte of partes) {
    const limpia = parte.replace(/\./g, "").toLowerCase();
    if (!tratamientos.includes(limpia)) return parte;
  }

  return partes[0] || "";
}

/* ---------------------------------------------------------
   RANGOS DE FECHAS
   --------------------------------------------------------- */

/* Convierte "2026-08-27" en una fecha local, sin desfase */
function aFecha(texto) {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(texto || ""));
  if (!partes) return null;

  return new Date(
    Number(partes[1]),
    Number(partes[2]) - 1,
    Number(partes[3])
  );
}

function aTexto(fecha) {
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return fecha.getFullYear() + "-" + mes + "-" + dia;
}

function sumarDias(texto, dias) {
  const fecha = aFecha(texto);
  if (!fecha) return texto;
  fecha.setDate(fecha.getDate() + dias);
  return aTexto(fecha);
}

/* Días que abarca un rango, contando ambos extremos */
function diasEntre(desde, hasta) {
  const a = aFecha(desde);
  const b = aFecha(hasta);
  if (!a || !b) return 0;

  return Math.round((b - a) / 86400000) + 1;
}

/* Rango de la semana anterior, de lunes a domingo */
function semanaAnterior() {
  const hoyFecha = aFecha(hoy());

  /* getDay(): 0 = domingo. Se busca el lunes de esta semana. */
  const diaSemana = (hoyFecha.getDay() + 6) % 7;

  const lunesEstaSemana = new Date(hoyFecha);
  lunesEstaSemana.setDate(hoyFecha.getDate() - diaSemana);

  const lunesPasado = new Date(lunesEstaSemana);
  lunesPasado.setDate(lunesEstaSemana.getDate() - 7);

  const domingoPasado = new Date(lunesPasado);
  domingoPasado.setDate(lunesPasado.getDate() + 6);

  return { desde: aTexto(lunesPasado), hasta: aTexto(domingoPasado) };
}

/* Rango del mes anterior completo */
function mesAnterior() {
  const hoyFecha = aFecha(hoy());
  const primero = new Date(hoyFecha.getFullYear(), hoyFecha.getMonth() - 1, 1);
  const ultimo = new Date(hoyFecha.getFullYear(), hoyFecha.getMonth(), 0);

  return { desde: aTexto(primero), hasta: aTexto(ultimo) };
}

/* ¿Se solapan dos rangos? */
function rangosSeSolapan(desdeA, hastaA, desdeB, hastaB) {
  return desdeA <= hastaB && desdeB <= hastaA;
}

/* ¿El rango pequeño cabe entero dentro del grande? */
function rangoContenido(desde, hasta, desdeGrande, hastaGrande) {
  return desde >= desdeGrande && hasta <= hastaGrande;
}

function rangoLegible(desde, hasta) {
  if (!desde || !hasta) return "";
  if (desde === hasta) return fechaLegible(desde);
  return fechaLegible(desde) + " – " + fechaLegible(hasta);
}

function crearIdEvento(eventos) {
  const numero = (eventos ? eventos.length : 0) + 1;
  return (
    "AE-" +
    new Date().getFullYear() +
    "-" +
    String(numero).padStart(6, "0")
  );
}

/*
  Huella única de cada envío.

  Es distinta del ID visible: sirve para que Google reconozca
  un reporte que ya recibió. Si por señal intermitente el
  mismo reporte se manda dos veces, se guarda una sola.
*/
function crearHuellaEnvio() {
  if (window.crypto && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  /* Respaldo para teléfonos y navegadores más viejos */
  if (window.crypto && crypto.getRandomValues) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));

    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  return (
    Date.now().toString(36) +
    "-" +
    Math.random().toString(36).slice(2, 12) +
    Math.random().toString(36).slice(2, 12)
  );
}

function crearIdActividad() {
  return "ACT-" + new Date().getTime();
}

/* ---------------------------------------------------------
   EXPORTACIÓN A CSV
   --------------------------------------------------------- */

function escaparCSV(valor) {
  const texto = String(valor === null || valor === undefined ? "" : valor);
  return '"' + texto.replace(/"/g, '""') + '"';
}

function armarCSV(encabezados, filas) {
  return [
    encabezados.map(escaparCSV).join(","),
    ...filas.map((fila) => fila.map(escaparCSV).join(",")),
  ].join("\r\n");
}

function crearCSVEventos(eventos) {
  const encabezados = [
    "ID", "Fecha", "Edad", "Unidad_edad", "Sexo",
    "Peso_kg", "Talla_cm", "ASA", "Comorbilidades", "Ubicacion",
    "Especialidad", "Procedimiento", "Urgencia", "Tecnica", "Fase",
    "Tipo_evento", "Complicacion_primaria", "Todas_complicaciones",
    "Gravedad", "Severidad", "Intervenciones", "Outcome",
    "Preventabilidad", "Narrativa", "Fotografias",
    "Reportado_por", "Rol", "Fecha_registro",
  ];

  const filas = eventos.map((evento) => [
    evento.id,
    evento.eventDate,
    evento.age,
    evento.ageUnit,
    evento.sex,
    evento.weight,
    evento.height || "",
    evento.asa,
    comorbilidadesConAlergias(evento).join(" | "),
    evento.location,
    evento.specialty,
    evento.procedure,
    evento.urgency,
    (evento.anesthesiaTechniques || []).join(" | "),
    evento.phase,
    EVENT_TYPE_LABELS[evento.eventType] || evento.eventType,
    evento.primaryComplication,
    (evento.complications || [])
      .map((c) => c.category + ": " + c.name)
      .join(" | "),
    evento.severity,
    evento.severityLabel,
    (evento.interventions || []).join(" | "),
    evento.outcome,
    evento.preventability,
    evento.narrative,
    (evento.photos || []).length,
    evento.createdBy,
    ROLE_NAMES[evento.createdByRole] || evento.createdByRole,
    evento.createdAt,
  ]);

  return armarCSV(encabezados, filas);
}

function crearCSVActividad(actividad) {
  const encabezados = [
    "ID", "Desde", "Hasta", "Dias", "Programadas", "Realizadas",
    "Suspendidas", "Urgencias", "Tasa_suspension_pct",
    "Motivos_suspension", "Registrado_por", "Rol", "Fecha_registro",
  ];

  const filas = actividad.map((item) => [
    item.id,
    item.desde,
    item.hasta,
    item.dias || diasEntre(item.desde, item.hasta),
    item.scheduled,
    item.completed,
    item.cancelled,
    item.emergency,
    porcentaje(item.cancelled, item.scheduled),
    Object.entries(item.cancellationReasons || {})
      .map(([motivo, cantidad]) => motivo + ": " + cantidad)
      .join(" | "),
    item.createdBy,
    ROLE_NAMES[item.createdByRole] || item.createdByRole,
    item.createdAt,
  ]);

  return armarCSV(encabezados, filas);
}

/*
  Descarga el archivo en el teléfono o la computadora.
  El BOM inicial hace que Excel abra bien las tildes.
*/
function descargarCSV(contenido, nombreArchivo) {
  const blob = new Blob(["﻿" + contenido], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);

  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* ---------------------------------------------------------
   FOTOGRAFÍAS
   Reduce el tamaño antes de subirlas para no gastar datos.
   --------------------------------------------------------- */

function comprimirImagen(archivo) {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();

    lector.onerror = () => rechazar(new Error("No se pudo leer la imagen."));

    lector.onload = () => {
      const imagen = new Image();

      imagen.onerror = () =>
        rechazar(new Error("El archivo no es una imagen válida."));

      imagen.onload = () => {
        const maximo = CONFIG.FOTO_MAX_PX || 1600;
        let { width: ancho, height: alto } = imagen;

        if (ancho > maximo || alto > maximo) {
          const factor = Math.min(maximo / ancho, maximo / alto);
          ancho = Math.round(ancho * factor);
          alto = Math.round(alto * factor);
        }

        const lienzo = document.createElement("canvas");
        lienzo.width = ancho;
        lienzo.height = alto;

        const contexto = lienzo.getContext("2d");
        contexto.drawImage(imagen, 0, 0, ancho, alto);

        resolver({
          nombre: archivo.name,
          tipo: "image/jpeg",
          datos: lienzo.toDataURL("image/jpeg", CONFIG.FOTO_CALIDAD || 0.72),
        });
      };

      imagen.src = lector.result;
    };

    lector.readAsDataURL(archivo);
  });
}

/* ---------------------------------------------------------
   AYUDAS DE DIBUJO
   --------------------------------------------------------- */

/*
  Dibuja un grupo de opciones tipo "chip".
  seleccion puede ser un texto (opción única) o una lista (varias).
*/
function dibujarChips(opciones, seleccion, nombreGrupo) {
  const multiple = Array.isArray(seleccion);

  return `
    <div class="grupo-chips" data-chips="${esc(nombreGrupo)}">
      ${opciones
        .map((opcion) => {
          const activo = multiple
            ? seleccion.includes(opcion)
            : seleccion === opcion;

          return `
            <button type="button"
                    class="chip${activo ? " activo" : ""}"
                    data-valor="${esc(opcion)}"
                    aria-pressed="${activo}">
              ${esc(opcion)}
            </button>`;
        })
        .join("")}
    </div>`;
}

/* Dibuja una barra horizontal de distribución */
function dibujarBarra(nombre, cantidad, total, clase) {
  const ancho = total > 0 ? (cantidad / total) * 100 : 0;

  return `
    <div class="barra-item">
      <div class="barra-encabezado">
        <span class="barra-nombre">${esc(nombre)}</span>
        <span class="barra-valor">${cantidad}</span>
      </div>
      <div class="barra-fondo">
        <div class="barra-relleno${clase ? " " + clase : ""}"
             style="width:${ancho.toFixed(1)}%"></div>
      </div>
    </div>`;
}

/* Insignia de color según la gravedad 0-5 */
function insigniaGravedad(nivel) {
  const numero = Number(nivel);
  return `<span class="insignia g${numero}">${esc(
    SEVERITY_LABELS[numero] || "—"
  )}</span>`;
}
