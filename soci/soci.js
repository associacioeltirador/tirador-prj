// Càrrega de les dades del soci des del servidor

function renderMemberInfo(soci) {
    document.getElementById('subtitle').textContent = "Dades del Soci";
    document.getElementById('valNom').textContent = soci.nom || '';
    document.getElementById('valEmail').textContent = soci.email || '';
    document.getElementById('valTelefon').textContent = soci.telefon || '';
    document.getElementById('valEstat').textContent = soci.estat || '';
}

async function loadMemberInfo() {
    const session = getSession();

    if (!session || !session.token) {
        window.location.href = "../";
        return;
    }

    // Les dades ja venen del login: es pinten de seguida i la validació va en segon pla
    if (session.soci) {
        renderMemberInfo(session.soci);
    }

    try {
        const data = await requestSession(session.token);

        if (!data.success || !data.soci) {
            clearSession();
            window.location.href = "../";
            return;
        }

        updateSessionSoci(data.soci);
        renderMemberInfo(data.soci);
    } catch (error) {
        console.error("Error validant la sessió:", error);
        clearSession();
        window.location.href = "../";
    }
}

function initMemberInfo() {
    const logoutBtn = document.getElementById('logoutBtn');

    if (logoutBtn) {
        logoutBtn.addEventListener('click', function () {
            logout("../");
        });
    }

    loadMemberInfo();
}

document.addEventListener('DOMContentLoaded', initMemberInfo);
