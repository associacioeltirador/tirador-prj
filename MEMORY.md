# MEMORY.md — diario del proyecto

Propósito: continuidad entre sesiones de OpenCode. Léelo al empezar y actualízalo al terminar. Máximo 50 líneas: conserva solo lo que no se deduce del código.

## Estado actual (2026-12-13)

### Repos y cuentas

- `associacioeltirador/tirador-prj` (público): web en GitHub Pages. `main` limpio y sincronizado.
- `associacioeltirador/tirador-tools` (privado): `sync.mjs`, `authorize.mjs`, `.env` y copia de los `.gs`. El backend real vive en Apps Script (Script Properties `SPREADSHEET_ID`, `TEST_*`).
- `egiregira/quarkus_asso` (privado, rama `develop`): backend nuevo Quarkus 3.19.3 + Java 21 + MariaDB.

### Web

- Estructura por rutas: `index.html` + `login.js` (`/`), `soci/index.html` + `soci/soci.js` (`/soci/`), `shared/{css,js,images}`.
- `soci/soci.js` pinta los datos de `sessionStorage` al instante y valida el token con `session` en segundo plano; si falla, limpia y vuelve a `../`.
- Los `<script>` propios llevan `?v=YYYYMMDDHHmm`; al tocar un JS hay que actualizar el `?v=` en ambos HTML (Pages cachea 10 min).

### Migración a Quarkus (Fase 0 hecha)

- `PLAN_ORACLE_CLOUD.md` y `AGENTS.md` en `quarkus_asso`: plan de Oracle Always Free (fases, backups, riesgos) y convenciones del repo.
- Cambios: secretos de MariaDB a `.env` (ignorado), perfil `%prod` por variables, CORS para Pages, SmallRye Health y Liquibase (`db/changeLog-master-assos.xml`). Verificado `/q/health` y creación de `partner` contra una BD temporal.
- Commit `0b061d8` en `develop` **sin push**: la clave SSH no está registrada en la cuenta `egiregira`. `~/.ssh/config` ya apunta a `egir_key`.

## Decisiones y por qué

- La carpeta de primer nivel es la ruta pública (`/`, `/soci/`): en Pages el árbol es la URL; sin `features/` ni nombres de arquitectura.
- Sesión de servidor en `CacheService` (2 h); token en `sessionStorage`, enviado en el cuerpo para `session`/`logout`. Errores con `code` estable.
- El repo público solo lleva la web y sus documentos; herramientas, configuración y `.env` viven en repos privados.
- Rendimiento aceptado: Apps Script + hoja ~2 s por login. La migración a Quarkus se hará cuando haya hosting gratuito o de bajo coste (Oracle Always Free).
- Cache-busting manual con `?v=`: no hay build que lo actualice.
- Quarkus: Liquibase solo en `%prod`; en dev Hibernate `update` y en test `drop-and-create`.
- No exponer `/PartnerCard/{dni}` sin autenticación; contraseñas nuevas con BCrypt/Argon2.
- Comentarios: web en catalán, Quarkus en español; identificadores en inglés.

## Aprendizajes y errores a evitar

- Un rebase con `GIT_SEQUENCE_EDITOR="sed s/^pick /drop /"` borra todos los commits: filtrar por línea.
- `git mv` no guarda el contenido editado: revisar `git show :ruta` antes de commitear.
- Anunciar una edición no es hacerla: revisar `git status`/`git diff` antes de cerrar.
- `node --check` no acepta `.gs`: usar `node --check --input-type=commonjs - < fichero.gs`.
- Las credenciales HTTPS guardadas son de la cuenta de la asociación; `egiregira` necesita su propia clave SSH.
- Tras desplegar en Pages, el navegador puede servir JS antiguo hasta 10 min: recarga forzada.

## Próximos pasos

1. Añadir `egir_key.pub` a la cuenta `egiregira` y hacer `git push origin develop` (commit `0b061d8`).
2. Rotar la contraseña de MariaDB y quitarla de `Docu_tecnica.docx`; opcional limpiar el historial (`166dbce`).
3. Fase 1 Oracle: VCN, VM Ampere, Docker, Caddy con TLS y `/q/health` desplegado.
4. Autenticación en Quarkus antes de publicar datos personales; luego migrar datos y cambiar `BACKEND_URL`.
5. Pedir a GitHub Support que purgue el commit `f0f95d2`; ya no es explotable pero sigue accesible.
6. Añadir `develop` al CI de `quarkus_asso` (hoy solo corre en `main`).
