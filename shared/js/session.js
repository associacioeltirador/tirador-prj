// Estat de sessió compartit entre pantalles

const SESSION_KEYS = {
    token: 'tirador_session_token',
    email: 'tirador_user_email',
    soci: 'tirador_soci'
};

function saveSession(data) {
    sessionStorage.setItem(SESSION_KEYS.token, data.token);
    sessionStorage.setItem(SESSION_KEYS.email, data.soci.email);
    sessionStorage.setItem(SESSION_KEYS.soci, JSON.stringify(data.soci));
}

function getSession() {
    const token = sessionStorage.getItem(SESSION_KEYS.token);
    if (!token) {
        return null;
    }

    let soci = null;

    try {
        soci = JSON.parse(sessionStorage.getItem(SESSION_KEYS.soci) || 'null');
    } catch (error) {
        console.error("Sessió local corrupta:", error);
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
    window.location.href = redirectTo;
}
