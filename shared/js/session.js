// Estat de sessió compartit entre pantalles

const SESSION_KEYS = {
    token: 'tirador_session_token',
    email: 'tirador_user_email',
    soci: 'tirador_soci'
};

function saveSession(data) {
    // No desar mai una sessió incompleta: un token buit o sense soci no és una sessió vàlida
    if (!data || typeof data.token !== 'string' || data.token === '' || !data.soci) {
        throw new Error("Resposta del servidor incompleta");
    }

    sessionStorage.setItem(SESSION_KEYS.token, data.token);
    sessionStorage.setItem(SESSION_KEYS.email, data.soci.email || '');
    sessionStorage.setItem(SESSION_KEYS.soci, JSON.stringify(data.soci));
}

function getSession() {
    const token = sessionStorage.getItem(SESSION_KEYS.token);
    if (!token) {
        return null;
    }

    // Un JSON corrupte no ha de trencar la pàgina: es descarta la sessió i es torna al login
    let soci = null;

    try {
        soci = JSON.parse(sessionStorage.getItem(SESSION_KEYS.soci) || 'null');
    } catch (error) {
        clearSession();
        return null;
    }

    if (!soci || typeof soci !== 'object') {
        clearSession();
        return null;
    }

    return {
        token: token,
        email: sessionStorage.getItem(SESSION_KEYS.email),
        soci: soci
    };
}

function updateSessionSoci(soci) {
    sessionStorage.setItem(SESSION_KEYS.soci, JSON.stringify(soci));
}

function clearSession() {
    Object.values(SESSION_KEYS).forEach(function (key) {
        sessionStorage.removeItem(key);
    });
}

function isSafeRedirect(url) {
    if (typeof url !== 'string') {
        return false;
    }

    // Treure espais i caràcters de control perquè "java\tscript:" no colis
    const normalized = url.replace(/[\u0000-\u0020]/g, '');
    if (normalized === '') {
        return false;
    }
    if (normalized.startsWith('//')) {
        return false;
    }

    return !/^(?:javascript|data|vbscript):/i.test(normalized);
}

async function logout(redirectTo) {
    const session = getSession();

    if (session && session.token) {
        try {
            await requestLogout(session.token);
        } catch (error) {
            console.error("No s'ha pogut revocar la sessió al servidor:", error);
        }
    }

    clearSession();

    if (isSafeRedirect(redirectTo)) {
        window.location.href = redirectTo;
        return;
    }

    // Destí no fiable: recarregar fa que les pantalles protegides tornin al login
    window.location.reload();
}
