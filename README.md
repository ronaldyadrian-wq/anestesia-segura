# Anestesia Segura

Registro y análisis de complicaciones, eventos adversos, incidentes de
seguridad y *near miss* en anestesiología.

Aplicación web instalable (PWA) que funciona en iPhone y Android, con
Google Sheets como base de datos y Google Drive para las fotografías.

**→ Para instalarla, lea [GUIA-INSTALACION.md](GUIA-INSTALACION.md).**

---

## Qué hace

- Registro de eventos en **7 pasos**: paciente, procedimiento, anestesia,
  complicaciones, consecuencias, fotografías y revisión.
- **15 categorías** de complicaciones con más de 150 subcategorías.
- Registro de **actividad quirúrgica por rango de fechas** (los
  denominadores), con aviso cuando dos periodos se cruzan.
- **Incidencias**: cuántas veces ocurrió cada complicación por cada
  1.000 anestesias, en el periodo que se elija.
- **Informe configurable** exportable a **PDF** y CSV: tasa de
  suspensión, tasa global, tasa por categoría, tasa por complicación,
  conteo de eventos por semana/mes/año, gravedad y motivos de suspensión.
- **Dashboard** y **análisis** filtrable por gravedad, tipo y especialidad.
- **Acceso por correo y contraseña**, con seis roles.
- **Funciona sin señal**: guarda en el teléfono y envía al recuperar
  conexión.

## Seguridad de las contraseñas

Nunca se almacena la contraseña, sino su **huella** (SHA-256 con una sal
única por usuario). Ni la jefatura ni quien administre la hoja de cálculo
puede leerla. Por eso una contraseña olvidada no se recupera: se
restablece con una clave temporal nueva.

- Clave temporal que **vence en 72 horas** y obliga a cambiarla al entrar
- **Bloqueo de 15 minutos** tras 5 intentos fallidos
- La sesión caduca a los 30 días

## Cómo se calculan las tasas

Al consultar un periodo, solo se suman los registros de actividad
quirúrgica que caben **enteros** dentro del rango. Si una semana queda
partida por las fechas consultadas, no se cuenta ni se prorratea: la
aplicación indica cuántos periodos usó y cuántos dejó fuera.

Las cifras con menos de 5 casos se marcan ⚠︎, porque con tan pocos casos
la tasa por mil varía mucho entre periodos y no permite afirmar que
exista una tendencia.

## Principios de diseño

- **Registros inmutables.** Un reporte enviado no se edita ni se borra.
  Las aclaraciones se agregan como *addendum* trazable.
- **No punitivo.** Se registra qué pasó, no de quién fue la culpa.
- **Datos anonimizados.** Solo iniciales; nunca nombres ni expedientes.
- **Análisis con denominadores.** Un conteo sin denominador no es una tasa.

---

## Estructura

```
index.html              Página principal
manifest.json           Datos de instalación en el teléfono
sw.js                   Funcionamiento sin conexión
css/estilos.css         Diseño
js/config.js            ← EL ÚNICO ARCHIVO QUE HAY QUE EDITAR
js/datos.js             Catálogos (complicaciones, especialidades…)
js/nucleo.js            Utilidades, validaciones, estadística, CSV
js/api.js               Comunicación con Google
js/estado.js            Memoria del teléfono y cola de envío
js/incidencias.js       Cálculo de tasas y denominadores
js/pantalla-*.js        Formulario e informe
js/pantallas-*.js       El resto de las pantallas
js/app.js               Navegación y arranque
apps-script/Codigo.gs   Programa que vive en la hoja de cálculo
iconos/                 Ícono de la aplicación
```

Sin dependencias, sin compilación, sin `npm`. Son archivos que el
navegador abre directamente.

---

## Origen

Portado desde un prototipo en React Native. Los catálogos clínicos,
las escalas, las validaciones y las fórmulas estadísticas se conservan
sin cambios respecto del original.

---

## Aviso

Configurado para **investigación con datos anonimizados**.

No es un sistema clínico certificado. Antes de registrar información
de pacientes reales consulte con la jefatura del servicio, el comité de
ética del hospital y la normativa de protección de datos aplicable.
Ver la lista de verificación al final de la guía de instalación.
