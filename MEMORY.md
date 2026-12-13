# MEMORY.md — diario del proyecto

Propósito: continuidad entre sesiones de OpenCode. Léelo al empezar y actualízalo al terminar. Máximo 50 líneas: conserva solo lo que no se deduce del código.

## Estado actual (2026-12-13)

- `first-steps-IA-reestructuracion-proyecto` mergeada en `main`. La rama se reescribió (push forzado) para eliminar el commit que introdujo los secrets (`f0f95d2`); el historial ya no los contiene.
- Estructura por casos de uso donde la carpeta es la ruta: `index.html` + `login.js` en la raíz (`/`, acceso); `soci/index.html` + `soci/soci.js` (`/soci/`, socio); `shared/css/{base,components}.css`, `shared/js/{backend,session}.js`, `shared/images/logo.png`.
- `index.html` es solo el acceso; tras un login correcto redirige a `soci/` (`/soci/`).
- La página del socio valida el token con la acción `session`, actualiza `tirador_soci` con la respuesta del servidor y vuelve al acceso (`../`) si la sesión no es válida. `logout(redirectTo)` revoca la sesión en servidor, limpia `sessionStorage` y redirige.
- El backend vive en el proyecto de Apps Script (fuente de verdad, con su propio historial de versiones). Las herramientas (`sync.mjs`, `authorize.mjs`) y la copia del backend están en el repo **privado** `associacioeltirador/tirador-tools`; no se versionan en el repo público. Los secretos se leen de Script Properties (`SPREADSHEET_ID`, `TEST_*`), ya fijadas en el proyecto.
- Node.js v22 disponible en `/usr/bin/node`: `node --check` pasa en los cuatro JS. No hay npm ni build.
- Verificado en local con `python3 -m http.server 8000`: `/`, `/soci/` y los assets dieron 200; servidor detenido. Login real probado por el usuario contra el backend desplegado: funciona OK.

## Decisiones y por qué

- La carpeta de primer nivel es la ruta pública (`/`, `/soci/`): en GitHub Pages el árbol es la URL, así que no hay `features/` ni nombres de arquitectura; cada ruta lleva su `index.html` y su JS al lado.
- `index.html` se queda en la raíz como entrypoint; rutas relativas al HTML (`shared/...`, `../shared/...`). Las rutas `/...` rompen con `file://`.
- La página del socio sustituye al panel del index para no duplicar los datos del socio.
- Sesión de servidor en `CacheService` con TTL de 2 horas y renovación al validar; el token se guarda en `sessionStorage` y se envía en el cuerpo para `session`/`logout`.
- Endurecimiento del front: `requestBackend` aborta a los 20 s, `saveSession` rechaza respuestas incompletas, `getSession` tolera JSON corrupto, `logout` valida el destino con `isSafeRedirect()`.
- Errores del backend con `code` estable (`INVALID_CREDENTIALS`, `ACCOUNT_BLOCKED`, `ACCOUNT_INACTIVE`, `INVALID_REQUEST`, `UNKNOWN_ACTION`, `SESSION_INVALID`, `SERVER_ERROR`); `login.js` muestra `message` y usa `code` como fallback.
- Repo público: en los `.gs` no va ningún ID ni credencial (solo `***`); los valores reales viven en Script Properties. `.env` (OAuth) nunca se commitea.
- Rendimiento: se acepta la latencia de Apps Script + hoja (~2 s por login, ~1 s por petición). Si aparece un hosting gratuito o de muy bajo coste para Quarkus + MariaDB, se valorará migrar el backend manteniendo el contrato JSON del frontend.
- Identificadores nuevos en inglés; comentarios en catalán; documentos en español. Claves del backend e IDs del DOM se conservan (contrato externo).
- `validarEmailInput()`, `handleLogin()` y `logout()` siguen globales (scripts clásicos), pero los listeners se registran en `DOMContentLoaded` con `addEventListener`; no hay handlers inline.
- Ambos HTML llevan CSP por `<meta>` (Tailwind CDN, estilos inline, backend Apps Script) y `referrer: no-referrer`. Se sirve en local con `python3 -m http.server`; con `file://` la CSP no se comporta igual.

## Aprendizajes y errores a evitar

- Un rebase interactivo con `GIT_SEQUENCE_EDITOR="sed s/^pick /drop /"` elimina *todos* los commits: hay que filtrar por línea, no sustituir todo.
- `git mv` deja el rename en el índice pero no el contenido editado: revisar `git show :ruta` antes de commitear.
- Anunciar una edición no es hacerla: revisar `git status`/`git diff` antes de cerrar una sesión.
- Mover un archivo sin actualizar sus referencias rompe la página; buscar rutas viejas tras cualquier reestructuración.
- `node --check` no acepta `.gs`: usar `node --check --input-type=commonjs - < fichero.gs`.
- No buscar comandos `npm`; no hay build ni tests automáticos. Para revisar en local: `python3 -m http.server 8000 --bind 127.0.0.1`.

## Próximos pasos

1. Pendiente: pedir a GitHub Support que purgue el commit `f0f95d2` (el force-push no lo elimina; las credenciales filtradas ya están revocadas y el secret viejo es inválido).
2. Pendiente: invalidación inmediata de sesiones al cambiar `estat`/contraseña y centralizar el `spreadsheetId`.
3. Mejora opcional: hash de contraseñas con PBKDF2 iterado.
