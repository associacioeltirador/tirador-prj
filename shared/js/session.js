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

    return {
        token: token,
        email: sessionStorage.getItem(SESSION_KEYS.email),
        soci: JSON.parse(sessionStorage.getItem(SESSION_KEYS.soci) || 'null')
    };
}

function clearSession() {
    Object.values(SESSION_KEYS).forEach(function (key) {
        sessionStorage.removeItem(key);
    });
}

function logout(redirectTo) {
    clearSession();
    window.location.href = redirectTo;
}
