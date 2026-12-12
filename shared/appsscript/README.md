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

- `.env` nunca se sube: está en `.gitignore`.
- `shared/appsscript/files/` también está ignorado, porque el código de Apps Script puede contener IDs de hojas, nombres internos o secretos. Si quieres versionar ese código, usa un repositorio **privado** o revísalo antes de forzar su inclusión.
- Los scripts `authorize.mjs` y `sync.mjs` no contienen credenciales.
- El `AKfycb...` de `BACKEND_URL` sí es público: es la URL de la Web App, no un secreto. Cualquiera que la tenga puede llamarla, así que la validación debe estar siempre en el servidor.

No hace falta un repositorio local en tu servidor para proteger las credenciales; basta con no subirlas. Si quieres separar el frontend público del backend privado, lo más limpio es un repositorio privado para `shared/appsscript/files/`.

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

> `files/test.gs` no se versiona y es donde viven las funciones de prueba y la cuenta de test. No copies credenciales de prueba a `README.md`, `AGENTS.md`, `MEMORY.md` ni a ningún fichero versionado: el repositorio es público.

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
