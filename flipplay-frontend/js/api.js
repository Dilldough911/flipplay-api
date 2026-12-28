import { API_BASE_URL } from './config.js';

const TOKEN_KEY = 'token';
const ROLE_KEY = 'userRole';
const USER_KEY = 'userData';
const FLASH_KEY = 'flipplay_flash';

export function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

export function getUserRole() {
    return localStorage.getItem(ROLE_KEY);
}

export function getStoredUser() {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;

    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

export function saveSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(ROLE_KEY, user?.role || 'user');
    localStorage.setItem(USER_KEY, JSON.stringify(user || null));
}

export function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(USER_KEY);
}

export function setFlashMessage(type, message) {
    sessionStorage.setItem(FLASH_KEY, JSON.stringify({ type, message }));
}

export function consumeFlashMessage() {
    const raw = sessionStorage.getItem(FLASH_KEY);
    if (!raw) return null;

    sessionStorage.removeItem(FLASH_KEY);
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

/**
 * Penanganan global ketika token kedaluwarsa, dihapus, atau tidak valid (401).
 */
export function handleExpiredSession(
    message = 'Sesi kamu telah berakhir atau tidak valid. Silakan login kembali.',
) {
    clearSession();
    setFlashMessage('warning', message);
    window.location.href = './login.html';
}

/**
 * Fungsi fetch terpusat untuk seluruh request ke backend FlipPlay.
 * Otomatis melampirkan base URL, header Accept/Content-Type, token Bearer JWT,
 * menangani sesi 401 kedaluwarsa, dan menstandarkan error response.
 *
 * @param {string} endpoint - Path endpoint relatif terhadap API_BASE_URL (contoh: '/media')
 * @param {RequestInit & { skipAuthRedirect?: boolean }} [options]
 */
export async function apiFetch(endpoint, options = {}) {
    const { skipAuthRedirect = false, headers: customHeaders = {}, ...fetchOptions } = options;
    const token = getToken();

    const headers = {
        Accept: 'application/json',
        ...customHeaders,
    };

    if (!(fetchOptions.body instanceof FormData) && fetchOptions.body && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
    }

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...fetchOptions,
            headers,
        });
    } catch {
        throw new Error(
            'Tidak dapat terhubung ke server API. Pastikan backend Laravel berjalan dan CORS sudah dikonfigurasi.',
        );
    }

    if (response.status === 401 && !skipAuthRedirect) {
        handleExpiredSession('Sesi kamu telah berakhir atau akses tidak valid (401). Silakan login kembali.');
        const authError = new Error('Sesi berakhir, silakan login ulang.');
        authError.status = 401;
        throw authError;
    }

    if (!response.ok) {
        const errorBody = await response.json().catch(() => null);
        const error = new Error(
            errorBody?.message || `Terjadi kesalahan pada server (HTTP ${response.status})`,
        );
        error.status = response.status;
        error.body = errorBody;
        throw error;
    }

    if (response.status === 204) {
        return null;
    }

    return response.json();
}
