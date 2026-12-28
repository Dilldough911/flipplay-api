import {
    apiFetch,
    consumeFlashMessage,
    getStoredUser,
    getToken,
    getUserRole,
    saveSession,
} from './api.js';
import {
    clearBanner,
    clearFieldErrors,
    renderNavbar,
    showBanner,
    showFieldErrors,
} from './ui.js';

async function handleLoginSubmit(event) {
    event.preventDefault();

    const form = event.target;
    const alertEl = document.querySelector('#login-alert');
    const submitBtn = document.querySelector('#login-submit-btn');

    const email = form.email.value.trim();
    const password = form.password.value;

    clearFieldErrors(form);
    clearBanner(alertEl);
    submitBtn.disabled = true;
    submitBtn.textContent = 'Memproses...';

    try {
        const result = await apiFetch('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
            skipAuthRedirect: true,
        });

        saveSession(result.token, result.user);
        window.location.href = './index.html';
    } catch (error) {
        if (error.status === 422 && error.body?.errors) {
            showFieldErrors(form, error.body.errors);
            showBanner(alertEl, 'error', 'Validasi gagal. Periksa email dan password kamu.');
        } else {
            showBanner(alertEl, 'error', error.message || 'Login gagal.');
        }
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Login';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    renderNavbar('login');

    const alertEl = document.querySelector('#login-alert');
    const flash = consumeFlashMessage();
    if (flash?.message) {
        showBanner(alertEl, flash.type || 'info', flash.message);
    } else if (getToken()) {
        const user = getStoredUser();
        const role = getUserRole() || 'user';
        showBanner(
            alertEl,
            'info',
            `Kamu saat ini login sebagai ${user?.name || 'pengguna'} (${role}). Login lewat form di bawah untuk mengganti akun.`,
        );
    }

    document.querySelector('#login-form').addEventListener('submit', handleLoginSubmit);

    document.querySelectorAll('[data-fill-email]').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.querySelector('#email').value = btn.dataset.fillEmail;
            document.querySelector('#password').value = btn.dataset.fillPassword;
        });
    });
});
