# Conexión con Google Apps Script

Esta carpeta permite leer y escribir los `.gs` del proyecto de Apps Script desde el repositorio, usando solo Node.js (no hace falta `npm install`).

## Preparación única

1. Copia `.env.example` a `.env`.
2. Rellena `SCRIPT_ID`, `CLIENT_ID` y `CLIENT_SECRET`.
   - El `SCRIPT_ID` está en `https://script.google.com/home/projects/<SCRIPT_ID>/edit`. **No** es el `AKfycb...` de la Web App.
   - El `AKfycb...` de `BACKEND_URL` es el `DEPLOYMENT_ID`, útil para el paso de despliegue.
3. En Cloud Console, habilita la **Google Apps Script API** para el proyecto de Google Cloud asociado al script.
4. Crea un **OAuth client ID** de tipo *Desktop app*. Añade tu cuenta como *test user* en la pantalla de consentimiento si el proyecto está en modo *Testing*.
5. Ejecuta la autorización:

   ```bash
   node shared/appsscript/authorize.mjs
   ```

   Abre la URL que imprime, acepta los permisos y el script guardará `REFRESH_TOKEN` en `.env`.

`.env` está ignorado por Git. No compartas su contenido.

## Repositorio público

Este repositorio es público, así que:

- `.env` nunca se sube: está en `.gitignore` y contiene las credenciales OAuth.
- `shared/appsscript/files/` **no se versiona**: es la copia local que baja y sube `sync.mjs`. La fuente de verdad es el proyecto de Apps Script.
- Aun así, el código no debe contener secretos: los IDs y contraseñas se leen de **Script Properties** del proyecto de Apps Script.
- Los scripts `authorize.mjs` y `sync.mjs` no contienen credenciales.
- El `AKfycb...` de `BACKEND_URL` sí es público: es la URL de la Web App, no un secreto. Cualquiera que la tenga puede llamarla, así que la validación debe estar siempre en el servidor.

## Script Properties

El código lee estos valores con `PropertiesService`; no van en el repositorio:

| Clave | Uso |
|---|---|
| `SPREADSHEET_ID` | Hoja de cálculo de socios (obligatoria) |
| `TEST_LOGIN_EMAIL` / `TEST_LOGIN_PASSWORD` | Cuenta para `testLoginWithScriptProperties` |
| `TEST_MEMBER_EMAIL` / `TEST_MEMBER_PASSWORD` | Cuenta para `testCreateTestMember` |
| `TEST_HASH_PASSWORD` | Entrada de `testPasswordHash` |

Se pueden fijar desde la UI (Project Settings → Script properties) o con:

```bash
node shared/appsscript/sync.mjs run setScriptProperties '{"SPREADSHEET_ID":"..."}'
```

Tras cambiar el código, el orden es `push` → (fijar properties si faltan) → `deploy`.

## Uso

```bash
# Bajar los .gs, .html y appsscript.json a shared/appsscript/files/
node shared/appsscript/sync.mjs pull

# Subir los ficheros locales al HEAD del proyecto
node shared/appsscript/sync.mjs push

# Crear versión nueva y actualizar el deployment de la Web App
node shared/appsscript/sync.mjs deploy

# Ejecutar una función del proyecto (tests)
node shared/appsscript/sync.mjs run testPasswordHash

# Pasar argumentos a la función
node shared/appsscript/sync.mjs run testMemberLookup 'correu@example.com'
```

`run` usa `API_DEPLOYMENT_ID` si está definido; si no, usa `DEPLOYMENT_ID`. El deployment debe tener un entry point `EXECUTION_API`, que se activa con `executionApi` en `appsscript.json`. Los argumentos extra se envían como `parameters` y llegan a la función como `string`.

> `files/` es una copia local ignorada por Git; no la commitees. No copies credenciales reales a `README.md`, `AGENTS.md`, `MEMORY.md` ni a ningún fichero versionado: el repositorio es público. Usa Script Properties para los valores sensibles.

`push` reemplaza **todo** el contenido del proyecto, así que siempre hay que haber hecho `pull` antes y conservar todos los ficheros, incluido `appsscript.json`.

Para validar sintaxis antes de subir:

```bash
node --check --input-type=commonjs - < shared/appsscript/files/Controller.gs
```

`node --check` no acepta la extensión `.gs` directamente, por eso se pasa el contenido por stdin. No ejecuta funciones de Apps Script (`SpreadsheetApp`, `ContentService`, etc.), pero detecta errores de sintaxis.

## Permisos usados

- `https://www.googleapis.com/auth/script.projects` — leer/escribir el código.
- `https://www.googleapis.com/auth/script.deployments` — crear versión y actualizar el deployment.
- `https://www.googleapis.com/auth/spreadsheets` — ejecutar tests que leen la hoja.
- `https://www.googleapis.com/auth/script.storage` — ejecutar tests que usan Script Properties.

Los dos últimos solo son necesarios para ejecutar tests vía `scripts.run`; `pull`, `push` y `deploy` no los necesitan.

## Flujo recomendado

1. `pull` → yo leo y edito los ficheros en `shared/appsscript/files/`.
2. `node --check` sobre los `.gs` modificados.
3. `push` → el código queda en el HEAD del proyecto.
4. `deploy` → la Web App empieza a servir la versión nueva.
