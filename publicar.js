/* =========================================================
   ANESTESIA SEGURA — PREPARAR UNA VERSIÓN NUEVA
   =========================================================

   Pone el mismo número de versión en todos los archivos que
   lo necesitan. Se ejecuta desde la carpeta `web` así:

       node publicar.js 1.6.2

   POR QUÉ EXISTE
   --------------
   GitHub Pages le dice al navegador «guardá este archivo diez
   minutos». Safari en iPhone lo cumple al pie de la letra, así
   que aunque se publique una versión nueva, el teléfono sigue
   usando la vieja y el botón «Buscar actualizaciones» no puede
   hacer nada: ninguna página puede vaciar el caché de Safari.

   La salida es cambiarle la dirección al archivo:

       js/config.js?v=1.6.2

   Una dirección que Safari no tiene guardada la TIENE que
   pedir. Por eso cada publicación cambia ese número en:

     · index.html      (la dirección de cada archivo)
     · js/config.js    (la versión que se ve en pantalla)
     · sw.js           (el nombre de la copia local)

   Hacerlo a mano en tres sitios se olvida. Por eso este
   archivo.
   ========================================================= */

const fs = require("fs");
const path = require("path");

const version = process.argv[2];

if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
  console.error("Uso: node publicar.js 1.6.2");
  process.exit(1);
}

const raiz = __dirname;
let cambios = 0;

function editar(archivo, reemplazos) {
  const ruta = path.join(raiz, archivo);
  const original = fs.readFileSync(ruta, "utf8");
  let texto = original;

  reemplazos.forEach(([busca, cambia]) => {
    texto = texto.replace(busca, cambia);
  });

  if (texto === original) {
    console.log("  sin cambios  " + archivo);
    return;
  }

  fs.writeFileSync(ruta, texto);
  console.log("  actualizado  " + archivo);
  cambios++;
}

/* 1. index.html: ?v=… en cada script y hoja de estilos */
editar("index.html", [
  [
    /(<script src="\.\/js\/[a-z-]+\.js)(\?v=[\d.]+)?(")/g,
    `$1?v=${version}$3`,
  ],
  [
    /(<link rel="stylesheet" href="\.\/css\/estilos\.css)(\?v=[\d.]+)?(")/g,
    `$1?v=${version}$3`,
  ],
]);

/* 2. config.js: la versión que se muestra en la aplicación */
editar("js/config.js", [
  [/VERSION: "[\d.]+"/, `VERSION: "${version}"`],
]);

/* 3. sw.js: el nombre de la copia guardada en el teléfono */
editar("sw.js", [
  [/const VERSION = "[\d.]+"/, `const VERSION = "${version}"`],
]);

/* 4. Apps Script: la versión que informa el servidor */
editar("apps-script/Codigo.gs", [
  [/var VERSION_SCRIPT = '[\d.]+'/, `var VERSION_SCRIPT = '${version}'`],
]);

console.log("");
console.log(
  cambios > 0
    ? "Versión " + version + " lista. Falta subirla a GitHub."
    : "Nada que cambiar: ya estaba en " + version + "."
);
