// Sincronització del projecte d'Apps Script amb el repositori
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.join(SCRIPT_DIR, ".env");
const FILES_DIR = path.join(SCRIPT_DIR, "files");
const API_ROOT = "https://script.googleapis.com/v1";

let cachedAccessToken = null;

function loadEnv(filePath) {
    const values = {};

    if (!existsSync(filePath)) {
        return values;
    }

    for (const rawLine of readFileSync(filePath, "utf8").split(/\r?\n/)) {
        const line = rawLine.trim();

        if (!line || line.startsWith("#")) {
            continue;
        }

        const separator = line.indexOf("=");

        if (separator === -1) {
            continue;
        }

        const key = line.slice(0, separator).trim();
        let value = line.slice(separator + 1).trim();

        if (
            (value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))
        ) {
            value = value.slice(1, -1);
        }

        values[key] = value;
    }

    return values;
}

const env = loadEnv(ENV_PATH);
const command = process.argv[2] || "pull";

function requireEnv(keys) {
    const missing = keys.filter((key) => !env[key]);

    if (missing.length) {
        console.error(`Falten variables a .env: ${missing.join(", ")}`);
        process.exit(1);
    }
}

async function getAccessToken() {
    if (cachedAccessToken) {
        return cachedAccessToken;
    }

    requireEnv(["CLIENT_ID", "CLIENT_SECRET", "REFRESH_TOKEN"]);

    const body = new URLSearchParams({
        client_id: env.CLIENT_ID,
        client_secret: env.CLIENT_SECRET,
        refresh_token: env.REFRESH_TOKEN,
        grant_type: "refresh_token"
    });

    const response = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body
    });

    const data = await response.json();

    if (!response.ok || !data.access_token) {
        throw new Error(data.error_description || data.error || "No s'ha obtingut access token");
    }

    cachedAccessToken = data.access_token;
    return cachedAccessToken;
}

async function api(resource, init = {}) {
    requireEnv(["SCRIPT_ID"]);

    const accessToken = await getAccessToken();
    const url = `${API_ROOT}/projects/${encodeURIComponent(env.SCRIPT_ID)}/${resource}`;

    const response = await fetch(url, {
        ...init,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
            ...(init.headers || {})
        }
    });

    const text = await response.text();
    let data;

    try {
        data = text ? JSON.parse(text) : {};
    } catch {
        data = text;
    }

    if (!response.ok) {
        const message = typeof data === "object" && data.error ? data.error.message : data;
        throw new Error(`API error ${response.status}: ${message}`);
    }

    return data;
}

const EXTENSION_BY_TYPE = {
    SERVER_JS: ".gs",
    HTML: ".html",
    JSON: ".json"
};

const TYPE_BY_EXTENSION = {
    ".gs": "SERVER_JS",
    ".html": "HTML",
    ".json": "JSON"
};

function safeFileName(name) {
    return path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "_");
}

async function pull() {
    const content = await api("content");

    mkdirSync(FILES_DIR, { recursive: true });

    for (const file of content.files || []) {
        const extension = EXTENSION_BY_TYPE[file.type] || `.${String(file.type).toLowerCase()}`;
        const filePath = path.join(FILES_DIR, `${safeFileName(file.name)}${extension}`);

        writeFileSync(filePath, file.source || "", "utf8");
        console.log(`${String(file.type).padEnd(10)} ${path.relative(SCRIPT_DIR, filePath)}`);
    }

    console.log(`Descarregats ${content.files?.length || 0} fitxers.`);
}

function readLocalFiles() {
    if (!existsSync(FILES_DIR)) {
        throw new Error("No existeix shared/appsscript/files. Executa primer: node sync.mjs pull");
    }

    // Els fitxers ocults (.env, backups) són locals i no es pugen a Apps Script
    return readdirSync(FILES_DIR).filter((entry) => !entry.startsWith(".")).map((entry) => {
        const extension = path.extname(entry).toLowerCase();
        const type = TYPE_BY_EXTENSION[extension];

        if (!type) {
            throw new Error(`Extensió no suportada: ${entry}`);
        }

        return {
            name: path.basename(entry, extension),
            type: type,
            source: readFileSync(path.join(FILES_DIR, entry), "utf8")
        };
    });
}

async function push() {
    const files = readLocalFiles();

    if (!files.some((file) => file.name === "appsscript" && file.type === "JSON")) {
        throw new Error("Falta appsscript.json al directori files");
    }

    const result = await api("content", {
        method: "PUT",
        body: JSON.stringify({ files: files })
    });

    console.log(`Pujats ${result.files?.length || files.length} fitxers a l'HEAD del projecte.`);
}

async function deploy() {
    requireEnv(["DEPLOYMENT_ID"]);

    const version = await api("versions", {
        method: "POST",
        body: JSON.stringify({ description: "Actualització des del repo" })
    });

    const versionNumber = version.versionNumber;

    if (!versionNumber) {
        throw new Error("No s'ha creat la versió");
    }

    const deployment = await api(`deployments/${encodeURIComponent(env.DEPLOYMENT_ID)}`, {
        method: "PUT",
        body: JSON.stringify({
            deploymentConfig: {
                scriptId: env.SCRIPT_ID,
                versionNumber: versionNumber,
                manifestFileName: "appsscript",
                description: "Actualització des del repo"
            }
        })
    });

    console.log(`Versió ${versionNumber} desplegada al deployment ${deployment.deploymentId || env.DEPLOYMENT_ID}.`);
}

async function runFunction() {
    const functionName = process.argv[3];
    const parameters = process.argv.slice(4);
    const deploymentId = env.API_DEPLOYMENT_ID || env.DEPLOYMENT_ID;

    if (!functionName) {
        throw new Error("Ús: node sync.mjs run <funció> [arguments...]");
    }

    if (!deploymentId) {
        throw new Error("Falten API_DEPLOYMENT_ID i DEPLOYMENT_ID a .env");
    }

    const accessToken = await getAccessToken();
    const response = await fetch(`https://script.googleapis.com/v1/scripts/${encodeURIComponent(deploymentId)}:run`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({
            function: functionName,
            parameters: parameters,
            devMode: true
        })
    });

    const text = await response.text();
    let data;

    try {
        data = text ? JSON.parse(text) : {};
    } catch {
        data = text;
    }

    if (!response.ok) {
        const message = typeof data === "object" && data.error ? data.error.message : data;
        throw new Error(`API error ${response.status}: ${message}`);
    }

    console.log(JSON.stringify(data, null, 2));

    if (data.error) {
        process.exitCode = 1;
    }
}

const commands = {
    pull: pull,
    push: push,
    deploy: deploy,
    run: runFunction
};

const action = commands[command];

if (!action) {
    console.error("Ús: node sync.mjs pull | push | deploy | run <funció> [arguments...]");
    process.exit(1);
}

try {
    await action();
} catch (err) {
    console.error(err.message);
    process.exitCode = 1;
}
