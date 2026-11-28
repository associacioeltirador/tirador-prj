# AGENTS.md

## Estructura

- Aplicación por caso de uso: `index.html` en la raíz (acceso); `features/login/` y `features/infoSoci/` con su HTML/CSS/JS cuando lo necesiten; `shared/` para CSS, backend, sesión e imágenes. `AGENTS.md` y `MEMORY.md` son documentación, no código.
- Hoy `features/login/` solo tiene `login.js`; `features/infoSoci/` tiene `infoSoci.html` e `infoSoci.js`. No crear archivos vacíos solo por simetría.
- No hay manifiesto de paquete, build, tests, lint, CI ni framework: no busques `npm`/`pnpm`. Node.js sí está disponible para `node --check` sobre los JS. Verificación manual: abrir `index.html`; para ver `infoSoci` hay que acceder antes. Tailwind viene de CDN, necesita red.
- Las rutas son relativas al HTML que las contiene: `shared/...` desde la raíz, `../shared/...` desde `features/login/`, `../../shared/...` desde `features/infoSoci/`. Al mover un archivo, actualiza sus referencias. Evita rutas `/...` desde la raíz: fallan con `file://`.

## Idiomas

- Código (identificadores, variables y funciones nuevas) en inglés; comentarios de código en catalán; documentación (`AGENTS.md`, `MEMORY.md` y cualquier otra) en español. No mezclar: la UI y los comentarios son catalán, pero los documentos para agentes van en español.
- Los textos de la interfaz están en catalán (`lang="ca"`): son contenido del producto, no traducir.
- Las claves del contrato con el backend (`usuari`, `soci`, `nom`, `telefon`, `estat`, etc.) y los IDs del DOM se mantienen tal cual aunque estén en catalán: protocolo externo, no convención de nombres.

## Flujo de acceso

- `index.html` carga primero `shared/js/backend.js` y `shared/js/session.js`, después `features/login/login.js`. Mantén las funciones globales mientras los handlers sigan inline (`onsubmit="handleLogin(event)"`, `oninput="validarEmailInput()"`); al pasar a módulos ES hay que cambiar el HTML.
- El backend es una Web App de Apps Script externa; la URL y la petición viven solo en `shared/js/backend.js` (`BACKEND_URL`, `requestLogin()`). POST `JSON.stringify({action:"login",usuari,password})`, `Content-Type: text/plain;charset=utf-8`, `mode:"cors"`, `redirect:"follow"`. Respuesta esperada: `{success, token, soci:{nom,email,telefon,estat}, message?}`. Cambiar el protocolo requiere coordinación; el endpoint real hace falta para probar el acceso.
- `saveSession()` guarda en `sessionStorage`: `tirador_session_token`, `tirador_user_email` y `tirador_soci` (JSON del socio). `handleLogin()` redirige a `features/infoSoci/infoSoci.html`; allí `loadMemberInfo()` lee la sesión y, si no hay token, vuelve a `index.html`. El token no se reenvía al backend. `logout(redirectTo)` limpia la sesión y redirige.
- `infoSoci` sustituye al antiguo bloque `dashboardSection` de `index.html`: no hay dos vistas con los mismos datos.
- IDs: en `index.html` (`username`, `password`, `emailError`, `errorMsg`, `submitBtn`) los usa `features/login/login.js`; `loginSection` y `subtitle` quedan solo en el HTML. En `features/infoSoci/infoSoci.html` (`subtitle`, `valNom`, `valEmail`, `valTelefon`, `valEstat`) los usa `features/infoSoci/infoSoci.js`. Renombrar un ID usado obliga a cambiar el HTML y su JS.
