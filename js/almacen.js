/* =========================================================
   ANESTESIA SEGURA — ALMACÉN DEL TELÉFONO
   =========================================================

   Los reportes que esperan señal se guardan aquí.

   POR QUÉ EXISTE ESTE ARCHIVO
   ---------------------------
   El navegador ofrece dos gavetas:

   · La chica (localStorage): unos 5 MB. Rápida y sencilla,
     pero una fotografía ocupa 600 KB, así que con dos
     reportes con fotos ya no cabe nada más.

   · La grande (IndexedDB): cientos de megas. Es la que usan
     las aplicaciones que guardan fotos sin conexión.

   Aquí se usa la grande para los reportes pendientes, que es
   lo único que puede pesar. Lo demás sigue en la chica, que
   es más simple.

   Si el navegador no tiene la gaveta grande (modo privado de
   algunos teléfonos), se vuelve sola a la chica. Nunca se
   queda sin dónde guardar.

   PRIVACIDAD: igual que la gaveta chica. Lo guardado es
   privado de ese teléfono y de esta aplicación. No sale a
   internet ni lo puede leer otra página.
   ========================================================= */

const Almacen = {

  NOMBRE: "anestesia-segura",
  VERSION_BD: 1,
  TIENDA: "pendientes",
  LLAVE_RESPALDO: "anestesia-segura-pendientes",

  bd: null,
  disponible: null,      /* null = todavía no se sabe */
  persistente: false,

  /* -------------------------------------------------------
     ABRIR LA GAVETA GRANDE
     ------------------------------------------------------- */

  abrir() {
    if (this.bd) return Promise.resolve(this.bd);

    return new Promise((resolver) => {
      if (!("indexedDB" in window)) {
        this.disponible = false;
        resolver(null);
        return;
      }

      let peticion;

      try {
        peticion = indexedDB.open(this.NOMBRE, this.VERSION_BD);
      } catch (error) {
        /* Safari en modo privado puede lanzar aquí mismo */
        this.disponible = false;
        resolver(null);
        return;
      }

      peticion.onupgradeneeded = () => {
        const bd = peticion.result;

        if (!bd.objectStoreNames.contains(this.TIENDA)) {
          bd.createObjectStore(this.TIENDA, { keyPath: "uid" });
        }
      };

      peticion.onsuccess = () => {
        this.bd = peticion.result;
        this.disponible = true;
        resolver(this.bd);
      };

      peticion.onerror = () => {
        this.disponible = false;
        resolver(null);
      };

      /* Si el navegador no responde, no se cuelga la aplicación */
      setTimeout(() => {
        if (this.disponible === null) {
          this.disponible = false;
          resolver(null);
        }
      }, 3000);
    });
  },

  /* -------------------------------------------------------
     PEDIR QUE NO SE BORRE
     -------------------------------------------------------
     Algunos navegadores borran los datos de las páginas que
     no se usan en varios días. Con esto se pide que los
     reportes pendientes queden a salvo.

     Instalar la aplicación en la pantalla de inicio hace que
     el permiso se conceda casi siempre.
     ------------------------------------------------------- */

  async pedirPersistencia() {
    try {
      if (!navigator.storage || !navigator.storage.persist) return false;

      if (await navigator.storage.persisted()) {
        this.persistente = true;
        return true;
      }

      this.persistente = await navigator.storage.persist();
      return this.persistente;

    } catch (error) {
      return false;
    }
  },

  /* -------------------------------------------------------
     CUÁNTO ESPACIO QUEDA
     ------------------------------------------------------- */

  async espacio() {
    try {
      if (!navigator.storage || !navigator.storage.estimate) return null;

      const { usage, quota } = await navigator.storage.estimate();

      if (!quota) return null;

      return {
        usadoMB: Math.round((usage || 0) / 1048576),
        totalMB: Math.round(quota / 1048576),
        libreMB: Math.round((quota - (usage || 0)) / 1048576),
      };

    } catch (error) {
      return null;
    }
  },

  /* -------------------------------------------------------
     GUARDAR LA COLA COMPLETA
     -------------------------------------------------------
     Devuelve true solo si quedó guardada de verdad.
     ------------------------------------------------------- */

  async guardarPendientes(lista) {
    const bd = await this.abrir();

    if (!bd) return this.guardarEnGavetaChica(lista);

    return new Promise((resolver) => {
      let transaccion;

      try {
        transaccion = bd.transaction(this.TIENDA, "readwrite");
      } catch (error) {
        resolver(this.guardarEnGavetaChica(lista));
        return;
      }

      const tienda = transaccion.objectStore(this.TIENDA);

      tienda.clear();

      lista.forEach((tarea, posicion) => {
        /* Cada tarea necesita una llave propia */
        tienda.put({
          ...tarea,
          uid: tarea.uid || this.uidDeTarea(tarea, posicion),
          orden: posicion,
        });
      });

      transaccion.oncomplete = () => resolver(true);

      transaccion.onerror = () => {
        /* Si no cupo o falló, se intenta en la gaveta chica */
        resolver(this.guardarEnGavetaChica(lista));
      };

      transaccion.onabort = () => {
        resolver(this.guardarEnGavetaChica(lista));
      };
    });
  },

  /* -------------------------------------------------------
     LEER LA COLA
     ------------------------------------------------------- */

  async leerPendientes() {
    const bd = await this.abrir();

    if (!bd) return this.leerDeGavetaChica();

    return new Promise((resolver) => {
      let transaccion;

      try {
        transaccion = bd.transaction(this.TIENDA, "readonly");
      } catch (error) {
        resolver(this.leerDeGavetaChica());
        return;
      }

      const peticion = transaccion.objectStore(this.TIENDA).getAll();

      peticion.onsuccess = () => {
        const lista = (peticion.result || []).sort(
          (a, b) => (a.orden || 0) - (b.orden || 0)
        );

        /* Si la gaveta grande está vacía, quizá haya algo viejo
           en la chica esperando ser rescatado */
        if (lista.length === 0) {
          const viejos = this.leerDeGavetaChica();
          resolver(viejos.length > 0 ? viejos : []);
          return;
        }

        resolver(lista);
      };

      peticion.onerror = () => resolver(this.leerDeGavetaChica());
    });
  },

  /* -------------------------------------------------------
     VACIAR (al cerrar sesión)
     ------------------------------------------------------- */

  async vaciar() {
    try {
      localStorage.removeItem(this.LLAVE_RESPALDO);
    } catch (error) {
      /* sin consecuencias */
    }

    const bd = await this.abrir();
    if (!bd) return;

    try {
      const transaccion = bd.transaction(this.TIENDA, "readwrite");
      transaccion.objectStore(this.TIENDA).clear();
    } catch (error) {
      /* sin consecuencias */
    }
  },

  /* -------------------------------------------------------
     RESPALDO EN LA GAVETA CHICA
     ------------------------------------------------------- */

  guardarEnGavetaChica(lista) {
    try {
      localStorage.setItem(this.LLAVE_RESPALDO, JSON.stringify(lista));
      return true;
    } catch (error) {
      return false;
    }
  },

  leerDeGavetaChica() {
    try {
      const crudo = localStorage.getItem(this.LLAVE_RESPALDO);
      return crudo ? JSON.parse(crudo) : [];
    } catch (error) {
      return [];
    }
  },

  /* -------------------------------------------------------
     RESCATE DE VERSIONES ANTERIORES
     -------------------------------------------------------
     Hasta la versión 1.2.2 los pendientes vivían dentro del
     bloque general de localStorage. Se traen a la gaveta
     grande sin perder ninguno.
     ------------------------------------------------------- */

  async rescatarDeVersionAnterior(pendientesViejos) {
    if (!pendientesViejos || pendientesViejos.length === 0) return 0;

    const actuales = await this.leerPendientes();

    /* No se duplica lo que ya esté rescatado */
    const conocidos = new Set(
      actuales.map((tarea) => this.uidDeTarea(tarea, -1))
    );

    const nuevos = pendientesViejos.filter(
      (tarea) => !conocidos.has(this.uidDeTarea(tarea, -1))
    );

    if (nuevos.length === 0) return 0;

    await this.guardarPendientes([...actuales, ...nuevos]);

    return nuevos.length;
  },

  /* Identificador estable de una tarea de la cola */
  uidDeTarea(tarea, posicion) {
    const datos = tarea.datos || {};

    const propio =
      (datos.evento && datos.evento.uid) ||
      (datos.actividad && datos.actividad.uid) ||
      (datos.idEvento && datos.idEvento + "-" + (tarea.creado || ""));

    if (propio) return String(propio);

    return (
      String(tarea.accion || "tarea") +
      "-" +
      String(tarea.creado || "") +
      "-" +
      posicion
    );
  },
};
