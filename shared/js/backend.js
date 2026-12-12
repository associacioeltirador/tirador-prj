// URL i petició al backend de Google Apps Script

const BACKEND_URL = "https://script.google.com/macros/s/AKfycbzwQKkdc9IxveNSbDg1HEe4D2no-t78kJFQwf-VX_OvMhgpKaYzQL2A4yj2tjENgHJ6VA/exec";

async function requestBackend(payload) {
    const response = await fetch(BACKEND_URL, {
        method: "POST",
        mode: "cors",
        redirect: "follow",
        headers: {
            "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        throw new Error("HTTP error! Status: " + response.status);
    }

    return await response.json();
}

function requestLogin(user, password) {
    return requestBackend({action: "login", usuari: user, password: password});
}

function requestSession(token) {
    return requestBackend({action: "session", token: token});
}

function requestLogout(token) {
    return requestBackend({action: "logout", token: token});
}
