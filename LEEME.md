# Arcade Lógico UVP · cómo publicarlo y administrarlo

Plataforma web con los juegos de lógica que hicieron tus estudiantes. Funciona en
GitHub Pages (gratis, sin servidor) y guarda cuentas, progreso, autores y cambios
en una **hoja de cálculo de Google** mediante Apps Script.

> **Ya funciona sin conectar nada.** Mientras `assets/config.js` diga
> `PEGA_AQUI_TU_URL_DE_APPS_SCRIPT`, el sitio corre en **modo demo**: todo se guarda
> solo en el navegador de quien lo usa. Sirve para probarlo y para presentarlo.
> Clave del admin en modo demo: **uvp**.

---

## Qué hay en la carpeta

| Archivo / carpeta | Para qué sirve |
|---|---|
| `index.html` | Sitio público: inicio, explorar, ficha de cada juego, autores, ranking, mi perfil, «Soy autor» |
| `jugar.html` | La «consola»: abre el juego, mide el tiempo, detecta marcas y entrega la XP |
| `admin.html` | Panel de administración (juegos, autores, solicitudes, estadísticas, exportar) |
| `assets/config.js` | **El único archivo que hay que editar**: la URL del Apps Script |
| `assets/catalogo.js` | Catálogo original de los 32 juegos y 24 autores (la semilla) |
| `assets/nucleo.js`, `assets/app.js`, `assets/estilos.css` | Código y diseño del sitio |
| `juegos/<nombre>/index.html` | Cada juego de los estudiantes, sin modificar |
| `juegos/<nombre>/docs/` | PDF de evidencias o conversaciones con la IA que entregaron |
| `Codigo.gs` | El Apps Script que se pega en la hoja de cálculo |
| `.nojekyll` | Evita que GitHub Pages ignore archivos (no lo borres) |

---

## Paso 1 · Subir a GitHub y publicar

1. En github.com crea un repositorio nuevo, **público**, por ejemplo `arcade-logico-uvp`.
2. Sube **todo el contenido** de esta carpeta (no la carpeta en sí: `index.html` debe
   quedar en la raíz del repositorio). Arrastra los archivos a «Add file → Upload files»
   o usa GitHub Desktop.
3. En el repositorio: **Settings → Pages → Branch: `main` / `(root)` → Save**.
4. Espera 1–2 minutos. Tu sitio queda en `https://TU-USUARIO.github.io/arcade-logico-uvp/`.

Con esto ya se puede mostrar a la universidad en modo demo.

## Paso 2 · Crear la hoja de cálculo y el Apps Script

1. Crea una hoja de cálculo nueva en Google Drive (por ejemplo «Arcade Lógico UVP · datos»).
2. Menú **Extensiones → Apps Script**. Borra lo que aparezca y pega todo `Codigo.gs`. Guarda.
3. En el editor elige la función **`prepararHoja`** y pulsa **Ejecutar**. Google pedirá permisos:
   aparece «Google no ha verificado esta aplicación» → **Configuración avanzada → Ir a … (no seguro)
   → Permitir**. Es normal: la aplicación es tuya.
4. Vuelve a la hoja: verás las pestañas `Config`, `Juegos`, `Autores`, `Borrados`, `Usuarios`,
   `Eventos` y `Solicitudes`.
5. En la pestaña **Config**, cambia el valor de `clave_admin` (dice `cambia-esta-clave`) por la clave
   que usarás en el panel. También puedes usar el menú **🎮 Arcade → Cambiar clave de administración**.

## Paso 3 · Publicar el Apps Script

1. En Apps Script: **Implementar → Nueva implementación → ⚙ Tipo: Aplicación web**.
2. **Ejecutar como: Yo**. **Quién tiene acceso: Cualquier usuario.**
   ⚠️ Si queda en «Solo yo», nada se guarda y no aparece ningún error en el sitio.
3. Pulsa **Implementar** y copia la URL que termina en **`/exec`**.

## Paso 4 · Conectar el sitio

1. En GitHub abre `assets/config.js` → lápiz (editar).
2. Cambia `PEGA_AQUI_TU_URL_DE_APPS_SCRIPT` por tu URL `/exec` (entre comillas). Guarda (Commit).
3. Espera un par de minutos y recarga el sitio **sin caché** (Ctrl + F5). Abajo, en el pie de página,
   debe decir **● Conectado** en lugar de **● Modo demo**.
4. **Prueba desde el enlace publicado**, no abriendo el archivo en tu computadora: es la única prueba
   que usa el camino real (crear cuenta, jugar, terminar, ver la fila en `Eventos`).

> ⚠️ **Cada vez que cambies `Codigo.gs`** hay que ir a **Implementar → Gestionar implementaciones →
> ✏️ Editar → Versión: Nueva versión → Implementar**. La URL no cambia, pero si no publicas una
> versión nueva sigue corriendo el código anterior.

---

## Cómo se usa

### Estudiantes / jugadores
- **Explorar**: filtros por tema, nivel, género, jugadores, conectivo (¬ ∧ ∨ → ↔ ⊕, ∪ ∩…), autor y
  «aún no jugados». La dirección de la página guarda la búsqueda para compartirla.
- **Mi perfil**: crean su cuenta con correo + PIN de 4 a 6 números. Si jugaron antes como invitados, ese
  progreso se pasa a su cuenta.
- **XP y niveles**: 10 XP por partida (de 30 s o más) + 1 XP por minuto (hasta 15), 100 XP la primera vez
  que terminan un juego (20 las siguientes) y 5 XP por valorar. Diez niveles, de «Novato» a «Leyenda UVP»,
  y 14 insignias. Hay un truco escondido en el pie de página.
- **Soy autor**: llenan su ficha, marcan sus juegos (o proponen uno nuevo con su enlace) y la envían a revisión.

### Tú (admin.html)
- **Juegos**: cambiar título, autores, tema, nivel, género, colores y emoji del cartucho, portada, dinámica,
  enlaces, documentos, visible/oculto y destacado. «Nuevo juego» para agregar uno.
- **Autores**: crear, editar, ocultar o eliminar perfiles y **asociarlos a sus juegos** con casillas.
- **Solicitudes**: aprobar un perfil como autor nuevo o vincularlo a un perfil existente; si propusieron un
  juego nuevo se crea como borrador oculto para que lo completes.
- **Estadísticas**: partidas por juego, por tema, por día, mejor valorados y número de jugadores.
- **Exportar**: descarga `catalogo.js` con todos tus cambios para subirlo a `assets/` en GitHub (respaldo
  definitivo), o un respaldo JSON que puedes volver a cargar.

También puedes editar directamente las columnas `titulo`, `autores` (ids separados por coma), `tema`,
`nivel`, `genero`, `visible` y `destacado` de las pestañas `Juegos` y `Autores`: tienen prioridad sobre
la columna `datos`. El sitio tarda hasta 1 minuto en reflejarlo.

---

## Ajustes frecuentes

| Quiero… | Dónde |
|---|---|
| Conectar o cambiar la hoja | `assets/config.js` → `APPS_SCRIPT_URL` |
| Cambiar la materia o la generación que aparecen en el sitio | `assets/config.js` → `materia`, `generacion` |
| Obligar a iniciar sesión antes de jugar | `assets/config.js` → `exigirSesion: true` |
| Cambiar la clave del admin | Hoja → pestaña `Config` → `clave_admin` |
| Agregar un juego | Sube su HTML a `juegos/nombre/index.html` y en admin → Juegos → Nuevo juego |
| Poner una imagen de portada a un cartucho | Sube la imagen (p. ej. `juegos/nombre/portada.png`) y escribe la ruta en «Portada» |
| Cambiar los puntos de XP o las insignias | `assets/nucleo.js` → `calcular()` e `INSIGNIAS`, y la misma fórmula en `Codigo.gs` → `xpDe()` |
| Que los cambios se vean ya (caché) | En los `.html`, sube el número `?v=1` a `?v=2` en las líneas de `assets/` |
| Que un juego nuevo reporte su puntaje solo | Dentro del juego: `parent.postMessage({ arcade: "puntaje", valor: 120 }, "*")` o `{ arcade: "completado" }` |

## Problemas típicos

| Síntoma | Causa más probable |
|---|---|
| Sigue diciendo «Modo demo» | La URL en `config.js` no empieza con `https://script.google.com/` o no ha pasado la caché (Ctrl + F5) |
| «No se pudo confirmar el envío» | La implementación no está en «Cualquier usuario», o cambiaste `Codigo.gs` sin publicar versión nueva |
| El admin dice «Clave incorrecta» | Revisa `clave_admin` en `Config` (sin espacios al final) |
| Un juego se ve en blanco | Seis juegos usan librerías de internet (three.js, Tailwind, PeerJS); en la ficha dicen «Requiere internet» |
| 404 al abrir un juego | GitHub distingue mayúsculas; las rutas de `juegos/` deben coincidir exactamente |

## Seguridad y privacidad

- No hay servidor: **no escribas contraseñas ni claves en ningún archivo del repositorio**. La URL del
  Apps Script es pública por diseño (solo permite lo que `Codigo.gs` autoriza).
- El PIN de los estudiantes se guarda cifrado (SHA-256 con su correo); nadie lo ve en la hoja.
  Es una protección adecuada para un aula, no para datos sensibles: pide a los estudiantes que **no
  reutilicen** un PIN de su banco o de otra cuenta.
- En el ranking solo aparece nombre + inicial del apellido. Los correos solo están en la hoja.
- La clave del admin nunca viaja en texto: el panel envía su huella SHA-256.
