# MEMORY.md — diario del proyecto

Propósito: continuidad entre sesiones de OpenCode. Léelo al empezar y actualízalo al terminar. Máximo 50 líneas: conserva solo lo que no se deduce del código.

## Estado actual (2026-11-29)

- Sesión cerrada: reestructuración commiteada en `first-steps-IA-reestructuracion-proyecto` (`6541f97`, `4e0e3d2`), pusheada y mergeada en `main` mediante PR #1 (merge commit `faccb2d`). `main` local y `origin/main` están sincronizados; la rama mergeada aún existe y se puede borrar.
- Estructura por caso de uso: `index.html` en la raíz; `features/login/login.js`, `features/infoSoci/{infoSoci.html,infoSoci.js}`; `shared/css/{base,components}.css`, `shared/js/{backend,session}.js`, `shared/resources/images/logo.png`.
- `index.html` es solo el acceso: se quitó `dashboardSection`. Tras un login correcto redirige a `features/infoSoci/infoSoci.html`.
- `infoSoci` lee los datos del socio desde `sessionStorage` (`tirador_soci`) y vuelve al login si no hay token. `logout(redirectTo)` limpia la sesión y redirige.
- `AGENTS.md` y `MEMORY.md` ya commiteados y publicados; documentación en español, comentarios de código en catalán.
- Node.js v22 disponible en `/usr/bin/node`: `node --check` pasa en los cuatro JS. No hay npm ni build.
- Verificado en local con `python3 -m http.server 8000`: `/`, `infoSoci` y los assets dieron 200; servidor detenido. Login real probado por el usuario contra el backend desplegado: funciona OK.
- Endurecimiento front sin tocar el contrato de Apps Script: `saveSession` rechaza respuestas incompletas, `getSession` tolera JSON corrupto y limpia la sesión, `requestLogin` aborta a los 20 s, `logout` valida el destino con `isSafeRedirect()` y `infoSoci` pinta `|| ''`. **Pendiente:** el token sigue sin verificarse en el backend, así que la sesión se puede falsificar desde `sessionStorage`.
- Hay trabajo sin commitear del usuario en `shared/appsscript/` (y `.gitignore`): no incluirlo en los commits de esta tarea.

## Decisiones y por qué

- Feature-first: cada pantalla agrupa su HTML/CSS/JS; `shared/` evita duplicar `BACKEND_URL`, sesión y estilos de marca. No crear archivos vacíos por simetría (hoy no hay `login.css`).
- `index.html` se queda en la raíz como entrypoint; rutas relativas al HTML (`shared/...`, `../shared/...`, `../../shared/...`). Las rutas `/...` rompen con `file://`.
- `infoSoci` sustituye al panel del index para no duplicar los datos del socio.
- Nueva clave `tirador_soci` (JSON): el backend sigue devolviendo los datos en la respuesta de login, sin cambiar el protocolo ni reenviar el token.
- Identificadores nuevos en inglés; comentarios en catalán; documentos en español. Claves del backend e IDs del DOM se conservan (contrato externo).
- `validarEmailInput()`, `handleLogin()` y `logout()` siguen globales por los handlers inline del HTML.

## Aprendizajes y errores a evitar

- `opencode --continue` retoma la sesión más reciente; para la anterior, `opencode --session <id>`. `--session` abre la TUI: no lanzarla desde el shell del agente.
- Anunciar una edición no es hacerla: revisar `git status`/`git diff` antes de cerrar una sesión.
- Mover un archivo sin actualizar sus referencias rompe la página; buscar rutas viejas tras cualquier reestructuración.
- No buscar comandos `npm`; no hay build ni tests automáticos. Para revisar en local: `python3 -m http.server 8000 --bind 127.0.0.1`.
- Push HTTPS a GitHub requiere PAT: el usuario configuró `credential.helper=store`; la clave `~/.ssh/egir_key` no está autorizada en GitHub. No hay CLI `gh`; los PR se verifican con `curl` a `api.github.com/repos/associacioeltirador/tirador-prj/pulls`.

## Próximos pasos

1. Borrar `first-steps-IA-reestructuracion-proyecto` si ya no se quiere (está mergeada).
2. No repetir la prueba de login real salvo cambio en el backend o en `BACKEND_URL`.
