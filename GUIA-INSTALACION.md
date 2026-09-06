# Guía de instalación — Anestesia Segura

**Para quien no programa.** Siga los pasos en orden.
Tiempo total: entre 30 y 45 minutos.

Necesita una cuenta de Google (Gmail) y una cuenta de GitHub (gratis).

---

## Resumen de lo que va a hacer

| Parte | Qué hace | Cuánto tarda |
|---|---|---|
| A | Crear la hoja de cálculo que guarda los datos | 10 min |
| B | Pegar el programa que la controla y publicarlo | 10 min |
| C | Conectar la aplicación con esa hoja | 2 min |
| D | Publicar la página web y obtener el link | 10 min |
| E | Crear los usuarios del equipo | 5 min |
| F | Instalarla en el teléfono | 2 min |

> **Puede probar la aplicación antes de hacer todo esto.** Abra el archivo
> `index.html` y funcionará en modo de prueba, guardando solo en su
> computadora. Escriba cualquier correo y use como contraseña el rol que
> quiera probar: `ADMIN`, `JEFE`, `ADMINISTRA`, `ANESTESIA`, `RESIDENTE`
> o `RECUPERA`.

---

## PARTE A — Crear la hoja de cálculo

1. Entre a **[sheets.google.com](https://sheets.google.com)** con la cuenta
   de Google que vaya a ser dueña del estudio.

2. Haga clic en **Hoja de cálculo en blanco**.

3. Arriba a la izquierda, donde dice *Hoja de cálculo sin título*, escriba:
   **Anestesia Segura — Base de datos**

4. Déjela abierta. La necesita en la parte siguiente.

> **Consejo:** use una cuenta institucional o una creada solo para el
> estudio, no su Gmail personal de siempre.

---

## PARTE B — Pegar el programa y publicarlo

### B.1 — Abrir el editor

1. En la misma hoja, vaya al menú **Extensiones → Apps Script**.
2. Se abre una pestaña nueva con un editor de código.
3. Verá un recuadro con `function myFunction() {}`.
   **Selecciónelo todo y bórrelo** (Ctrl+A y luego Suprimir).

### B.2 — Pegar el código

1. Abra el archivo **`apps-script/Codigo.gs`** de esta carpeta con el
   Bloc de notas.
2. Seleccione todo (Ctrl+A), copie (Ctrl+C).
3. Vuelva al editor de Apps Script y pegue (Ctrl+V).
4. Haga clic en el ícono de **guardar** (el disquete) o pulse Ctrl+S.

### B.3 — Preparar las hojas y crear su usuario

1. Arriba verá una lista desplegable de funciones. Elija **`PRIMERA_VEZ`**.
2. Haga clic en **Ejecutar**.
3. Google le pedirá permiso:
   - Clic en **Revisar permisos**
   - Elija su cuenta
   - Aparecerá *"Google no ha verificado esta aplicación"* →
     clic en **Configuración avanzada** → **Ir a (nombre del proyecto)
     (no seguro)**
   - Clic en **Permitir**

   > Esto es normal. Google avisa así de cualquier programa propio que no
   > haya pasado por su revisión comercial. Es **su propio código**,
   > corriendo en **su propia cuenta**.

4. Vuelva a la pestaña de la hoja de cálculo. Se crearon cinco pestañas
   nuevas: *Usuarios*, *Eventos*, *Actividad*, *Addenda* y
   *Registro de acceso*.

5. Le va a pedir **su correo electrónico**. Escriba el que vaya a usar
   para entrar a la aplicación.

6. Aparecerá un mensaje con su **clave temporal** (algo como `KRPT-4829`).

   ⚠️ **Anótela en ese momento.** Es la única vez que se muestra. En la
   hoja no queda guardada la clave, solo una huella cifrada de ella.

   - Vence en **72 horas**
   - Al entrar, la aplicación le va a **obligar** a crear su propia
     contraseña
   - Si la pierde: menú **Anestesia Segura → Restablecer una contraseña**

### B.4 — Publicar el programa

1. En el editor de Apps Script, arriba a la derecha, clic en
   **Implementar → Nueva implementación**.
2. Clic en el ícono del engranaje ⚙️ junto a *Seleccionar tipo* →
   elija **Aplicación web**.
3. Complete así:

   | Campo | Qué poner |
   |---|---|
   | Descripción | `Anestesia Segura v1` |
   | Ejecutar como | **Yo (su correo)** |
   | Quién tiene acceso | **Cualquier persona** |

   > ⚠️ **"Cualquier persona" es obligatorio** para que la aplicación
   > pueda comunicarse. **No significa que cualquiera vea los datos**:
   > sin un correo y una contraseña válidos, el programa no devuelve nada.

4. Clic en **Implementar**.
5. Copie la **URL de la aplicación web**. Termina en `/exec`:

   ```
   https://script.google.com/macros/s/AKfycbx.....largo...../exec
   ```

6. **Guárdela.** La necesita en la parte siguiente.

> **Para comprobar que quedó bien:** pegue esa URL en el navegador.
> Debe responder con
> `{"ok":true,"mensaje":"Anestesia Segura — servidor activo",...}`

---

## PARTE C — Conectar la aplicación

1. Abra el archivo **`js/config.js`** con el Bloc de notas.
2. Busque la línea que dice:

   ```javascript
   API_URL: "",
   ```

3. Pegue su dirección **entre las comillas**:

   ```javascript
   API_URL: "https://script.google.com/macros/s/AKfycbx...../exec",
   ```

4. Si quiere, cambie también el nombre del servicio:

   ```javascript
   NOMBRE_SERVICIO: "Servicio de Anestesiología, Hospital X",
   ```

5. Guarde el archivo.

> ⚠️ **No borre las comillas ni la coma final.** Si la aplicación deja de
> abrir después de editar este archivo, revise que no falte una comilla.

---

## PARTE D — Publicar la página y obtener el link

### D.1 — Crear la cuenta y el repositorio

1. Entre a **[github.com](https://github.com)** y cree una cuenta.
2. Arriba a la derecha, clic en **+ → New repository**.
3. Complete:
   - **Repository name:** `anestesia-segura`
   - Marque **Public**
     *(GitHub Pages gratis requiere que el repositorio sea público;
     esto expone el **código**, nunca los datos, que viven en su Sheet)*
   - **No** marque *Add a README file*
4. Clic en **Create repository**.

### D.2 — Subir los archivos

1. En la página que aparece, clic en **uploading an existing file**.
2. Abra la carpeta `web` en su computadora.
3. **Seleccione todo lo que está DENTRO de `web`** y arrástrelo a la
   ventana del navegador:
   - `index.html`
   - `manifest.json`
   - `sw.js`
   - las carpetas `css`, `js` e `iconos`

   > No suba la carpeta `web` completa: suba su **contenido**.
   > `index.html` tiene que quedar en la raíz del repositorio.

4. Espere a que terminen de cargar y clic en **Commit changes**.

### D.3 — Activar la página web

1. Clic en **Settings** (arriba, en el menú del repositorio).
2. En el menú de la izquierda, clic en **Pages**.
3. En *Source*, elija **Deploy from a branch**.
4. En *Branch*, elija **main** y carpeta **/ (root)**. Clic en **Save**.
5. Espere entre 1 y 3 minutos y recargue la página.
6. Aparecerá su link:

   ```
   https://SUUSUARIO.github.io/anestesia-segura/
   ```

**Ese es el link que comparte con su equipo.** 🎉

---

## PARTE E — Crear los usuarios del equipo

1. Abra el link en su teléfono o computadora.
2. Escriba su correo y la **clave temporal** de la parte B.3.
3. La aplicación le pedirá crear su contraseña definitiva. Hágalo.
4. Entre a **👥 Usuarios y permisos**.
5. Clic en **＋ Crear usuario** y complete para cada persona:
   - Nombre completo (así quedarán firmados sus reportes)
   - Correo electrónico (es lo que escribirá para entrar)
   - Rol
6. El sistema le muestra una **clave temporal**. Cópiela y entréguesela
   **en privado**, no en un grupo de WhatsApp.

### Cómo funcionan las contraseñas

| Situación | Qué pasa |
|---|---|
| Usted crea un usuario | El sistema genera una clave temporal |
| La persona entra por primera vez | Está obligada a crear su propia contraseña |
| Pasan 72 horas sin usarla | La clave temporal vence; hay que generar otra |
| Alguien olvida su contraseña | Usted usa **🔑 Restablecer clave** |
| Alguien falla 5 veces seguidas | La cuenta se bloquea 15 minutos |

**Nadie puede ver las contraseñas.** Ni usted, ni quien tenga acceso a la
hoja de cálculo. En la hoja solo queda una huella cifrada, de la que no
se puede sacar la contraseña de vuelta. Por eso una contraseña olvidada
no se recupera: se restablece.

### Sobre los roles

| Rol | Qué puede hacer |
|---|---|
| Administrador | Todo |
| Jefatura clínica | Todo (igual que Administrador) |
| Jefatura administrativa | Todo (igual que Administrador) |
| Anestesiólogo | Reportar y ver **solo sus** reportes |
| Residente | Reportar y ver **solo sus** reportes |
| Médico de recuperación | Reportar y ver **solo sus** reportes |

### Desactivar y eliminar

- **Desactivar**: la persona no puede entrar más, pero sus reportes
  quedan intactos con su nombre. Es lo que debe usar cuando alguien
  deja el servicio.
- **Eliminar**: solo aparece para personas que **nunca reportaron nada**.
  Sirve para corregir un usuario creado por error. A quien ya tiene
  reportes no se le puede borrar, porque sus registros quedarían
  firmados por alguien que no existe.

---

## PARTE F — Instalarla en el teléfono

### En Android (Chrome)

1. Abra el link.
2. Menú **⋮** → **Añadir a pantalla principal** → **Instalar**.

### En iPhone (Safari — tiene que ser Safari)

1. Abra el link en **Safari**.
2. Toque el botón **compartir** (el cuadrito con la flecha hacia arriba).
3. Deslice y toque **Añadir a pantalla de inicio** → **Añadir**.

Queda con su propio ícono y abre a pantalla completa.

---

## Cómo usarla cada semana

### Los jueves: registrar la actividad

Entre a **🏥 Registrar actividad quirúrgica**:

1. Toque **Semana pasada** (ya calcula las fechas de lunes a domingo).
2. Escriba cuántas cirugías se programaron, cuántas anestesias se
   realizaron, cuántas se suspendieron y cuántas fueron urgencia.
3. Si quiere, desglose los motivos de suspensión.
4. Guardar.

> ⚠️ **No registre periodos que se crucen.** Si registra "del 17 al 23"
> y después "del 20 al 26", las cirugías de los días repetidos se cuentan
> dos veces y las tasas salen más bajas de lo real. La aplicación se lo
> advierte, pero la decisión es suya.

### Cuando quiera: ver las incidencias

Entre a **🔍 Incidencias del periodo**:

1. Elija el rango de fechas (o toque *Últimos 30 días*, *90 días*, etc.).
2. La aplicación le muestra, arriba, la frase resumen:
   *"Hubo 6 laringoespasmos en 1.000 anestesias: 6,0 por cada 1.000."*
3. Abajo, todas las complicaciones ordenadas por frecuencia, con sus
   casos y su tasa.
4. Puede verlo por complicación específica o agrupado por sistema.

**Dos cosas importantes de esa pantalla:**

- **El denominador siempre está a la vista.** Solo se suman los periodos
  de actividad que caben **enteros** dentro del rango que usted pidió.
  Si registró la semana del 24 al 30 y consulta "del 1 al 28", esa
  semana no se cuenta: no se sabe cuántas de esas cirugías cayeron antes
  del día 28. La aplicación le dice cuántos periodos usó y cuántos dejó
  fuera.

- **Las cifras con menos de 5 casos salen marcadas ⚠︎.** Con tan pocos
  casos, la tasa por mil salta muchísimo de un periodo a otro. Sirve
  para describir lo que pasó, no para afirmar que hay una tendencia.

---

## Respaldos

### Activarlo (una sola vez)

En la hoja de cálculo: menú **Anestesia Segura → Programar respaldo
semanal**. Cada domingo de madrugada se guarda una copia completa en su
carpeta *Respaldos*.

Se conservan los **últimos 12 respaldos** (unos tres meses de historia).
Los más viejos pasan solos a la papelera, donde todavía se pueden
recuperar durante 30 días.

También puede hacer uno cuando quiera: **Anestesia Segura → Hacer un
respaldo ahora**.

### Qué protege y qué no

| Situación | ¿Lo cubre? |
|---|---|
| Alguien borra filas por error | ✅ Sí |
| Alguien rompe una columna o fórmula | ✅ Sí |
| Se borra la hoja completa | ✅ Sí |
| Pierde el acceso a la cuenta de Google | ❌ **No** |

El respaldo vive en la misma cuenta que la hoja. Si el problema es la
cuenta, la copia se va con ella.

### El respaldo que sí sale de Google

Una vez al mes, entre a la aplicación → **📤 Exportar datos** →
**Descargar CSV**, y guarde ese archivo fuera de Drive: en su
computadora, en un disco externo o en el servidor del hospital.

Es el único respaldo que sobrevive a un problema con la cuenta de
Google. Toma menos de un minuto.

### Sobre las fotografías

Las fotografías **no se copian** en el respaldo: ya están en Drive y
duplicarlas gastaría el doble de espacio. Lo que se conserva en la hoja
es el enlace a cada una.

Si borra la carpeta *Fotos* por error, las fotografías quedan en la
papelera de Drive 30 días.

### Cuánto espacio ocupan

Desde junio de 2021 las hojas de cálculo **sí cuentan** contra los 15 GB
de su cuenta. Por eso el sistema conserva solo 12 respaldos y borra los
viejos. Una hoja con miles de reportes pesa pocos megas, así que los 12
respaldos juntos no deberían pasar de unas decenas de MB.

---

## Cómo publicar cambios más adelante

Cuando quiera modificar algo (agregar una complicación, cambiar un texto):

1. Edite el archivo correspondiente.
2. **Suba el número de versión.** Desde la carpeta `web`, ejecute:

   ```bash
   node publicar.js 1.6.3
   ```

   Eso pone el mismo número en los cuatro sitios donde hace falta.
   Hacerlo a mano se olvida, y si se olvida los teléfonos siguen con la
   versión vieja.

3. En GitHub, suba los archivos cambiados y **Commit changes**.
4. Espere 1-2 minutos. Los teléfonos se actualizan solos al abrir la app.

### Por qué hace falta el número de versión

GitHub Pages le dice a cada navegador: *«guardá este archivo diez
minutos»*. **Safari en iPhone lo cumple al pie de la letra**, así que
aunque usted publique una versión nueva, el teléfono sigue usando la
vieja — y el botón «Buscar actualizaciones» no puede hacer nada, porque
ninguna página web puede vaciar el caché de Safari.

La salida es cambiarle la dirección al archivo:

```
js/config.js?v=1.6.3
```

Una dirección que Safari no tiene guardada la **tiene** que pedir. Por
eso `publicar.js` cambia ese número en todos lados a la vez.

**Si algún teléfono se queda igual de todos modos:** que cierre la
aplicación por completo (deslizarla fuera de las apps abiertas) y la
vuelva a abrir. En iPhone a veces hace falta una segunda vez.

**Si cambia el `Codigo.gs`** debe además volver a implementar en
Apps Script: **Implementar → Gestionar implementaciones → ✏️ editar →
Versión: Nueva versión → Implementar**. La URL no cambia.

---

## Dónde queda cada cosa

| Qué | Dónde |
|---|---|
| Los reportes | Pestaña *Eventos* de su hoja de cálculo |
| La actividad quirúrgica | Pestaña *Actividad* |
| Las aclaraciones (addenda) | Pestaña *Addenda* |
| Los usuarios | Pestaña *Usuarios* |
| Quién entró y cuándo | Pestaña *Registro de acceso* |
| Las fotografías | Carpeta **Fotos**, junto a la hoja |
| Los respaldos | Carpeta **Respaldos**, junto a la hoja |

Las fotografías y los respaldos van a las carpetas que usted ya tenga
creadas **junto a la hoja de cálculo**. El script las busca por nombre
(*Fotos*, *fotos*, *Fotografías*… y *Respaldos*, *respaldos*,
*Backups*…) y, si no encuentra ninguna, la crea.

Para ver cuáles está usando: menú **Anestesia Segura → Ver carpetas**.
Si usted las llamó de otra manera, agregue el nombre a las listas del
inicio del script (`NOMBRES_CARPETA_FOTOS` y `NOMBRES_CARPETA_RESPALDOS`).

En la pestaña *Usuarios*, las columnas `Huella` y `Sal` son las que hacen
funcionar las contraseñas. **No las edite ni las borre**: si lo hace, esa
persona no podrá entrar y habrá que restablecerle la clave.

La columna `DATOS_COMPLETOS` de cada hoja guarda el registro entero.
**Tampoco la borre**: es la que usa la aplicación para reconstruir los
datos. Puede ocultarla si le estorba (clic derecho en la columna →
Ocultar).

---

## Problemas frecuentes

**«Google respondió algo inesperado»**
La implementación no quedó con acceso para *Cualquier persona*.
Vuelva a B.4 y revísela.

**«El correo o la contraseña no son correctos»**
Revise el correo. Si son 5 intentos fallidos, la cuenta se bloquea
15 minutos. Como administrador puede restablecer la clave sin esperar.

**Olvidé MI contraseña de administrador y no puedo entrar**
Abra la hoja de cálculo → menú **Anestesia Segura → Restablecer una
contraseña** → escriba su correo. Le da una clave temporal nueva.

**La página abre en blanco**
Casi siempre es una comilla borrada en `js/config.js`. Compare con el
original y corrija.

**Cambié algo y no se ve**
No subió el número de VERSION en los dos archivos (ver arriba). Cierre
la app por completo y vuelva a abrirla.

**«Sin conexión» aunque sí hay internet**
Revise que la URL de `config.js` termine exactamente en `/exec`
(no en `/dev`).

**Un reporte quedó como «SIN ENVIAR»**
Es normal si se cayó la señal. Se envía solo al recuperar internet, o
con el botón **🔄 Sincronizar ahora**.
**No cierre sesión** mientras haya reportes sin enviar.

**El dashboard no muestra tasas**
Falta registrar actividad quirúrgica. Sin denominador no hay tasas.

---

## Antes de usarlo con datos reales

Este sistema está configurado para **investigación con datos
anonimizados**. Antes de recoger información de pacientes:

- [ ] Consultar con la jefatura del servicio y con el comité de
      ética / investigación del hospital.
- [ ] Confirmar que solo se registran iniciales, edad, sexo, peso,
      ASA y datos clínicos — **nunca** nombre, expediente ni cédula.
- [ ] Definir quién es la persona responsable de los datos.
- [ ] Verificar con informática del hospital si permiten almacenar
      esta información en Google Workspace.
- [ ] Revisar la normativa de protección de datos aplicable.
      En Costa Rica, la Ley 8968.

Google Sheets en una cuenta personal **no es** un sistema clínico
certificado. Para un registro oficial del hospital con datos
identificables se necesita infraestructura institucional.
