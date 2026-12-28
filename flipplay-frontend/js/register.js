import { apiFetch, setFlashMessage } from './api.js';
import {
    clearBanner,
    clearFieldErrors,
    renderNavbar,
    showBanner,
    showFieldErrors,
} from './ui.js';

async function handleRegisterSubmit(event) {
    event.preventDefault();

    const form = event.target;
    const alertEl = document.querySelector('#register-alert');
    const submitBtn = document.querySelector('#register-submit-btn');

    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const password = form.password.value;

    clearFieldErrors(form);
    clearBanner(alertEl);
    submitBtn.disabled = true;
    submitBtn.textContent = 'Mendaftar...';

    try {
        await apiFetch('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ name, email, password }),
            skipAuthRedirect: true,
        });

        setFlashMessage(
            'success',
            'Registrasi berhasil! Akun kamu terdaftar sebagai role user. Silakan login.',
        );
        window.location.href = './login.html';
    } catch (error) {
        if (error.status === 422 && error.body?.errors) {
            showFieldErrors(form, error.body.errors);
            showBanner(alertEl, 'error', 'Validasi gagal. Periksa kembali form registrasi.');
        } else {
            showBanner(alertEl, 'error', error.message || 'Registrasi gagal.');
        }
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Daftar';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    renderNavbar('register');
    document.querySelector('#register-form').addEventListener('submit', handleRegisterSubmit);
});
