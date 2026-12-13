# MEMORY.md — diario del proyecto

Propósito: continuidad entre sesiones de OpenCode. Léelo al empezar y actualízalo al terminar. Máximo 50 líneas: conserva solo lo que no se deduce del código.

## Estado actual (2026-12-12)

- Sesión cerrada: reestructuración commiteada en `first-steps-IA-reestructuracion-proyecto` (`6541f97`, `4e0e3d2`), pusheada y mergeada en `main` mediante PR #1 (merge commit `faccb2d`). `main` local y `origin/main` están sincronizados; la rama mergeada aún existe y se puede borrar.
- Estructura por caso de uso: `index.html` en la raíz; `features/login/login.js`, `features/infoSoci/{infoSoci.html,infoSoci.js}`; `shared/css/{base,components}.css`, `shared/js/{backend,session}.js`, `shared/resources/images/logo.png`.
- `index.html` es solo el acceso: se quitó `dashboardSection`. Tras un login correcto redirige a `features/infoSoci/infoSoci.html`.
- `infoSoci` lee los datos del socio desde `sessionStorage` (`tirador_soci`) y vuelve al login si no hay token. `logout(redirectTo)` limpia la sesión y redirige.
- `AGENTS.md` y `MEMORY.md` ya commiteados y publicados; documentación en español, comentarios de código en catalán.
- Node.js v22 disponible en `/usr/bin/node`: `node --check` pasa en los cuatro JS. No hay npm ni build.
- Verificado en local con `python3 -m http.server 8000`: `/`, `/soci/` y los assets dieron 200; servidor detenido. Login real probado por el usuario contra el backend desplegado: funciona OK.
- Conexión directa con Apps Script vía `shared/appsscript/{authorize,sync}.mjs`: `pull`, `push`, `deploy` y `run` funcionan (incluye argumentos). El código del backend se versiona en `shared/appsscript/files/` con los secretos sustituidos por `***`; `shared/appsscript/.env` (credenciales OAuth) sigue ignorado.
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
- Push HTTPS a GitHub requiere PAT: el usuario configuró `credential.helper=store`; la clave `~/.ssh/egir_key` no está autorizada en GitHub. No hay CLI `gh`; los PR se verifican con `curl` a `api.github.com/repos/associacioeltirador/tirador-prj/pulls`.

## Próximos pasos

1. Borrar `first-steps-IA-reestructuracion-proyecto` si ya no se quiere (está mergeada).
2. No repetir la prueba de login real salvo cambio en el backend o en `BACKEND_URL`.

