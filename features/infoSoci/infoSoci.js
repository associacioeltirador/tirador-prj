// Càrrega de les dades del soci des del servidor

async function loadMemberInfo() {
    const session = getSession();

    if (!session || !session.token) {
        window.location.href = "../../index.html";
        return;
    }

    try {
        const data = await requestSession(session.token);

        if (!data.success || !data.soci) {
            clearSession();
            window.location.href = "../../index.html";
            return;
        }

        updateSessionSoci(data.soci);
        document.getElementById('subtitle').textContent = "Dades del Soci";
        document.getElementById('valNom').textContent = data.soci.nom;
        document.getElementById('valEmail').textContent = data.soci.email;
        document.getElementById('valTelefon').textContent = data.soci.telefon;
        document.getElementById('valEstat').textContent = data.soci.estat;
    } catch (error) {
        console.error("Error validant la sessió:", error);
        clearSession();
        window.location.href = "../../index.html";
    }
}

function initMemberInfo() {
    const logoutBtn = document.getElementById('logoutBtn');

    if (logoutBtn) {
        logoutBtn.addEventListener('click', function () {
            logout("../../index.html");
        });
    }

    loadMemberInfo();
}

document.addEventListener('DOMContentLoaded', initMemberInfo);
