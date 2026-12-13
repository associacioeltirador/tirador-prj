// Autorització OAuth inicial per obtenir el refresh token d'Apps Script
import http from "node:http";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.join(SCRIPT_DIR, ".env");
const SCOPES = [
    "https://www.googleapis.com/auth/script.projects",
    "https://www.googleapis.com/auth/script.deployments",
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/script.storage"
].join(" ");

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

function saveEnv(filePath, values) {
    const lines = [];

    for (const [key, value] of Object.entries(values)) {
        if (value === undefined || value === null) {
            continue;
        }

        lines.push(`${key}=${value}`);
    }

    writeFileSync(filePath, `${lines.join("\n")}\n`, "utf8");
}

const env = loadEnv(ENV_PATH);
const clientId = env.CLIENT_ID;
const clientSecret = env.CLIENT_SECRET;
const redirectUri = env.REDIRECT_URI || "http://localhost:8080/callback";

if (!clientId || !clientSecret) {
    console.error("Falten CLIENT_ID i CLIENT_SECRET a shared/appsscript/.env");
    process.exit(1);
}

const state = randomBytes(16).toString("hex");
const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");

authUrl.searchParams.set("client_id", clientId);
authUrl.searchParams.set("redirect_uri", redirectUri);
authUrl.searchParams.set("response_type", "code");
authUrl.searchParams.set("scope", SCOPES);
authUrl.searchParams.set("access_type", "offline");
authUrl.searchParams.set("prompt", "consent");
authUrl.searchParams.set("state", state);

const callbackUrl = new URL(redirectUri);
const port = Number(callbackUrl.port || 80);

const server = http.createServer(async (req, res) => {
    const requestUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

    if (requestUrl.pathname !== callbackUrl.pathname) {
        res.writeHead(404).end("Not found");
        return;
    }

    const returnedState = requestUrl.searchParams.get("state");
    const code = requestUrl.searchParams.get("code");
    const error = requestUrl.searchParams.get("error");

    if (error || !code || returnedState !== state) {
        res.writeHead(400).end("Autorització rebutjada o estat invalid");
        console.error("Autorització fallida:", error || "sense codi o estat invalid");
        server.close();
        process.exitCode = 1;
        return;
    }

    try {
        const body = new URLSearchParams({
            code: code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: redirectUri,
            grant_type: "authorization_code"
        });

        const response = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: body
        });

        const tokens = await response.json();

        if (!response.ok || !tokens.refresh_token) {
            throw new Error(tokens.error_description || tokens.error || "No s'ha obtingut refresh_token");
        }

        saveEnv(ENV_PATH, {
            ...env,
            REFRESH_TOKEN: tokens.refresh_token
        });

        res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Autorització completada. Pots tancar aquesta finestra i tornar a la terminal.");
        console.log("Refresh token desat a shared/appsscript/.env");
        server.close();
    } catch (err) {
        res.writeHead(500).end("Error en desar el token");
        console.error("Error:", err.message);
        server.close();
        process.exitCode = 1;
    }
});

server.listen(port, () => {
    console.log("Obre aquesta URL al navegador i accepta els permisos:\n");
    console.log(authUrl.toString());
    console.log(`\nEsperant el callback a ${redirectUri}...`);
});
