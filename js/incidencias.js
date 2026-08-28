/* =========================================================
   ANESTESIA SEGURA — CÁLCULO DE INCIDENCIAS
   =========================================================

   Responde a la pregunta:
   «En este periodo, de cada 1.000 anestesias,
    ¿cuántos laringoespasmos hubo?»

   REGLA IMPORTANTE DEL DENOMINADOR
   --------------------------------
   Solo se suman los periodos de actividad quirúrgica que
   caben ENTEROS dentro del rango consultado.

   Si alguien registró la semana del 24 al 30 de agosto y se
   consulta «del 1 al 28 de agosto», esa semana NO se cuenta:
   no se sabe cuántas de esas cirugías cayeron antes del 28.
   Inventar el dato daría una tasa falsa.

   La pantalla avisa siempre qué periodos usó y cuáles dejó
   por fuera.
   ========================================================= */

const Incidencias = {

  /* -------------------------------------------------------
     DENOMINADOR DE UN RANGO
     ------------------------------------------------------- */

  denominador(desde, hasta) {
    const dentro = [];
    const parciales = [];

    Estado.actividad.forEach((periodo) => {
      if (!periodo.desde || !periodo.hasta) return;

      if (rangoContenido(periodo.desde, periodo.hasta, desde, hasta)) {
        dentro.push(periodo);
      } else if (
        rangosSeSolapan(periodo.desde, periodo.hasta, desde, hasta)
      ) {
        parciales.push(periodo);
      }
    });

    const sumar = (campo) =>
      dentro.reduce(
        (suma, periodo) => suma + Number(periodo[campo] || 0),
        0
      );

    return {
      anestesias: sumar("completed"),
      programadas: sumar("scheduled"),
      suspendidas: sumar("cancelled"),
      urgencias: sumar("emergency"),
      periodos: dentro,
      parciales,
    };
  },

  /* -------------------------------------------------------
     EVENTOS DE UN RANGO
     ------------------------------------------------------- */

  eventosEnRango(desde, hasta) {
    return Estado.eventos.filter((evento) => {
      const fecha = evento.eventDate;
      return fecha && fecha >= desde && fecha <= hasta;
    });
  },

  /* -------------------------------------------------------
     TASAS POR COMPLICACIÓN
     -------------------------------------------------------
     Devuelve una lista ordenada de mayor a menor frecuencia:

       { nombre, categoria, casos, tasa, estable }

     "estable" es falso cuando hay menos de 5 casos: con tan
     pocos, la tasa por mil se mueve muchísimo de un periodo
     a otro y no se debe interpretar como tendencia.
     ------------------------------------------------------- */

  porComplicacion(desde, hasta, anestesias) {
    const eventos = this.eventosEnRango(desde, hasta);
    const conteo = {};

    eventos.forEach((evento) => {
      (evento.complications || []).forEach((complicacion) => {
        const llave = complicacion.name;

        if (!conteo[llave]) {
          conteo[llave] = {
            nombre: complicacion.name,
            categoria: complicacion.category,
            casos: 0,
            graves: 0,
          };
        }

        conteo[llave].casos++;

        if (Number(evento.severity) >= 3) {
          conteo[llave].graves++;
        }
      });
    });

    return Object.values(conteo)
      .map((item) => ({
        ...item,
        tasa: eventosPorMil(item.casos, anestesias),
        estable: item.casos >= 5,
      }))
      .sort((a, b) => b.casos - a.casos);
  },

  /* -------------------------------------------------------
     TASAS POR CATEGORÍA
     ------------------------------------------------------- */

  porCategoria(desde, hasta, anestesias) {
    const eventos = this.eventosEnRango(desde, hasta);
    const conteo = {};

    eventos.forEach((evento) => {
      (evento.complications || []).forEach((complicacion) => {
        const llave = complicacion.category;

        if (!conteo[llave]) {
          conteo[llave] = {
            nombre: complicacion.category,
            id: complicacion.categoryId,
            casos: 0,
          };
        }

        conteo[llave].casos++;
      });
    });

    return Object.values(conteo)
      .map((item) => ({
        ...item,
        tasa: eventosPorMil(item.casos, anestesias),
        estable: item.casos >= 5,
        icono: this.iconoCategoria(item.id),
      }))
      .sort((a, b) => b.casos - a.casos);
  },

  iconoCategoria(id) {
    const categoria = COMPLICATION_CATEGORIES.find(
      (item) => item.id === id
    );
    return categoria ? categoria.icon : "•";
  },

  /* -------------------------------------------------------
     CONTEO POR TRAMOS DE TIEMPO
     -------------------------------------------------------
     Número total de eventos por semana, mes o año.
     Es un conteo, no una tasa: sirve para ver la evolución
     y para saber cuánto se está reportando.
     ------------------------------------------------------- */

  porTiempo(desde, hasta, granularidad) {
    const eventos = this.eventosEnRango(desde, hasta);
    const tramos = {};

    const clasificar = (fecha) => {
      const f = aFecha(fecha);
      if (!f) return null;

      if (granularidad === "AÑO") {
        return {
          llave: String(f.getFullYear()),
          etiqueta: String(f.getFullYear()),
          orden: f.getFullYear() + "-00",
        };
      }

      if (granularidad === "MES") {
        const meses = [
          "enero", "febrero", "marzo", "abril", "mayo", "junio",
          "julio", "agosto", "setiembre", "octubre", "noviembre",
          "diciembre",
        ];

        const mes = String(f.getMonth() + 1).padStart(2, "0");

        return {
          llave: f.getFullYear() + "-" + mes,
          etiqueta: meses[f.getMonth()] + " " + f.getFullYear(),
          orden: f.getFullYear() + "-" + mes,
        };
      }

      /* SEMANA: se agrupa por el lunes de esa semana */
      const diaSemana = (f.getDay() + 6) % 7;
      const lunes = new Date(f);
      lunes.setDate(f.getDate() - diaSemana);

      const domingo = new Date(lunes);
      domingo.setDate(lunes.getDate() + 6);

      return {
        llave: aTexto(lunes),
        etiqueta: rangoLegible(aTexto(lunes), aTexto(domingo)),
        orden: aTexto(lunes),
        desde: aTexto(lunes),
        hasta: aTexto(domingo),
      };
    };

    eventos.forEach((evento) => {
      const tramo = clasificar(evento.eventDate);
      if (!tramo) return;

      if (!tramos[tramo.llave]) {
        tramos[tramo.llave] = {
          ...tramo,
          eventos: 0,
          graves: 0,
        };
      }

      tramos[tramo.llave].eventos++;

      if (Number(evento.severity) >= 3) {
        tramos[tramo.llave].graves++;
      }
    });

    /*
      A cada tramo se le busca su denominador.

      CUIDADO CON LOS TRAMOS CORTADOS: los eventos se contaron solo
      dentro del rango consultado, pero el denominador de un mes o
      una semana abarca el periodo entero. Si el rango consultado
      parte el tramo por la mitad (por ejemplo, «del 1 al 15 de
      agosto» agrupado por mes), se estaría dividiendo medio mes de
      eventos entre un mes completo de anestesias, y la tasa saldría
      artificialmente baja.

      Cuando eso pasa se muestra el conteo, que sí es exacto, y se
      deja la tasa en blanco. El conteo nunca miente; una tasa mal
      calculada sí.
    */
    return Object.values(tramos)
      .map((tramo) => {
        const rango =
          tramo.desde && tramo.hasta
            ? { desde: tramo.desde, hasta: tramo.hasta }
            : this.rangoDeLlave(tramo.llave, granularidad);

        if (!rango) {
          return { ...tramo, anestesias: 0, tasa: null, cortado: false };
        }

        /* ¿El tramo cabe entero dentro de lo que se consultó? */
        const cortado = !rangoContenido(
          rango.desde,
          rango.hasta,
          desde,
          hasta
        );

        const anestesias = cortado
          ? 0
          : this.denominador(rango.desde, rango.hasta).anestesias;

        return {
          ...tramo,
          desde: rango.desde,
          hasta: rango.hasta,
          cortado,
          anestesias,
          tasa: anestesias ? eventosPorMil(tramo.eventos, anestesias) : null,
        };
      })
      .sort((a, b) => (a.orden < b.orden ? -1 : 1));
  },

  rangoDeLlave(llave, granularidad) {
    if (granularidad === "AÑO") {
      return { desde: llave + "-01-01", hasta: llave + "-12-31" };
    }

    if (granularidad === "MES") {
      const [anio, mes] = llave.split("-").map(Number);
      const primero = new Date(anio, mes - 1, 1);
      const ultimo = new Date(anio, mes, 0);
      return { desde: aTexto(primero), hasta: aTexto(ultimo) };
    }

    return null;
  },

  /* -------------------------------------------------------
     DISTRIBUCIÓN POR GRAVEDAD DEL RANGO
     ------------------------------------------------------- */

  porGravedad(desde, hasta) {
    const eventos = this.eventosEnRango(desde, hasta);
    const conteo = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    eventos.forEach((evento) => {
      const nivel = Number(evento.severity);
      if (conteo[nivel] !== undefined) conteo[nivel]++;
    });

    return Object.keys(SEVERITY_LABELS).map((nivel) => ({
      nivel: Number(nivel),
      etiqueta: SEVERITY_LABELS[nivel],
      casos: conteo[nivel],
      porcentaje: porcentaje(conteo[nivel], eventos.length),
    }));
  },

  /* -------------------------------------------------------
     MOTIVOS DE SUSPENSIÓN DEL RANGO
     ------------------------------------------------------- */

  motivosSuspension(desde, hasta) {
    const denom = this.denominador(desde, hasta);
    const conteo = {};

    denom.periodos.forEach((periodo) => {
      Object.entries(periodo.cancellationReasons || {}).forEach(
        ([motivo, cantidad]) => {
          conteo[motivo] = (conteo[motivo] || 0) + Number(cantidad);
        }
      );
    });

    const total = Object.values(conteo).reduce(
      (suma, valor) => suma + valor,
      0
    );

    return Object.entries(conteo)
      .map(([nombre, casos]) => ({
        nombre,
        casos,
        porcentaje: porcentaje(casos, total),
      }))
      .sort((a, b) => b.casos - a.casos);
  },

  /* -------------------------------------------------------
     RESUMEN GENERAL DEL RANGO
     ------------------------------------------------------- */

  resumen(desde, hasta) {
    const denom = this.denominador(desde, hasta);
    const eventos = this.eventosEnRango(desde, hasta);

    const graves = eventos.filter(
      (evento) => Number(evento.severity) >= 3
    ).length;

    const prevenibles = eventos.filter((evento) =>
      ["Sí", "Probablemente sí"].includes(evento.preventability)
    ).length;

    return {
      desde,
      hasta,
      dias: diasEntre(desde, hasta),

      anestesias: denom.anestesias,
      programadas: denom.programadas,
      suspendidas: denom.suspendidas,
      urgencias: denom.urgencias,
      periodos: denom.periodos,
      parciales: denom.parciales,

      eventos: eventos.length,
      graves,
      prevenibles,

      tasaGlobal: eventosPorMil(eventos.length, denom.anestesias),
      tasaGraves: eventosPorMil(graves, denom.anestesias),
      tasaSuspension: porcentaje(denom.suspendidas, denom.programadas),

      porComplicacion: this.porComplicacion(
        desde, hasta, denom.anestesias
      ),
      porCategoria: this.porCategoria(desde, hasta, denom.anestesias),
    };
  },

  /* -------------------------------------------------------
     FRASE EN CASTELLANO
     -------------------------------------------------------
     Convierte los números en la frase que se puede leer
     en voz alta en una sesión del servicio.
     ------------------------------------------------------- */

  frase(item, anestesias) {
    const nombre = this.plural(item.nombre, item.casos);

    if (!anestesias) {
      return (
        "Hubo " + item.casos + " " + nombre +
        ", pero no hay denominador registrado para este periodo."
      );
    }

    return (
      "Hubo " + item.casos + " " + nombre +
      " en " + milesLegible(anestesias) + " anestesias: " +
      tasaLegible(item.tasa) + " por cada 1.000."
    );
  },

  /*
    Pluraliza el nombre de la complicación para que la frase
    se pueda leer en voz alta sin sonar rara.

    Cuando la palabra no cae en una regla segura del castellano
    se usa «casos de …», que siempre queda bien escrito.
  */
  plural(nombre, cantidad) {
    const texto = String(nombre).toLowerCase();

    if (cantidad === 1) return texto;

    /* Nombres compuestos o con barra: no se pluralizan */
    if (/[\s/]/.test(texto)) return "casos de " + texto;

    /* Invariables: neumotórax, hemotórax */
    if (/[xs]$/.test(texto)) return "casos de " + texto;

    /* Agudas con tilde en la última sílaba: pierden la tilde
       al pluralizar (hipotensión → hipotensiones) */
    const tildadas = { "á": "a", "é": "e", "í": "i", "ó": "o", "ú": "u" };
    const aguda = /([áéíóú])([nls])$/.exec(texto);

    if (aguda) {
      return (
        texto.slice(0, -2) + tildadas[aguda[1]] + aguda[2] + "es"
      );
    }

    /* Terminadas en vocal simple: solo se agrega una ese */
    if (/[aeiou]$/.test(texto)) return texto + "s";

    /* Terminadas en zeta: la zeta pasa a ce */
    if (/z$/.test(texto)) return texto.slice(0, -1) + "ces";

    /* Consonantes que sí admiten -es */
    if (/[nlrdj]$/.test(texto)) return texto + "es";

    /* Extranjerismos y casos raros (shock, bypass…) */
    return "casos de " + texto;
  },

  /* -------------------------------------------------------
     EXPORTACIÓN DE INCIDENCIAS
     ------------------------------------------------------- */

  csv(resumen) {
    const encabezados = [
      "Complicacion", "Categoria", "Casos", "Casos_graves",
      "Anestesias", "Tasa_por_1000", "Cifra_estable",
      "Desde", "Hasta", "Dias",
    ];

    const filas = resumen.porComplicacion.map((item) => [
      item.nombre,
      item.categoria,
      item.casos,
      item.graves,
      resumen.anestesias,
      item.tasa,
      item.estable ? "SI" : "NO (menos de 5 casos)",
      resumen.desde,
      resumen.hasta,
      resumen.dias,
    ]);

    return armarCSV(encabezados, filas);
  },
};
