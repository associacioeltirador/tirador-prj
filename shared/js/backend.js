// URL i petició al backend de Google Apps Script

const BACKEND_URL = "https://script.google.com/macros/s/AKfycbzwQKkdc9IxveNSbDg1HEe4D2no-t78kJFQwf-VX_OvMhgpKaYzQL2A4yj2tjENgHJ6VA/exec";

async function requestLogin(user, password) {
    const payload = JSON.stringify({action: "login", usuari: user, password: password});

    const response = await fetch(BACKEND_URL, {
        method: "POST",
        mode: "cors",
        redirect: "follow",
        headers: {
            "Content-Type": "text/plain;charset=utf-8"
        },
        body: payload
    });

    if (!response.ok) {
        throw new Error("HTTP error! Status: " + response.status);
    }

    return await response.json();
}
