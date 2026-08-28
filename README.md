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
- Registro de **actividad quirúrgica** (los denominadores) para calcular
  tasas reales por cada 1.000 anestesias.
- **Dashboard** con tasas, distribución de gravedad, categorías más
  frecuentes y motivos de suspensión.
- **Análisis** filtrable por periodo, gravedad y especialidad.
- **Exportación a CSV** para Excel, SPSS, R o Jamovi.
- **Acceso por código**, con seis roles.
- **Funciona sin señal**: guarda en el teléfono y envía al recuperar
  conexión.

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
js/pantallas-*.js       Las pantallas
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
