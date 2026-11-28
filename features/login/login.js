// Validació i enviament del formulari d'accés

function validarEmailInput() {
    const userInput = document.getElementById('username');
    const emailError = document.getElementById('emailError');
    const emailValue = userInput.value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (emailValue === "") {
        emailError.classList.add('hidden');
        userInput.classList.remove('border-rose-500', 'focus:ring-rose-500', 'focus:border-rose-500');
        userInput.classList.add('border-slate-300', 'focus:ring-emerald-600', 'focus:border-emerald-600');
        return false;
    }

    if (!emailRegex.test(emailValue)) {
        emailError.classList.remove('hidden');
        userInput.classList.remove('border-slate-300', 'focus:ring-emerald-600', 'focus:border-emerald-600');
        userInput.classList.add('border-rose-500', 'focus:ring-rose-500', 'focus:border-rose-500');
        return false;
    } else {
        emailError.classList.add('hidden');
        userInput.classList.remove('border-rose-500', 'focus:ring-rose-500', 'focus:border-rose-500');
        userInput.classList.add('border-slate-300', 'focus:ring-emerald-600', 'focus:border-emerald-600');
        return true;
    }
}

async function handleLogin(event) {
    event.preventDefault();

    if (!validarEmailInput()) {
        document.getElementById('username').focus();
        return;
    }

    const user = document.getElementById('username').value;
    const pass = document.getElementById('password').value;
    const errorDiv = document.getElementById('errorMsg');
    const btn = document.getElementById('submitBtn');

    errorDiv.classList.add('hidden');
    btn.disabled = true;
    btn.textContent = "Verificant...";

    try {
        const data = await requestLogin(user, pass);

        btn.disabled = false;
        btn.textContent = "Iniciar Sessió";

        if (data.success) {
            saveSession(data);
            window.location.href = "features/infoSoci/infoSoci.html";
        } else {
            errorDiv.textContent = data.message;
            errorDiv.classList.remove('hidden');
        }

    } catch (error) {
        console.error("Error detallat de connexió:", error);
        btn.disabled = false;
        btn.textContent = "Iniciar Sessió";
        errorDiv.textContent = "Error de connexió amb el servidor.";
        errorDiv.classList.remove('hidden');
    }
}
