# MEMORY.md — diario del proyecto

Propósito: continuidad entre sesiones de OpenCode. Léelo al empezar y actualízalo al terminar. Máximo 50 líneas: conserva solo lo que no se deduce del código.

## Estado actual (2026-12-12)

- Rama de trabajo: `first-steps-IA-reestructuracion-proyecto` (creada desde `main`); aquí se commitea toda la reestructuración. Pusheada a `origin`; últimos commits: `4bc3c2e` (herramientas Apps Script) y `37b1599` (sesiones, errores y CSP).
- Estructura por casos de uso donde la carpeta es la ruta: `index.html` + `login.js` en la raíz (`/`, acceso); `soci/index.html` + `soci/soci.js` (`/soci/`, socio); `shared/css/{base,components}.css`, `shared/js/{backend,session}.js`, `shared/images/logo.png`.
- `index.html` es solo el acceso: se quitó `dashboardSection`. Tras un login correcto redirige a `soci/` (`/soci/`).
- La página del socio valida el token contra la acción `session`, actualiza `tirador_soci` con la respuesta del servidor y vuelve al acceso (`../`) si la sesión no es válida. `logout(redirectTo)` revoca la sesión en servidor, limpia `sessionStorage` y redirige.
- `AGENTS.md` y `MEMORY.md` versionados; documentación en español, comentarios de código en catalán. `AGENTS.md` prohíbe al agente commitear o pushear por su cuenta.
- Node.js v22 disponible en `/usr/bin/node`: `node --check` pasa en los cuatro JS. No hay npm ni build.
- Verificado en local con `python3 -m http.server 8000`: `/`, `/soci/` y los assets dieron 200; servidor detenido. Login real probado por el usuario contra el backend desplegado: funciona OK.
- Conexión directa con Apps Script vía `shared/appsscript/{authorize,sync}.mjs`: `pull`, `push`, `deploy` y `run` funcionan (incluye argumentos). `.env`, `shared/appsscript/files/` y los backups están ignorados por Git.
- Cuenta de prueba `nose@nose.es` creada/actualizada con `testCreateTestMember`; la contraseña solo vive en `test.gs`, que no se versiona. No poner credenciales en documentos del repo público.

## Decisiones y por qué

- La carpeta de primer nivel es la ruta pública (`/`, `/soci/`): en GitHub Pages el árbol es la URL, así que no hay `features/` ni nombres de arquitectura; cada ruta lleva su `index.html` y su JS al lado.
- `index.html` se queda en la raíz como entrypoint; rutas relativas al HTML (`shared/...`, `../shared/...`). Las rutas `/...` rompen con `file://`.
- La página del socio sustituye al panel del index para no duplicar los datos del socio.
- Sesión de servidor en `CacheService` con TTL de 2 horas y renovación al validar; el token se guarda en `sessionStorage` y se envía en el cuerpo para `session`/`logout`.
- Errores del backend con `code` estable (`INVALID_CREDENTIALS`, `ACCOUNT_BLOCKED`, `ACCOUNT_INACTIVE`, `INVALID_REQUEST`, `UNKNOWN_ACTION`, `SESSION_INVALID`, `SERVER_ERROR`); `login.js` muestra `message` y usa `code` como fallback.
- Identificadores nuevos en inglés; comentarios en catalán; documentos en español. Claves del backend e IDs del DOM se conservan (contrato externo).
- `validarEmailInput()`, `handleLogin()` y `logout()` siguen globales (scripts clásicos), pero los listeners se registran en `DOMContentLoaded` con `addEventListener`; no hay handlers inline.
- Ambos HTML llevan CSP por `<meta>` (Tailwind CDN, estilos inline, backend Apps Script) y `referrer: no-referrer`. Se sirve en local con `python3 -m http.server`; con `file://` la CSP no se comporta igual.

## Aprendizajes y errores a evitar

- `opencode --continue` retoma la sesión más reciente; para la anterior, `opencode --session <id>`. `--session` abre la TUI: no lanzarla desde el shell del agente.
- Anunciar una edición no es hacerla: revisar `git status`/`git diff` antes de cerrar una sesión.
- Mover un archivo sin actualizar sus referencias rompe la página; buscar rutas viejas tras cualquier reestructuración.
- No buscar comandos `npm`; no hay build ni tests automáticos. Para revisar en local: `python3 -m http.server 8000 --bind 127.0.0.1`.

## Próximos pasos

1. Comprobación visual en navegador del flujo login → `/soci/` → logout y de la CSP (en este entorno no hay navegador).
2. Pendiente: invalidación inmediata de sesiones al cambiar `estat`/contraseña y centralizar el `spreadsheetId`.
3. Mejora opcional: hash de contraseñas con PBKDF2 iterado.
