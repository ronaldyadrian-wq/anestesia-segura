/* =========================================================
   ANESTESIA SEGURA — SERVIDOR (GOOGLE APPS SCRIPT)
   =========================================================

   Este código vive DENTRO de la hoja de cálculo de Google.
   Se encarga de:

     · verificar correos y contraseñas
     · guardar los eventos y la actividad quirúrgica
     · subir las fotografías a una carpeta de Drive
     · devolver la información a la aplicación

   SOBRE LAS CONTRASEÑAS
   ---------------------
   Nunca se guarda la contraseña. Se guarda su "huella"
   (hash SHA-256 con una sal única por usuario). De la
   huella no se puede sacar la contraseña de vuelta,
   ni siquiera desde esta hoja.

   Por eso una contraseña olvidada NO se puede recuperar:
   solo se puede restablecer con una nueva clave temporal.

   Instrucciones completas en GUIA-INSTALACION.md

   ⚠️  Antes de usarlo por primera vez ejecute una sola vez
       la función  PRIMERA_VEZ()  desde el menú Ejecutar.
   ========================================================= */


/* =========================================================
   CONFIGURACIÓN
   ========================================================= */

var HOJA_USUARIOS  = 'Usuarios';
var HOJA_EVENTOS   = 'Eventos';
var HOJA_ACTIVIDAD = 'Actividad';
var HOJA_ADDENDA   = 'Addenda';
var HOJA_REGISTRO  = 'Registro de acceso';

/* =========================================================
   CARPETAS EN SU DRIVE
   =========================================================

   Todo se guarda JUNTO a esta hoja de cálculo, en las
   carpetas que usted ya tenga creadas ahí.

   Si la carpeta no existe, el script la crea con el primer
   nombre de la lista. Si usted la llamó de otra forma,
   agregue su nombre a la lista de abajo.

   Para ver qué carpetas detectó, use el menú
   «Anestesia Segura → Ver carpetas».
   ========================================================= */

var NOMBRES_CARPETA_FOTOS = [
  'Fotos', 'fotos', 'Fotografías', 'Fotografias', 'FOTOS'
];

var NOMBRES_CARPETA_RESPALDOS = [
  'Respaldos', 'respaldos', 'Respaldo', 'Backups', 'RESPALDOS'
];

/* Cuántos respaldos se conservan antes de borrar los más viejos */
var RESPALDOS_A_CONSERVAR = 12;

/* Duración de la sesión iniciada: 30 días */
var DURACION_SESION_MS = 30 * 24 * 60 * 60 * 1000;

/* Duración de una clave temporal: 72 horas */
var DURACION_TEMPORAL_MS = 72 * 60 * 60 * 1000;

/* Intentos fallidos antes de bloquear, y cuánto dura el bloqueo */
var INTENTOS_MAXIMOS = 5;
var BLOQUEO_MS = 15 * 60 * 1000;

/* Largo mínimo de una contraseña definida por la persona */
var LARGO_MINIMO_CLAVE = 8;


/* =========================================================
   ENCABEZADOS DE CADA HOJA
   ========================================================= */

var COLUMNAS_USUARIOS = [
  'ID', 'Nombre', 'Correo', 'Rol', 'Activo',
  'Huella', 'Sal', 'Debe_cambiar', 'Temporal_expira',
  'Intentos_fallidos', 'Bloqueado_hasta',
  'Ultimo_ingreso', 'Creado', 'Creado_por'
];

var COLUMNAS_EVENTOS = [
  'ID', 'Fecha_evento', 'Iniciales', 'Edad', 'Unidad_edad', 'Sexo',
  'Peso_kg', 'Talla_cm', 'ASA', 'Comorbilidades', 'Ubicacion',
  'Especialidad', 'Procedimiento', 'Urgencia', 'Tecnica', 'Fase',
  'Tipo_evento', 'Complicacion_primaria', 'Todas_complicaciones',
  'Gravedad', 'Severidad', 'Intervenciones', 'Outcome',
  'Preventabilidad', 'Narrativa', 'Fotografias',
  'Reportado_por', 'Rol_reportante', 'Fecha_registro',
  'DATOS_COMPLETOS', 'Huella_envio'
];

var COLUMNAS_ACTIVIDAD = [
  'ID', 'Desde', 'Hasta', 'Dias', 'Programadas', 'Realizadas',
  'Suspendidas', 'Urgencias', 'Motivos_suspension',
  'Registrado_por', 'Rol', 'Fecha_registro',
  'DATOS_COMPLETOS', 'Huella_envio'
];

var COLUMNAS_ADDENDA = [
  'ID_evento', 'Texto', 'Autor', 'Rol', 'Fecha'
];

var COLUMNAS_REGISTRO = [
  'Fecha', 'Nombre', 'Rol', 'Accion', 'Detalle'
];


/* =========================================================
   PUNTO DE ENTRADA
   ========================================================= */

function doPost(e) {
  try {
    var peticion = JSON.parse(e.postData.contents);
    var accion = peticion.accion;
    var datos = peticion.datos || {};
    var token = peticion.token || '';

    /* Acciones que no necesitan sesión iniciada */
    if (accion === 'entrar') {
      return responder(true, entrar(datos.correo, datos.clave));
    }

    var sesion = verificarToken(token);

    if (!sesion) {
      return responder(false, null, 'SESION_INVALIDA');
    }

    switch (accion) {

      case 'cambiarClave':
        return responder(
          true,
          cambiarClave(sesion, datos.claveActual, datos.claveNueva)
        );

      case 'sincronizar':
        return responder(true, sincronizar(sesion));

      case 'guardarEvento':
        return responder(true, guardarEvento(sesion, datos.evento));

      case 'guardarActividad':
        exigirGestion(sesion);
        return responder(true, guardarActividad(sesion, datos.actividad));

      case 'agregarAddendum':
        return responder(
          true,
          agregarAddendum(sesion, datos.idEvento, datos.texto)
        );

      case 'verMiniaturas':
        return responder(true, verMiniaturas(sesion, datos.idEvento));

      case 'verFoto':
        return responder(
          true,
          verFoto(sesion, datos.idEvento, datos.idFoto)
        );

      case 'listarUsuarios':
        exigirGestion(sesion);
        return responder(true, listarUsuarios());

      case 'crearUsuario':
        exigirGestion(sesion);
        return responder(true, crearUsuario(sesion, datos.usuario));

      case 'cambiarEstadoUsuario':
        exigirGestion(sesion);
        return responder(
          true,
          cambiarEstadoUsuario(sesion, datos.id, datos.activo)
        );

      case 'restablecerClave':
        exigirGestion(sesion);
        return responder(true, restablecerClave(sesion, datos.id));

      case 'eliminarUsuario':
        exigirGestion(sesion);
        return responder(true, eliminarUsuario(sesion, datos.id));

      default:
        return responder(false, null, 'ACCION_DESCONOCIDA');
    }

  } catch (error) {
    return responder(false, null, String(error.message || error));
  }
}

/*
  Permite comprobar desde el navegador que el script vive Y qué
  versión está publicada. Sin esto no hay forma de saber desde
  fuera si una actualización quedó implementada o se guardó pero
  no se implementó, que es el error más fácil de cometer.

  Al cambiar este archivo, suba también VERSION_SCRIPT.
*/
var VERSION_SCRIPT = '1.6.2';

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({
      ok: true,
      mensaje: 'Anestesia Segura — servidor activo',
      version: VERSION_SCRIPT,
      hora: new Date().toISOString()
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

function responder(ok, datos, error) {
  return ContentService
    .createTextOutput(JSON.stringify({
      ok: ok,
      datos: datos || null,
      error: error || null
    }))
    .setMimeType(ContentService.MimeType.JSON);
}


/* =========================================================
   HUELLA DE CONTRASEÑA
   =========================================================

   huella = SHA-256( sal + contraseña )

   La sal es un texto aleatorio distinto para cada persona.
   Sirve para que dos personas con la misma contraseña
   tengan huellas diferentes.
   ========================================================= */

function nuevaSal() {
  return Utilities.getUuid().replace(/-/g, '');
}

function calcularHuella(clave, sal) {
  var bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    String(sal) + String(clave),
    Utilities.Charset.UTF_8
  );

  return bytes.map(function (b) {
    return ('0' + (b & 0xFF).toString(16)).slice(-2);
  }).join('');
}

/* Comparación que no delata cuánto coincide */
function huellasIguales(a, b) {
  a = String(a || '');
  b = String(b || '');

  if (a.length !== b.length) return false;

  var diferencia = 0;

  for (var i = 0; i < a.length; i++) {
    diferencia |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return diferencia === 0;
}

/* Clave temporal legible, fácil de dictar por teléfono */
function generarClaveTemporal() {
  var letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ';   /* sin I ni O */
  var numeros = '23456789';                   /* sin 0 ni 1 */
  var texto = '';

  for (var i = 0; i < 4; i++) {
    texto += letras.charAt(Math.floor(Math.random() * letras.length));
  }

  texto += '-';

  for (var j = 0; j < 4; j++) {
    texto += numeros.charAt(Math.floor(Math.random() * numeros.length));
  }

  return texto;
}


/* =========================================================
   SESIONES
   ========================================================= */

function claveSecreta() {
  var propiedades = PropertiesService.getScriptProperties();
  var clave = propiedades.getProperty('CLAVE_FIRMA');

  if (!clave) {
    clave = Utilities.getUuid() + Utilities.getUuid();
    propiedades.setProperty('CLAVE_FIRMA', clave);
  }

  return clave;
}

function firmar(texto) {
  var firma = Utilities.computeHmacSha256Signature(texto, claveSecreta());
  return Utilities.base64EncodeWebSafe(firma);
}

function crearToken(usuario) {
  var expira = new Date().getTime() + DURACION_SESION_MS;
  var cuerpo = usuario.id + '|' + usuario.rol + '|' + expira;
  return Utilities.base64EncodeWebSafe(cuerpo) + '.' + firmar(cuerpo);
}

function verificarToken(token) {
  if (!token) return null;

  var partes = String(token).split('.');
  if (partes.length !== 2) return null;

  var cuerpo;
  try {
    cuerpo = Utilities.newBlob(
      Utilities.base64DecodeWebSafe(partes[0])
    ).getDataAsString();
  } catch (error) {
    return null;
  }

  if (!huellasIguales(firmar(cuerpo), partes[1])) return null;

  var campos = cuerpo.split('|');
  if (campos.length !== 3) return null;

  if (new Date().getTime() > Number(campos[2])) return null;

  var usuario = buscarUsuarioPorId(campos[0]);
  if (!usuario || usuario.activo === false) return null;

  return {
    id: usuario.id,
    nombre: usuario.nombre,
    correo: usuario.correo,
    rol: usuario.rol,
    debeCambiar: usuario.debeCambiar
  };
}

function esGestion(rol) {
  return ['ADMIN', 'JEFATURA_CLINICA', 'JEFATURA_ADMINISTRATIVA']
    .indexOf(rol) >= 0;
}

function exigirGestion(sesion) {
  if (!esGestion(sesion.rol)) {
    throw new Error('SIN_PERMISO');
  }
}


/* =========================================================
   ENTRAR
   ========================================================= */

function entrar(correo, clave) {
  var buscado = String(correo || '').trim().toLowerCase();

  if (!buscado || !clave) throw new Error('CREDENCIALES_INVALIDAS');

  var bloqueo = LockService.getScriptLock();
  bloqueo.waitLock(20000);

  try {
    var hoja = obtenerHoja(HOJA_USUARIOS, COLUMNAS_USUARIOS);
    var valores = hoja.getDataRange().getValues();
    var fila = -1;
    var usuario = null;

    for (var i = 1; i < valores.length; i++) {
      if (String(valores[i][2]).trim().toLowerCase() === buscado) {
        fila = i + 1;
        usuario = filaAUsuario(valores[i]);
        break;
      }
    }

    /*
      Si el correo no existe se responde lo mismo que si la
      contraseña fuera incorrecta, para no revelar quién
      está registrado.
    */
    if (!usuario) throw new Error('CREDENCIALES_INVALIDAS');

    if (usuario.activo === false) throw new Error('USUARIO_INACTIVO');

    var ahora = new Date().getTime();

    /* ¿Está bloqueado por intentos fallidos? */
    if (usuario.bloqueadoHasta && ahora < usuario.bloqueadoHasta) {
      var minutos = Math.ceil((usuario.bloqueadoHasta - ahora) / 60000);
      throw new Error('BLOQUEADO_' + minutos);
    }

    /* ¿Es una clave temporal ya vencida? */
    if (
      usuario.debeCambiar &&
      usuario.temporalExpira &&
      ahora > usuario.temporalExpira
    ) {
      throw new Error('TEMPORAL_VENCIDA');
    }

    var huella = calcularHuella(clave, usuario.sal);

    if (!huellasIguales(huella, usuario.huella)) {
      var fallos = Number(usuario.intentosFallidos || 0) + 1;

      hoja.getRange(fila, 10).setValue(fallos);

      if (fallos >= INTENTOS_MAXIMOS) {
        hoja.getRange(fila, 11).setValue(ahora + BLOQUEO_MS);
        hoja.getRange(fila, 10).setValue(0);

        anotar(
          usuario.nombre, usuario.rol, 'Bloqueo por intentos fallidos', ''
        );

        throw new Error('BLOQUEADO_' + Math.ceil(BLOQUEO_MS / 60000));
      }

      throw new Error(
        'CREDENCIALES_INVALIDAS_' + (INTENTOS_MAXIMOS - fallos)
      );
    }

    /* Entrada correcta: se limpian los contadores */
    hoja.getRange(fila, 10).setValue(0);
    hoja.getRange(fila, 11).setValue('');
    hoja.getRange(fila, 12).setValue(new Date().toISOString());

    anotar(usuario.nombre, usuario.rol, 'Ingreso', '');

    return {
      token: crearToken(usuario),
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
      debeCambiar: usuario.debeCambiar === true
    };

  } finally {
    bloqueo.releaseLock();
  }
}


/* =========================================================
   CAMBIAR LA PROPIA CONTRASEÑA
   ========================================================= */

function cambiarClave(sesion, claveActual, claveNueva) {
  if (!claveNueva || String(claveNueva).length < LARGO_MINIMO_CLAVE) {
    throw new Error('CLAVE_CORTA');
  }

  if (String(claveActual) === String(claveNueva)) {
    throw new Error('CLAVE_REPETIDA');
  }

  var bloqueo = LockService.getScriptLock();
  bloqueo.waitLock(20000);

  try {
    var hoja = obtenerHoja(HOJA_USUARIOS, COLUMNAS_USUARIOS);
    var valores = hoja.getDataRange().getValues();

    for (var i = 1; i < valores.length; i++) {
      if (String(valores[i][0]) !== String(sesion.id)) continue;

      var usuario = filaAUsuario(valores[i]);

      var huellaActual = calcularHuella(claveActual, usuario.sal);

      if (!huellasIguales(huellaActual, usuario.huella)) {
        throw new Error('CLAVE_ACTUAL_INCORRECTA');
      }

      var sal = nuevaSal();
      var fila = i + 1;

      hoja.getRange(fila, 6).setValue(calcularHuella(claveNueva, sal));
      hoja.getRange(fila, 7).setValue(sal);
      hoja.getRange(fila, 8).setValue(false);   /* ya no debe cambiar */
      hoja.getRange(fila, 9).setValue('');      /* sin expiración */
      hoja.getRange(fila, 10).setValue(0);
      hoja.getRange(fila, 11).setValue('');

      anotar(sesion.nombre, sesion.rol, 'Cambio de contraseña', '');

      return { ok: true };
    }

    throw new Error('USUARIO_NO_ENCONTRADO');

  } finally {
    bloqueo.releaseLock();
  }
}


/* =========================================================
   USUARIOS
   ========================================================= */

function filaAUsuario(fila) {
  return {
    id: String(fila[0]),
    nombre: String(fila[1]),
    correo: String(fila[2]).trim().toLowerCase(),
    rol: String(fila[3]),
    activo: fila[4] !== false && fila[4] !== 'NO',
    huella: String(fila[5]),
    sal: String(fila[6]),
    debeCambiar: fila[7] === true || fila[7] === 'SI',
    temporalExpira: fila[8] ? Number(fila[8]) : 0,
    intentosFallidos: Number(fila[9] || 0),
    bloqueadoHasta: fila[10] ? Number(fila[10]) : 0,
    ultimoIngreso: fila[11] ? String(fila[11]) : '',
    creado: fila[12] ? String(fila[12]) : ''
  };
}

function leerUsuarios() {
  var hoja = obtenerHoja(HOJA_USUARIOS, COLUMNAS_USUARIOS);
  var valores = hoja.getDataRange().getValues();
  var lista = [];

  for (var i = 1; i < valores.length; i++) {
    if (!valores[i][0]) continue;
    lista.push(filaAUsuario(valores[i]));
  }

  return lista;
}

function buscarUsuarioPorId(id) {
  var usuarios = leerUsuarios();

  for (var i = 0; i < usuarios.length; i++) {
    if (usuarios[i].id === String(id)) return usuarios[i];
  }

  return null;
}

/*
  La aplicación nunca recibe huellas ni sales.
  Solo lo necesario para mostrar la lista.
*/
function listarUsuarios() {
  var eventos = contarEventosPorAutor();

  return leerUsuarios().map(function (usuario) {
    return {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
      activo: usuario.activo,
      debeCambiar: usuario.debeCambiar,
      ultimoIngreso: usuario.ultimoIngreso,
      creado: usuario.creado,
      reportes: eventos[usuario.nombre] || 0
    };
  });
}

function contarEventosPorAutor() {
  var hoja = obtenerHoja(HOJA_EVENTOS, COLUMNAS_EVENTOS);
  var ultima = hoja.getLastRow();
  var conteo = {};

  if (ultima < 2) return conteo;

  var columna = COLUMNAS_EVENTOS.indexOf('Reportado_por') + 1;
  var valores = hoja.getRange(2, columna, ultima - 1, 1).getValues();

  valores.forEach(function (fila) {
    var autor = String(fila[0] || '');
    if (autor) conteo[autor] = (conteo[autor] || 0) + 1;
  });

  return conteo;
}

function crearUsuario(sesion, usuario) {
  if (!usuario || !usuario.nombre || !usuario.correo) {
    throw new Error('DATOS_INCOMPLETOS');
  }

  var correo = String(usuario.correo).trim().toLowerCase();

  if (correo.indexOf('@') < 1) throw new Error('CORREO_INVALIDO');

  var existentes = leerUsuarios();

  for (var i = 0; i < existentes.length; i++) {
    if (existentes[i].correo === correo) {
      throw new Error('CORREO_EN_USO');
    }
  }

  var claveTemporal = generarClaveTemporal();
  var sal = nuevaSal();

  var bloqueo = LockService.getScriptLock();
  bloqueo.waitLock(20000);

  try {
    obtenerHoja(HOJA_USUARIOS, COLUMNAS_USUARIOS).appendRow([
      'U' + new Date().getTime(),
      usuario.nombre.trim(),
      correo,
      usuario.rol,
      true,
      calcularHuella(claveTemporal, sal),
      sal,
      true,                                          /* debe cambiar */
      new Date().getTime() + DURACION_TEMPORAL_MS,   /* expira */
      0,
      '',
      '',
      new Date().toISOString(),
      sesion.nombre
    ]);

  } finally {
    bloqueo.releaseLock();
  }

  anotar(sesion.nombre, sesion.rol, 'Crear usuario', usuario.nombre);

  /*
    Esta es la única vez que la clave temporal viaja en claro.
    Después ya no existe en ningún lado, solo su huella.

    Se devuelve además la lista actualizada, para que la
    aplicación no tenga que pedirla en una segunda llamada:
    cada viaje a Google cuesta un par de segundos.
  */
  return {
    claveTemporal: claveTemporal,
    correo: correo,
    horasValida: Math.round(DURACION_TEMPORAL_MS / 3600000),
    usuarios: listarUsuarios()
  };
}

function restablecerClave(sesion, id) {
  var claveTemporal = generarClaveTemporal();
  var sal = nuevaSal();

  var bloqueo = LockService.getScriptLock();
  bloqueo.waitLock(20000);

  try {
    var hoja = obtenerHoja(HOJA_USUARIOS, COLUMNAS_USUARIOS);
    var valores = hoja.getDataRange().getValues();

    for (var i = 1; i < valores.length; i++) {
      if (String(valores[i][0]) !== String(id)) continue;

      var fila = i + 1;

      hoja.getRange(fila, 6).setValue(calcularHuella(claveTemporal, sal));
      hoja.getRange(fila, 7).setValue(sal);
      hoja.getRange(fila, 8).setValue(true);
      hoja.getRange(fila, 9)
          .setValue(new Date().getTime() + DURACION_TEMPORAL_MS);
      hoja.getRange(fila, 10).setValue(0);
      hoja.getRange(fila, 11).setValue('');

      anotar(
        sesion.nombre, sesion.rol,
        'Restablecer contraseña', String(valores[i][1])
      );

      return {
        claveTemporal: claveTemporal,
        correo: String(valores[i][2]),
        nombre: String(valores[i][1]),
        horasValida: Math.round(DURACION_TEMPORAL_MS / 3600000),
        usuarios: listarUsuarios()
      };
    }

    throw new Error('USUARIO_NO_ENCONTRADO');

  } finally {
    bloqueo.releaseLock();
  }
}

function cambiarEstadoUsuario(sesion, id, activo) {
  var hoja = obtenerHoja(HOJA_USUARIOS, COLUMNAS_USUARIOS);
  var valores = hoja.getDataRange().getValues();

  for (var i = 1; i < valores.length; i++) {
    if (String(valores[i][0]) !== String(id)) continue;

    if (String(id) === String(sesion.id) && !activo) {
      throw new Error('NO_PUEDE_DESACTIVARSE');
    }

    hoja.getRange(i + 1, 5).setValue(activo === true);

    anotar(
      sesion.nombre, sesion.rol,
      activo ? 'Activar usuario' : 'Desactivar usuario',
      String(valores[i][1])
    );

    return { ok: true, usuarios: listarUsuarios() };
  }

  throw new Error('USUARIO_NO_ENCONTRADO');
}

/*
  Solo se borra de verdad a quien nunca reportó nada.
  Si ya tiene reportes, borrarlo dejaría registros firmados
  por alguien que no existe, y la trazabilidad se rompe.
*/
function eliminarUsuario(sesion, id) {
  if (String(id) === String(sesion.id)) {
    throw new Error('NO_PUEDE_ELIMINARSE');
  }

  var bloqueo = LockService.getScriptLock();
  bloqueo.waitLock(20000);

  try {
    var hoja = obtenerHoja(HOJA_USUARIOS, COLUMNAS_USUARIOS);
    var valores = hoja.getDataRange().getValues();

    for (var i = 1; i < valores.length; i++) {
      if (String(valores[i][0]) !== String(id)) continue;

      var nombre = String(valores[i][1]);
      var conteo = contarEventosPorAutor();

      if ((conteo[nombre] || 0) > 0) {
        throw new Error('TIENE_REPORTES_' + conteo[nombre]);
      }

      hoja.deleteRow(i + 1);

      anotar(sesion.nombre, sesion.rol, 'Eliminar usuario', nombre);

      return { ok: true, nombre: nombre, usuarios: listarUsuarios() };
    }

    throw new Error('USUARIO_NO_ENCONTRADO');

  } finally {
    bloqueo.releaseLock();
  }
}


/* =========================================================
   SINCRONIZACIÓN
   ========================================================= */

function sincronizar(sesion) {
  var eventos = leerEventos();
  var addenda = leerAddenda();

  eventos.forEach(function (evento) {
    evento.addenda = addenda.filter(function (nota) {
      return nota.idEvento === evento.id;
    });
  });

  if (!esGestion(sesion.rol)) {
    eventos = eventos.filter(function (evento) {
      return evento.createdBy === sesion.nombre;
    });

    return { eventos: eventos, actividad: [], usuarios: [] };
  }

  return {
    eventos: eventos,
    actividad: leerActividad(),
    usuarios: listarUsuarios()
  };
}

function leerEventos() {
  var hoja = obtenerHoja(HOJA_EVENTOS, COLUMNAS_EVENTOS);
  var valores = hoja.getDataRange().getValues();
  var columnaJSON = columnaDe(hoja, 'DATOS_COMPLETOS') - 1;
  var lista = [];

  for (var i = 1; i < valores.length; i++) {
    if (!valores[i][0]) continue;

    try {
      lista.push(JSON.parse(valores[i][columnaJSON]));
    } catch (error) {
      lista.push({
        id: String(valores[i][0]),
        eventDate: String(valores[i][1]),
        specialty: String(valores[i][11]),
        procedure: String(valores[i][12]),
        primaryComplication: String(valores[i][17]),
        severity: Number(valores[i][19]) || 0,
        severityLabel: String(valores[i][20]),
        createdBy: String(valores[i][26]),
        complications: [],
        anesthesiaTechniques: []
      });
    }
  }

  return lista.reverse();
}

function leerActividad() {
  var hoja = obtenerHoja(HOJA_ACTIVIDAD, COLUMNAS_ACTIVIDAD);
  var valores = hoja.getDataRange().getValues();
  var columnaJSON = columnaDe(hoja, 'DATOS_COMPLETOS') - 1;
  var lista = [];

  for (var i = 1; i < valores.length; i++) {
    if (!valores[i][0]) continue;

    try {
      lista.push(JSON.parse(valores[i][columnaJSON]));
    } catch (error) {
      lista.push({
        id: String(valores[i][0]),
        desde: String(valores[i][1]),
        hasta: String(valores[i][2]),
        scheduled: Number(valores[i][4]) || 0,
        completed: Number(valores[i][5]) || 0,
        cancelled: Number(valores[i][6]) || 0,
        emergency: Number(valores[i][7]) || 0,
        cancellationReasons: {}
      });
    }
  }

  return lista.reverse();
}

function leerAddenda() {
  var hoja = obtenerHoja(HOJA_ADDENDA, COLUMNAS_ADDENDA);
  var valores = hoja.getDataRange().getValues();
  var lista = [];

  for (var i = 1; i < valores.length; i++) {
    if (!valores[i][0]) continue;

    lista.push({
      idEvento: String(valores[i][0]),
      texto: String(valores[i][1]),
      autor: String(valores[i][2]),
      rol: String(valores[i][3]),
      fecha: String(valores[i][4])
    });
  }

  return lista;
}


/* =========================================================
   GUARDAR UN EVENTO
   ========================================================= */

function guardarEvento(sesion, evento) {
  if (!evento || !evento.id) throw new Error('EVENTO_INVALIDO');

  var bloqueo = LockService.getScriptLock();
  bloqueo.waitLock(30000);

  try {
    var hoja = obtenerHoja(HOJA_EVENTOS, COLUMNAS_EVENTOS);

    /*
      Si este reporte ya llegó antes (doble toque, reintento por
      señal intermitente), se devuelve el que ya está guardado
      en lugar de crear un duplicado.
    */
    var yaGuardado = filaConHuella(hoja, evento.uid);

    if (yaGuardado > 0) {
      var columnaJSON = columnaDe(hoja, 'DATOS_COMPLETOS');

      try {
        var existente = JSON.parse(
          hoja.getRange(yaGuardado, columnaJSON).getValue()
        );
        existente.duplicadoEvitado = true;
        return existente;
      } catch (error) {
        return evento;
      }
    }

    if (existeId(hoja, evento.id)) {
      evento.id = nuevoIdEvento(hoja);
    }

    evento.createdBy = sesion.nombre;
    evento.createdByRole = sesion.rol;
    evento.createdAt = evento.createdAt || new Date().toISOString();
    evento.immutable = true;

    evento.photos = subirFotos(evento.photos, evento.id);

    hoja.appendRow([
      evento.id,
      evento.eventDate,
      '',                       /* Iniciales: ya no se registran */
      evento.age,
      evento.ageUnit,
      evento.sex,
      evento.weight,
      evento.height || '',
      evento.asa,
      comorbilidadesConAlergias(evento),
      evento.location,
      evento.specialty,
      evento.procedure,
      evento.urgency,
      (evento.anesthesiaTechniques || []).join(' | '),
      evento.phase,
      evento.eventType,
      evento.primaryComplication,
      (evento.complications || []).map(function (c) {
        return c.category + ': ' + c.name;
      }).join(' | '),
      evento.severity,
      evento.severityLabel,
      (evento.interventions || []).join(' | '),
      evento.outcome,
      evento.preventability,
      evento.narrative,
      (evento.photos || []).map(function (f) {
        return f.url;
      }).join(' | '),
      evento.createdBy,
      evento.createdByRole,
      evento.createdAt,
      JSON.stringify(evento),
      evento.uid || ''
    ]);

  } finally {
    bloqueo.releaseLock();
  }

  anotar(sesion.nombre, sesion.rol, 'Registrar evento', evento.id);

  return evento;
}

/*
  Arma la columna «Comorbilidades» con el detalle de las alergias
  dentro, para poder leerlo todo de un vistazo en la hoja:

    Respiratoria | Alergias: penicilina, látex

  Tiene que decir exactamente lo mismo que la aplicación
  (ver comorbilidadesConAlergias en js/nucleo.js).
*/
var COMORBILIDAD_ALERGIAS = 'Alergias';

function comorbilidadesConAlergias(evento) {
  var lista = evento.comorbidities || [];
  var alergias = String(evento.allergies || '').trim();

  return lista.map(function (item) {
    return item === COMORBILIDAD_ALERGIAS && alergias
      ? item + ': ' + alergias
      : item;
  }).join(' | ');
}

function existeId(hoja, id) {
  var ultima = hoja.getLastRow();
  if (ultima < 2) return false;

  var valores = hoja.getRange(2, 1, ultima - 1, 1).getValues();

  for (var i = 0; i < valores.length; i++) {
    if (String(valores[i][0]) === String(id)) return true;
  }

  return false;
}

function nuevoIdEvento(hoja) {
  var numero = Math.max(hoja.getLastRow(), 1);
  var anio = new Date().getFullYear();
  var id;

  do {
    numero++;
    id = 'AE-' + anio + '-' + ('000000' + numero).slice(-6);
  } while (existeId(hoja, id));

  return id;
}


/* =========================================================
   FOTOGRAFÍAS EN DRIVE
   ========================================================= */

/*
  La carpeta donde vive esta hoja de cálculo. Todo lo demás
  se guarda ahí dentro, para que no queden archivos sueltos
  por el Drive.
*/
function carpetaDelLibro() {
  var id = SpreadsheetApp.getActiveSpreadsheet().getId();
  var padres = DriveApp.getFileById(id).getParents();

  return padres.hasNext() ? padres.next() : DriveApp.getRootFolder();
}

/*
  Busca una subcarpeta por cualquiera de sus nombres posibles.
  Si no encuentra ninguna, la crea con el primer nombre.
*/
function subcarpeta(nombresPosibles) {
  var raiz = carpetaDelLibro();
  var carpetas = raiz.getFolders();

  while (carpetas.hasNext()) {
    var carpeta = carpetas.next();
    var nombre = carpeta.getName().trim();

    for (var i = 0; i < nombresPosibles.length; i++) {
      if (nombre.toLowerCase() === nombresPosibles[i].toLowerCase()) {
        return carpeta;
      }
    }
  }

  return raiz.createFolder(nombresPosibles[0]);
}

function carpetaFotos() {
  return subcarpeta(NOMBRES_CARPETA_FOTOS);
}

function carpetaRespaldos() {
  return subcarpeta(NOMBRES_CARPETA_RESPALDOS);
}

function subirFotos(fotos, idEvento) {
  if (!fotos || fotos.length === 0) return [];

  var carpeta = carpetaFotos();
  var resultado = [];

  for (var i = 0; i < fotos.length; i++) {
    var foto = fotos[i];

    if (foto.url) {
      resultado.push({ url: foto.url, nombre: foto.nombre || '' });
      continue;
    }

    if (!foto.datos) continue;

    try {
      var partes = String(foto.datos).split(',');
      var bytes = Utilities.base64Decode(partes[1]);

      var blob = Utilities.newBlob(
        bytes, 'image/jpeg', idEvento + '-foto-' + (i + 1) + '.jpg'
      );

      var archivo = carpeta.createFile(blob);
      archivo.setDescription('Evento ' + idEvento);

      resultado.push({
        url: archivo.getUrl(),
        id: archivo.getId(),
        nombre: archivo.getName()
      });

    } catch (error) {
      resultado.push({ error: String(error.message || error) });
    }
  }

  return resultado;
}


/* =========================================================
   VER FOTOGRAFÍAS DESDE LA APLICACIÓN
   =========================================================

   Las fotografías siguen siendo PRIVADAS en Drive: nunca se
   comparten ni se hacen públicas. Este script hace de portero:
   solo entrega una fotografía a quien tiene sesión válida Y
   permiso para ver ese reporte.

   REGLA DE SEGURIDAD QUE NO SE DEBE TOCAR
   ---------------------------------------
   Nunca se entrega un archivo por su identificador a secas.
   Primero se comprueba que ese identificador esté entre las
   fotografías del reporte pedido, y que quien pide pueda ver
   ese reporte. Sin eso, cualquiera con sesión podría leer
   cualquier archivo del Drive del dueño de la hoja.
   ========================================================= */

/*
  Devuelve el evento solo si esta persona puede verlo.
  Jefatura ve todos; el resto, únicamente los suyos.
*/
function eventoVisiblePara(sesion, idEvento) {
  if (!idEvento) throw new Error('EVENTO_INVALIDO');

  var eventos = leerEventos();
  var encontrado = null;

  for (var i = 0; i < eventos.length; i++) {
    if (eventos[i].id === String(idEvento)) {
      encontrado = eventos[i];
      break;
    }
  }

  if (!encontrado) throw new Error('EVENTO_NO_ENCONTRADO');

  if (!esGestion(sesion.rol) && encontrado.createdBy !== sesion.nombre) {
    throw new Error('SIN_PERMISO');
  }

  return encontrado;
}

/* Saca el identificador de Drive de una fotografía guardada */
function idDeFoto(foto) {
  if (!foto) return '';
  if (foto.id) return String(foto.id);

  /* Compatibilidad: fotos viejas que solo guardaron el enlace */
  var enlace = String(foto.url || '');
  var trozo = enlace.match(/[-\w]{25,}/);

  return trozo ? trozo[0] : '';
}

/*
  Miniaturas de todas las fotografías de un reporte, en una
  sola llamada. Pesan poco y sirven para la galería.
*/
function verMiniaturas(sesion, idEvento) {
  var evento = eventoVisiblePara(sesion, idEvento);
  var fotos = evento.photos || [];
  var resultado = [];

  for (var i = 0; i < fotos.length; i++) {
    var id = idDeFoto(fotos[i]);
    if (!id) continue;

    var item = { id: id, numero: i + 1 };

    try {
      var archivo = DriveApp.getFileById(id);
      var miniatura = archivo.getThumbnail();

      if (miniatura) {
        item.datos =
          'data:' + miniatura.getContentType() + ';base64,' +
          Utilities.base64Encode(miniatura.getBytes());
      }

      item.nombre = archivo.getName();
      item.pesoKB = Math.round(archivo.getSize() / 1024);

    } catch (error) {
      item.error = 'No se pudo leer la fotografía';
    }

    resultado.push(item);
  }

  return { fotos: resultado };
}

/*
  Una fotografía completa. Se pide solo cuando alguien la abre,
  porque pesa bastante más que la miniatura.
*/
function verFoto(sesion, idEvento, idFoto) {
  var evento = eventoVisiblePara(sesion, idEvento);
  var fotos = evento.photos || [];

  /* El identificador pedido TIENE que ser de este reporte */
  var permitida = false;

  for (var i = 0; i < fotos.length; i++) {
    if (idDeFoto(fotos[i]) === String(idFoto)) {
      permitida = true;
      break;
    }
  }

  if (!permitida) throw new Error('FOTO_NO_PERTENECE_AL_REPORTE');

  var archivo = DriveApp.getFileById(String(idFoto));
  var blob = archivo.getBlob();

  anotar(sesion.nombre, sesion.rol, 'Ver fotografía', idEvento);

  return {
    id: String(idFoto),
    nombre: archivo.getName(),
    pesoKB: Math.round(archivo.getSize() / 1024),
    datos:
      'data:' + blob.getContentType() + ';base64,' +
      Utilities.base64Encode(blob.getBytes())
  };
}


/* =========================================================
   ACTIVIDAD QUIRÚRGICA (POR RANGO DE FECHAS)
   ========================================================= */

function guardarActividad(sesion, actividad) {
  if (!actividad || !actividad.desde || !actividad.hasta) {
    throw new Error('ACTIVIDAD_INVALIDA');
  }

  var bloqueo = LockService.getScriptLock();
  bloqueo.waitLock(20000);

  try {
    var hoja = obtenerHoja(HOJA_ACTIVIDAD, COLUMNAS_ACTIVIDAD);

    /* El mismo periodo no se guarda dos veces por un reintento */
    var yaGuardado = filaConHuella(hoja, actividad.uid);

    if (yaGuardado > 0) {
      var columnaJSON = columnaDe(hoja, 'DATOS_COMPLETOS');

      try {
        var existente = JSON.parse(
          hoja.getRange(yaGuardado, columnaJSON).getValue()
        );
        existente.duplicadoEvitado = true;
        return existente;
      } catch (error) {
        return actividad;
      }
    }

    actividad.createdBy = sesion.nombre;
    actividad.createdByRole = sesion.rol;
    actividad.createdAt = actividad.createdAt || new Date().toISOString();

    var motivos = actividad.cancellationReasons || {};

    hoja.appendRow([
      actividad.id,
      actividad.desde,
      actividad.hasta,
      actividad.dias || '',
      actividad.scheduled,
      actividad.completed,
      actividad.cancelled,
      actividad.emergency,
      Object.keys(motivos).map(function (clave) {
        return clave + ': ' + motivos[clave];
      }).join(' | '),
      actividad.createdBy,
      actividad.createdByRole,
      actividad.createdAt,
      JSON.stringify(actividad),
      actividad.uid || ''
    ]);

  } finally {
    bloqueo.releaseLock();
  }

  anotar(
    sesion.nombre, sesion.rol,
    'Registrar actividad',
    actividad.desde + ' a ' + actividad.hasta
  );

  return actividad;
}


/* =========================================================
   ADDENDA
   ========================================================= */

function agregarAddendum(sesion, idEvento, texto) {
  if (!idEvento || !texto) throw new Error('DATOS_INCOMPLETOS');

  obtenerHoja(HOJA_ADDENDA, COLUMNAS_ADDENDA).appendRow([
    idEvento,
    texto,
    sesion.nombre,
    sesion.rol,
    new Date().toISOString()
  ]);

  anotar(sesion.nombre, sesion.rol, 'Addendum', idEvento);

  return { ok: true };
}


/* =========================================================
   REGISTRO DE ACCESO (AUDITORÍA)
   ========================================================= */

function anotar(nombre, rol, accion, detalle) {
  try {
    obtenerHoja(HOJA_REGISTRO, COLUMNAS_REGISTRO).appendRow([
      new Date().toISOString(),
      nombre || '',
      rol || '',
      accion || '',
      detalle || ''
    ]);
  } catch (error) {
    /* La auditoría nunca debe bloquear el guardado de un dato */
  }
}


/* =========================================================
   AYUDAS DE HOJA
   ========================================================= */

function obtenerHoja(nombre, columnas) {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var hoja = libro.getSheetByName(nombre);

  if (!hoja) {
    hoja = libro.insertSheet(nombre);
    hoja.appendRow(columnas);
    hoja.getRange(1, 1, 1, columnas.length)
        .setFontWeight('bold')
        .setBackground('#E8F3F7');
    hoja.setFrozenRows(1);

    return hoja;
  }

  /*
    Si la hoja ya existía de una versión anterior, se le
    agregan al final las columnas que le falten. Nunca se
    reordena ni se borra nada de lo que ya está.
  */
  if (hoja.getLastColumn() > 0) {
    var actuales = hoja
      .getRange(1, 1, 1, hoja.getLastColumn())
      .getValues()[0]
      .map(function (valor) { return String(valor); });

    var faltantes = columnas.filter(function (columna) {
      return actuales.indexOf(columna) < 0;
    });

    if (faltantes.length > 0) {
      hoja.getRange(1, actuales.length + 1, 1, faltantes.length)
          .setValues([faltantes])
          .setFontWeight('bold')
          .setBackground('#E8F3F7');
    }
  }

  return hoja;
}

/*
  Posición real de una columna en la hoja, empezando en 1.
  Se busca por nombre y no por posición fija, para que una
  hoja de una versión anterior siga funcionando.
*/
function columnaDe(hoja, nombre) {
  if (hoja.getLastColumn() === 0) return 0;

  var encabezados = hoja
    .getRange(1, 1, 1, hoja.getLastColumn())
    .getValues()[0]
    .map(function (valor) { return String(valor); });

  return encabezados.indexOf(nombre) + 1;
}

/*
  Busca un registro ya guardado por su huella de envío.
  Devuelve el número de fila, o 0 si no está.
*/
function filaConHuella(hoja, huella) {
  if (!huella) return 0;

  var columna = columnaDe(hoja, 'Huella_envio');
  var ultima = hoja.getLastRow();

  if (columna === 0 || ultima < 2) return 0;

  var valores = hoja.getRange(2, columna, ultima - 1, 1).getValues();

  for (var i = 0; i < valores.length; i++) {
    if (String(valores[i][0]) === String(huella)) return i + 2;
  }

  return 0;
}


/* =========================================================
   PREPARACIÓN INICIAL
   ========================================================= */

function PRIMERA_VEZ() {
  obtenerHoja(HOJA_USUARIOS,  COLUMNAS_USUARIOS);
  obtenerHoja(HOJA_EVENTOS,   COLUMNAS_EVENTOS);
  obtenerHoja(HOJA_ACTIVIDAD, COLUMNAS_ACTIVIDAD);
  obtenerHoja(HOJA_ADDENDA,   COLUMNAS_ADDENDA);
  obtenerHoja(HOJA_REGISTRO,  COLUMNAS_REGISTRO);

  claveSecreta();

  var interfaz = SpreadsheetApp.getUi();
  var usuarios = leerUsuarios();

  if (usuarios.length > 0) {
    interfaz.alert(
      'Las hojas ya estaban creadas.\n\n' +
      'Hay ' + usuarios.length + ' usuario(s) registrado(s).\n\n' +
      'Si olvidó su contraseña, use el menú ' +
      '«Anestesia Segura → Restablecer una contraseña».'
    );
    return;
  }

  /* Se pide el correo del administrador */
  var respuesta = interfaz.prompt(
    'Primer administrador',
    'Escriba el correo electrónico con el que va a ingresar ' +
    'a la aplicación:',
    interfaz.ButtonSet.OK_CANCEL
  );

  if (respuesta.getSelectedButton() !== interfaz.Button.OK) return;

  var correo = respuesta.getResponseText().trim().toLowerCase();

  if (correo.indexOf('@') < 1) {
    interfaz.alert('Ese correo no parece válido. Vuelva a ejecutar.');
    return;
  }

  var claveTemporal = generarClaveTemporal();
  var sal = nuevaSal();

  obtenerHoja(HOJA_USUARIOS, COLUMNAS_USUARIOS).appendRow([
    'U' + new Date().getTime(),
    'Administrador',
    correo,
    'ADMIN',
    true,
    calcularHuella(claveTemporal, sal),
    sal,
    true,
    new Date().getTime() + DURACION_TEMPORAL_MS,
    0,
    '',
    '',
    new Date().toISOString(),
    'Instalación'
  ]);

  interfaz.alert(
    'Todo listo\n\n' +
    'Correo: ' + correo + '\n' +
    'Clave temporal: ' + claveTemporal + '\n\n' +
    'Anótela AHORA: esta es la única vez que aparece. ' +
    'En la hoja solo queda su huella, no la clave.\n\n' +
    'Vence en ' + Math.round(DURACION_TEMPORAL_MS / 3600000) +
    ' horas y la aplicación le pedirá cambiarla al ingresar.\n\n' +
    'Si la pierde, use el menú «Anestesia Segura → ' +
    'Restablecer una contraseña».'
  );
}


/* =========================================================
   RESPALDOS
   =========================================================

   Un respaldo es una COPIA COMPLETA de esta hoja, guardada
   en su carpeta de respaldos con la fecha en el nombre.

   Protege de: borrar filas por error, romper una columna,
   que alguien deshaga algo sin darse cuenta.

   NO protege de: perder el acceso a la cuenta de Google,
   porque la copia vive en la misma cuenta. Para eso hay que
   descargar el CSV de vez en cuando y guardarlo fuera.

   Las fotografías NO se copian: ya están en Drive y
   duplicarlas gastaría el doble de espacio.
   ========================================================= */

function crearRespaldo(origen) {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var archivo = DriveApp.getFileById(libro.getId());
  var carpeta = carpetaRespaldos();

  var marca = Utilities.formatDate(
    new Date(),
    Session.getScriptTimeZone(),
    'yyyy-MM-dd HHmm'
  );

  var nombre = 'Respaldo ' + marca;
  var copia = archivo.makeCopy(nombre, carpeta);

  copia.setDescription(
    'Respaldo ' + (origen || 'manual') + ' de Anestesia Segura. ' +
    'Eventos: ' + contarFilas(HOJA_EVENTOS) + '. ' +
    'Actividad: ' + contarFilas(HOJA_ACTIVIDAD) + '.'
  );

  var borrados = rotarRespaldos(carpeta);

  anotar(
    '(sistema)', 'ADMIN', 'Respaldo ' + (origen || 'manual'), nombre
  );

  return {
    nombre: nombre,
    url: copia.getUrl(),
    carpeta: carpeta.getName(),
    borrados: borrados,
    eventos: contarFilas(HOJA_EVENTOS),
    actividad: contarFilas(HOJA_ACTIVIDAD)
  };
}

function contarFilas(nombreHoja) {
  var hoja = SpreadsheetApp.getActiveSpreadsheet()
    .getSheetByName(nombreHoja);

  if (!hoja) return 0;

  return Math.max(0, hoja.getLastRow() - 1);
}

/*
  Deja solo los respaldos más recientes. Los viejos van a la
  papelera (donde se pueden recuperar durante 30 días), no se
  destruyen de golpe.
*/
function rotarRespaldos(carpeta) {
  var lista = [];
  var archivos = carpeta.getFiles();

  while (archivos.hasNext()) {
    var archivo = archivos.next();

    if (archivo.getName().indexOf('Respaldo ') === 0) {
      lista.push({ archivo: archivo, fecha: archivo.getDateCreated() });
    }
  }

  if (lista.length <= RESPALDOS_A_CONSERVAR) return 0;

  lista.sort(function (a, b) { return b.fecha - a.fecha; });

  var sobrantes = lista.slice(RESPALDOS_A_CONSERVAR);

  sobrantes.forEach(function (item) {
    item.archivo.setTrashed(true);
  });

  return sobrantes.length;
}

/* La que ejecuta el temporizador semanal */
function respaldoAutomatico() {
  try {
    crearRespaldo('automático');
  } catch (error) {
    anotar('(sistema)', 'ADMIN', 'Respaldo fallido', String(error));
  }
}


/* =========================================================
   MENÚ DENTRO DE LA HOJA
   ========================================================= */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Anestesia Segura')
    .addItem('Preparar por primera vez', 'PRIMERA_VEZ')
    .addSeparator()
    .addItem('Restablecer una contraseña', 'RESTABLECER_DESDE_HOJA')
    .addItem('Ver usuarios', 'VER_USUARIOS')
    .addSeparator()
    .addItem('Hacer un respaldo ahora', 'RESPALDAR_AHORA')
    .addItem('Programar respaldo semanal', 'ACTIVAR_RESPALDO_SEMANAL')
    .addItem('Quitar el respaldo automático', 'QUITAR_RESPALDO_AUTOMATICO')
    .addSeparator()
    .addItem('Ver carpetas', 'VER_CARPETAS')
    .addToUi();
}


/* =========================================================
   OPCIONES DEL MENÚ — RESPALDOS
   ========================================================= */

function RESPALDAR_AHORA() {
  var interfaz = SpreadsheetApp.getUi();

  try {
    var resultado = crearRespaldo('manual');

    interfaz.alert(
      '✓ Respaldo hecho\n\n' +
      resultado.nombre + '\n' +
      'Carpeta: ' + resultado.carpeta + '\n\n' +
      'Contiene ' + resultado.eventos + ' evento(s) y ' +
      resultado.actividad + ' periodo(s) de actividad.' +
      (resultado.borrados > 0
        ? '\n\nSe enviaron a la papelera ' + resultado.borrados +
          ' respaldo(s) antiguo(s) para no llenar el Drive. ' +
          'Siguen ahí 30 días por si acaso.'
        : '')
    );

  } catch (error) {
    interfaz.alert('No se pudo respaldar\n\n' + String(error));
  }
}

function ACTIVAR_RESPALDO_SEMANAL() {
  var interfaz = SpreadsheetApp.getUi();

  /* Se quitan los temporizadores anteriores para no duplicar */
  var existentes = 0;

  ScriptApp.getProjectTriggers().forEach(function (temporizador) {
    if (temporizador.getHandlerFunction() === 'respaldoAutomatico') {
      ScriptApp.deleteTrigger(temporizador);
      existentes++;
    }
  });

  ScriptApp.newTrigger('respaldoAutomatico')
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.SUNDAY)
    .atHour(3)
    .create();

  interfaz.alert(
    '✓ Respaldo automático activado\n\n' +
    'Cada domingo de madrugada se guardará una copia completa ' +
    'en la carpeta de respaldos.\n\n' +
    'Se conservan los últimos ' + RESPALDOS_A_CONSERVAR +
    ' respaldos (unos tres meses de historia). Los más viejos ' +
    'pasan a la papelera solos.' +
    (existentes > 0
      ? '\n\nSe reemplazó la programación anterior.'
      : '')
  );
}

function QUITAR_RESPALDO_AUTOMATICO() {
  var quitados = 0;

  ScriptApp.getProjectTriggers().forEach(function (temporizador) {
    if (temporizador.getHandlerFunction() === 'respaldoAutomatico') {
      ScriptApp.deleteTrigger(temporizador);
      quitados++;
    }
  });

  SpreadsheetApp.getUi().alert(
    quitados > 0
      ? 'Respaldo automático desactivado.\n\n' +
        'Los respaldos que ya existen no se tocan. Puede seguir ' +
        'haciéndolos a mano cuando quiera.'
      : 'No había ningún respaldo automático programado.'
  );
}


/* =========================================================
   OPCIÓN DEL MENÚ — VER CARPETAS
   =========================================================
   Sirve para confirmar que el script está usando las carpetas
   que usted ya tenía, y no unas nuevas.
   ========================================================= */

function VER_CARPETAS() {
  var interfaz = SpreadsheetApp.getUi();

  try {
    var raiz = carpetaDelLibro();
    var fotos = carpetaFotos();
    var respaldos = carpetaRespaldos();

    /* Cuántos archivos hay en cada una */
    var contar = function (carpeta) {
      var n = 0;
      var archivos = carpeta.getFiles();
      while (archivos.hasNext() && n < 10000) { archivos.next(); n++; }
      return n;
    };

    var automatico = ScriptApp.getProjectTriggers().filter(
      function (t) { return t.getHandlerFunction() === 'respaldoAutomatico'; }
    ).length > 0;

    interfaz.alert(
      'Carpetas en uso\n\n' +
      'Esta hoja está en:\n   ' + raiz.getName() + '\n\n' +
      'Fotografías →  ' + fotos.getName() +
      '   (' + contar(fotos) + ' archivo(s))\n\n' +
      'Respaldos →  ' + respaldos.getName() +
      '   (' + contar(respaldos) + ' archivo(s))\n\n' +
      'Respaldo automático: ' +
      (automatico ? 'activado, cada domingo' : 'desactivado') + '\n\n' +
      'Si alguna carpeta no es la que usted quería, cambie los ' +
      'nombres al inicio del script (NOMBRES_CARPETA_FOTOS y ' +
      'NOMBRES_CARPETA_RESPALDOS).'
    );

  } catch (error) {
    interfaz.alert('No se pudieron leer las carpetas\n\n' + String(error));
  }
}

/*
  Rescate para cuando el administrador olvida su propia clave
  y no puede entrar a la aplicación para restablecerla.
*/
function RESTABLECER_DESDE_HOJA() {
  var interfaz = SpreadsheetApp.getUi();

  var respuesta = interfaz.prompt(
    'Restablecer contraseña',
    'Escriba el correo de la persona:',
    interfaz.ButtonSet.OK_CANCEL
  );

  if (respuesta.getSelectedButton() !== interfaz.Button.OK) return;

  var correo = respuesta.getResponseText().trim().toLowerCase();
  var hoja = obtenerHoja(HOJA_USUARIOS, COLUMNAS_USUARIOS);
  var valores = hoja.getDataRange().getValues();

  for (var i = 1; i < valores.length; i++) {
    if (String(valores[i][2]).trim().toLowerCase() !== correo) continue;

    var claveTemporal = generarClaveTemporal();
    var sal = nuevaSal();
    var fila = i + 1;

    hoja.getRange(fila, 6).setValue(calcularHuella(claveTemporal, sal));
    hoja.getRange(fila, 7).setValue(sal);
    hoja.getRange(fila, 8).setValue(true);
    hoja.getRange(fila, 9)
        .setValue(new Date().getTime() + DURACION_TEMPORAL_MS);
    hoja.getRange(fila, 10).setValue(0);
    hoja.getRange(fila, 11).setValue('');

    anotar('(desde la hoja)', 'ADMIN', 'Restablecer contraseña', correo);

    interfaz.alert(
      'Contraseña restablecida\n\n' +
      String(valores[i][1]) + '\n' +
      correo + '\n\n' +
      'Clave temporal: ' + claveTemporal + '\n\n' +
      'Anótela ahora. Vence en ' +
      Math.round(DURACION_TEMPORAL_MS / 3600000) + ' horas.'
    );

    return;
  }

  interfaz.alert('No hay ningún usuario con ese correo.');
}

function VER_USUARIOS() {
  var usuarios = leerUsuarios();

  if (usuarios.length === 0) {
    SpreadsheetApp.getUi().alert(
      'Todavía no hay usuarios.\n\nEjecute «Preparar por primera vez».'
    );
    return;
  }

  var texto = usuarios.map(function (usuario) {
    return usuario.nombre + '  ·  ' + usuario.correo + '\n' +
           '   ' + usuario.rol +
           (usuario.activo ? '' : '  [DESACTIVADO]') +
           (usuario.debeCambiar ? '  [clave temporal sin usar]' : '');
  }).join('\n\n');

  SpreadsheetApp.getUi().alert(
    'Usuarios\n\n' + texto +
    '\n\nLas contraseñas no se pueden ver: en la hoja solo hay ' +
    'huellas. Para dar una nueva use «Restablecer una contraseña».'
  );
}
