# AGENTS.md

## Estructura

- Estructura por casos de uso donde la carpeta es la ruta pública: `index.html` + `login.js` en la raíz (`/`, acceso); `soci/index.html` + `soci/soci.js` (`/soci/`, información del socio); `shared/` para CSS, JavaScript de backend/sesión e imágenes. Cada ruta tiene su `index.html` (la raíz es el acceso; el resto, una carpeta por ruta), así la URL no expone nombres de arquitectura. `AGENTS.md` y `MEMORY.md` son documentación, no código.
- En GitHub Pages el árbol de ficheros es la URL: no crear carpetas tipo `features/`, `src/` o `pages/`, y no crear archivos vacíos por simetría.
- No hay manifiesto de paquete, build, tests, lint, CI ni framework: no busques `npm`/`pnpm`. Node.js sí está disponible para `node --check` sobre los JS. Verificación manual: servir con `python3 -m http.server 8000 --bind 127.0.0.1` y abrir `http://127.0.0.1:8000/`; con `file://` la CSP y las peticiones al backend no funcionan igual. Para ver `/soci/` hay que acceder antes. Tailwind viene de CDN, necesita red.
- Las rutas son relativas al HTML que las contiene (no usar rutas `/...`): `shared/...` desde la raíz y `../shared/...` desde `soci/`. Al mover un archivo, actualiza sus referencias; tras una reestructuración, busca rutas viejas.
- El backend vive en el proyecto de Apps Script (fuente de verdad y control de versiones). Las herramientas (`sync.mjs`, `authorize.mjs`) y la copia del backend están en el repo **privado** `associacioeltirador/tirador-tools`, fuera de este repo. Los valores sensibles (`spreadsheetId`, credenciales de prueba) van en **Script Properties** del proyecto y las credenciales OAuth en el `.env` local de ese repo privado.

## Idiomas

- Código (identificadores, variables y funciones nuevas) en inglés; comentarios de código en catalán; documentación (`AGENTS.md`, `MEMORY.md` y cualquier otra) en español. No mezclar: la UI y los comentarios son catalán, pero los documentos para agentes van en español.
- Los textos de la interfaz están en catalán (`lang="ca"`): son contenido del producto, no traducir.
- Las claves del contrato con el backend (`usuari`, `soci`, `nom`, `telefon`, `estat`, etc.) y los IDs del DOM se mantienen tal cual aunque estén en catalán: protocolo externo, no convención de nombres.

## Flujo de acceso

- `index.html` carga primero `shared/js/backend.js` y `shared/js/session.js`, después `login.js` (al final del `body`); `soci/index.html` hace lo mismo con `soci/soci.js`. No hay handlers inline (`onsubmit`, `oninput`, `onclick`): `initLoginForm()` e `initMemberInfo()` se ejecutan en `DOMContentLoaded` y registran los listeners con `addEventListener`. Mantén las funciones globales mientras los scripts sigan siendo clásicos; al pasar a módulos ES hay que cambiar el HTML.
- Los `<script>` propios llevan `?v=YYYYMMDDHHmm` para invalidar la caché del navegador (GitHub Pages cachea 10 minutos). Al modificar un JS, actualiza el `?v=` en todos los HTML que lo cargan (fecha y hora del cambio, para poder desplegar varias veces el mismo día).
- El backend es una Web App de Apps Script externa; la URL y la petición viven solo en `shared/js/backend.js` (`BACKEND_URL`, `requestBackend()`, `requestLogin()`, `requestSession()`, `requestLogout()`). POST `JSON.stringify({action,...})`, `Content-Type: text/plain;charset=utf-8`, `mode:"cors"`, `redirect:"follow"`. Acciones: `login` (`usuari`, `password`), `session` (`token`) y `logout` (`token`). Respuesta correcta de login: `{success:true, token, soci:{nom,email,telefon,estat}}`; `session` devuelve `{success:true, soci}`. Error: `{success:false, code, message}`, con `code` estable (`INVALID_REQUEST`, `UNKNOWN_ACTION`, `INVALID_CREDENTIALS`, `ACCOUNT_BLOCKED`, `ACCOUNT_INACTIVE`, `SESSION_INVALID`, `SERVER_ERROR`). `login.js` muestra `message` y usa `code` como fallback. Cambiar el protocolo requiere coordinación; el endpoint real hace falta para probar el acceso.
- `saveSession()` guarda en `sessionStorage`: `tirador_session_token`, `tirador_user_email` y `tirador_soci` (JSON del socio). `handleLogin()` redirige a `soci/` (`/soci/`); allí `loadMemberInfo()` valida el token con la acción `session`, actualiza `tirador_soci` con los datos del servidor y, si no es válido, limpia la sesión y vuelve al acceso (`../`). La sesión vive en `CacheService` 2 horas con renovación al validar. El token sí se envía al backend para `session` y `logout`, nunca en la URL. `logout(redirectTo)` revoca la sesión en servidor, limpia la sesión local y redirige.
- La página del socio (`/soci/`) sustituye al antiguo bloque `dashboardSection` de `index.html`: no hay dos vistas con los mismos datos.
- IDs: en `index.html` (`loginForm`, `username`, `password`, `emailError`, `errorMsg`, `submitBtn`) los usa `login.js`; `loginSection` y `subtitle` quedan solo en el HTML. En `soci/index.html` (`subtitle`, `valNom`, `valEmail`, `valTelefon`, `valEstat`, `logoutBtn`) los usa `soci/soci.js`. Renombrar un ID usado obliga a cambiar el HTML y su JS.

## Seguridad del frontend

- Ambos HTML incluyen una `Content-Security-Policy` en un `<meta>` antes de cargar Tailwind: solo scripts propios y `cdn.tailwindcss.com`, estilos inline (Tailwind los inyecta), imágenes propias/`data:`, y `connect-src` limitado a `script.google.com` y `script.googleusercontent.com`. No añadas scripts, CDNs ni orígenes al CSP sin necesidad.
- No uses `innerHTML`, `insertAdjacentHTML`, `eval` ni handlers inline: rompen la CSP o abren la puerta a XSS. Usa `textContent` y `addEventListener`.
- La CSP se aplica por `<meta>` porque GitHub Pages no permite cabeceras personalizadas. `frame-ancestors` no funciona por `<meta>`.
- `sessionStorage` sigue siendo legible por JavaScript del mismo origen; el token de sesión es *bearer* y dura 2 horas. La CSP y el uso de `textContent` son la mitigación real.

## Git

- El agente tiene prohibido ejecutar `git commit` por su cuenta. Cuando el trabajo esté listo, debe avisar y proponer un mensaje de commit; el usuario decide y ejecuta el commit.
- Tampoco debe ejecutar `git push` sin que el usuario lo pida explícitamente.
- El repo es público: nunca se versionan `.env` ni valores reales de credenciales. Hay un hook en `.githooks/pre-commit` que bloquea `.env`, `GOCSPX-`, refresh tokens, `SCRIPT_ID`, `CLIENT_SECRET` y `spreadsheetId` hardcodeados; se activa con `git config core.hooksPath .githooks`.
- Solo se sube a GitHub lo que forma parte de la aplicación web (`index.html`, `login.js`, `soci/`, `shared/css`, `shared/js`, `shared/images`) y su documentación (`AGENTS.md`, `MEMORY.md`). Herramientas, scripts de sincronización, configuración y credenciales se quedan en el proyecto local del equipo (o en un repo privado) y deben estar en `.gitignore`.
- GitHub es el destino de despliegue de GitHub Pages, no la fuente de verdad de todo el proyecto: no se añaden al repo público ficheros que solo sirven para desarrollar o administrar.
