import {
    apiFetch,
    clearSession,
    getStoredUser,
    getToken,
    getUserRole,
    setFlashMessage,
} from './api.js';

export function escapeHtml(value) {
    const div = document.createElement('div');
    div.textContent = value ?? '';
    return div.innerHTML;
}

/**
 * Menampilkan alert/banner yang jelas tanpa membuat halaman crash.
 */
export function showBanner(containerEl, type, message) {
    if (!containerEl) return;

    const styles = {
        success: 'bg-emerald-950/80 border-emerald-500/40 text-emerald-200',
        error: 'bg-rose-950/80 border-rose-500/40 text-rose-200',
        warning: 'bg-amber-950/80 border-amber-500/40 text-amber-200',
        info: 'bg-sky-950/80 border-sky-500/40 text-sky-200',
    };

    const labels = {
        success: 'Berhasil',
        error: 'Error',
        warning: 'Perhatian',
        info: 'Info',
    };

    const styleClass = styles[type] || styles.info;
    const label = labels[type] || 'Info';

    containerEl.className = `rounded-xl border px-4 py-3 text-sm flex items-start justify-between gap-3 ${styleClass}`;
    containerEl.innerHTML = `
        <div>
            <span class="font-semibold mr-1.5">[${escapeHtml(label)}]</span>
            <span>${escapeHtml(message)}</span>
        </div>
        <button type="button" data-close-banner class="text-xs opacity-75 hover:opacity-100 shrink-0">Tutup</button>
    `;
    containerEl.classList.remove('hidden');

    const closeBtn = containerEl.querySelector('[data-close-banner]');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => clearBanner(containerEl));
    }
}

export function clearBanner(containerEl) {
    if (!containerEl) return;
    containerEl.classList.add('hidden');
    containerEl.innerHTML = '';
}

export function showFieldErrors(form, errors) {
    if (!form || !errors) return;

    Object.entries(errors).forEach(([field, messages]) => {
        const errorEl = form.querySelector(`#error-${field}`);
        if (errorEl) {
            errorEl.textContent = Array.isArray(messages) ? messages[0] : String(messages);
        }

        const inputEl = form.querySelector(`[name="${field}"]`);
        if (inputEl) {
            inputEl.classList.add('border-rose-500');
        }
    });
}

export function clearFieldErrors(form) {
    if (!form) return;

    form.querySelectorAll('[id^="error-"]').forEach((el) => {
        el.textContent = '';
    });

    form.querySelectorAll('input, select, textarea').forEach((el) => {
        el.classList.remove('border-rose-500');
    });
}

/**
 * Logout pengguna dengan memanggil endpoint /auth/logout untuk blacklist token JWT,
 * lalu membersihkan localStorage di blok finally agar sisi client selalu bersih.
 */
export async function logout(buttonEl = null) {
    if (buttonEl) {
        buttonEl.disabled = true;
        buttonEl.textContent = 'Keluar...';
    }

    try {
        await apiFetch('/auth/logout', {
            method: 'POST',
            skipAuthRedirect: true,
        });
    } catch {
        // Tetap hapus token lokal meskipun token sudah kedaluwarsa di server
    } finally {
        clearSession();
        setFlashMessage('info', 'Kamu telah logout. Token JWT telah dihapus dan dinonaktifkan.');
        window.location.href = './login.html';
    }
}

/**
 * Merender navbar dan menyesuaikan tampilan menu Creator Studio berdasarkan role.
 */
export function renderNavbar(activePage = 'home') {
    const headerEl = document.querySelector('#app-navbar');
    if (!headerEl) return;

    const token = getToken();
    const role = getUserRole();
    const user = getStoredUser();
    const isCreator = Boolean(token && role === 'creator');

    const linkClass = (page) =>
        page === activePage
            ? 'text-white bg-white/10 px-3 py-1.5 rounded-lg text-sm font-medium'
            : 'text-slate-300 hover:text-white hover:bg-white/5 px-3 py-1.5 rounded-lg text-sm font-medium transition';

    headerEl.innerHTML = `
        <div class="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div class="flex items-center gap-6">
                <a href="./index.html" class="flex items-center gap-2.5 font-bold text-lg tracking-tight text-white">
                    <span class="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center text-sm font-black shadow-lg shadow-violet-500/30">FP</span>
                    <span>FlipPlay</span>
                </a>
                <nav class="flex items-center gap-1.5">
                    <a href="./index.html" class="${linkClass('home')}">Katalog</a>
                    <a id="creator-studio-menu" href="./creator-studio.html" class="${isCreator ? '' : 'hidden'} ${linkClass('studio')}">
                        Creator Studio
                    </a>
                </nav>
            </div>

            <div id="nav-auth-area" class="flex items-center gap-2.5">
                ${
                    token
                        ? `
                    <div class="hidden sm:flex items-center gap-2 bg-slate-800/90 border border-slate-700 px-3 py-1.5 rounded-lg text-xs">
                        <span class="text-slate-200 font-medium">${escapeHtml(user?.name || 'Pengguna')}</span>
                        <span class="px-2 py-0.5 rounded-full font-semibold uppercase tracking-wide ${
                            isCreator
                                ? 'bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30'
                                : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                        }">${escapeHtml(role || 'user')}</span>
                    </div>
                    <button id="logout-btn" type="button"
                        class="bg-rose-600/90 hover:bg-rose-600 text-white text-sm font-medium px-3.5 py-1.5 rounded-lg transition disabled:opacity-50">
                        Logout
                    </button>
                `
                        : `
                    <a href="./login.html" class="${linkClass('login')}">Login</a>
                    <a href="./register.html" class="bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium px-3.5 py-1.5 rounded-lg transition">
                        Register
                    </a>
                `
                }
            </div>
        </div>
    `;

    const logoutBtn = headerEl.querySelector('#logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => logout(logoutBtn));
    }
}
