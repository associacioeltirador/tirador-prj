// Càrrega de les dades del soci des de la sessió

function loadMemberInfo() {
    const session = getSession();
    if (!session || !session.soci) {
        window.location.href = "../../index.html";
        return;
    }

    document.getElementById('subtitle').textContent = "Dades del Soci";
    document.getElementById('valNom').textContent = session.soci.nom || '';
    document.getElementById('valEmail').textContent = session.soci.email || '';
    document.getElementById('valTelefon').textContent = session.soci.telefon || '';
    document.getElementById('valEstat').textContent = session.soci.estat || '';
}
