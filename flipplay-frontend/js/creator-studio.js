import { apiFetch, getToken, getUserRole, setFlashMessage } from './api.js';
import {
    clearBanner,
    clearFieldErrors,
    escapeHtml,
    renderNavbar,
    showBanner,
    showFieldErrors,
} from './ui.js';

let currentPage = 1;
let editingMediaId = null;
let studioItems = [];
let activePreviewObjectUrl = null;

/**
 * Route guard halaman Creator Studio:
 * hanya dapat diakses jika pengguna memiliki token dan role === 'creator'.
 */
function enforceCreatorGuard() {
    const token = getToken();
    const role = getUserRole();

    if (!token) {
        setFlashMessage(
            'warning',
            'Akses ditolak: Silakan login terlebih dahulu untuk membuka Creator Studio.',
        );
        window.location.replace('./login.html');
        return false;
    }

    if (role !== 'creator') {
        setFlashMessage(
            'error',
            'Akses ditolak (403): Halaman Creator Studio hanya dapat diakses oleh role creator.',
        );
        window.location.replace('./login.html');
        return false;
    }

    const wrapperEl = document.querySelector('#studio-wrapper');
    if (wrapperEl) {
        wrapperEl.classList.remove('hidden');
    }

    return true;
}

function revokePreviewUrl() {
    if (activePreviewObjectUrl) {
        URL.revokeObjectURL(activePreviewObjectUrl);
        activePreviewObjectUrl = null;
    }
}

function setThumbnailPreview(src) {
    const boxEl = document.querySelector('#thumbnail-preview-box');
    const imgEl = document.querySelector('#thumbnail-preview-img');

    if (!src) {
        boxEl.classList.add('hidden');
        imgEl.src = '';
        return;
    }

    imgEl.src = src;
    boxEl.classList.remove('hidden');
}

function enterEditMode(mediaId) {
    const media = studioItems.find((item) => item.id === Number(mediaId));
    if (!media) return;

    const form = document.querySelector('#media-form');
    clearFieldErrors(form);

    editingMediaId = media.id;
    form.title.value = media.title || '';
    form.type.value = media.type || '';
    form.genre.value = media.genre || '';
    form.duration.value = media.duration ?? '';
    form.release_year.value = media.release_year ?? '';
    form.description.value = media.description || '';
    form.thumbnail.value = '';

    revokePreviewUrl();
    setThumbnailPreview(media.thumbnail_url || '');

    document.querySelector('#form-heading').textContent = `Edit Konten: ${media.title}`;
    document.querySelector('#media-submit-btn').textContent = 'Simpan Perubahan';
    document.querySelector('#cancel-edit-btn').classList.remove('hidden');

    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetFormMode() {
    const form = document.querySelector('#media-form');
    form.reset();
    clearFieldErrors(form);

    editingMediaId = null;
    revokePreviewUrl();
    setThumbnailPreview('');

    document.querySelector('#form-heading').textContent = 'Tambah Konten Baru';
    document.querySelector('#media-submit-btn').textContent = 'Simpan Konten';
    document.querySelector('#cancel-edit-btn').classList.add('hidden');
}

function renderStudioList(items) {
    const listEl = document.querySelector('#studio-list');
    if (!listEl) return;

    if (!items || items.length === 0) {
        listEl.innerHTML = `
            <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-8 text-center text-sm text-slate-400">
                Belum ada konten media di Creator Studio.
            </div>
        `;
        return;
    }

    listEl.innerHTML = items
        .map((media) => {
            const thumbMarkup = media.thumbnail_url
                ? `<img src="${escapeHtml(media.thumbnail_url)}" alt="${escapeHtml(media.title)}" data-studio-thumb class="w-full h-full object-cover">`
                : `<div class="w-full h-full flex items-center justify-center text-[11px] text-slate-500">No Cover</div>`;

            const metaLine = [
                media.type,
                media.genre,
                media.release_year ? `${media.release_year}` : null,
                media.duration ? `${media.duration} mnt` : null,
            ]
                .filter(Boolean)
                .join(' • ');

            return `
                <article class="bg-slate-950/70 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row gap-4 justify-between">
                    <div class="flex gap-3.5 min-w-0">
                        <div class="w-20 h-20 rounded-lg bg-slate-900 border border-slate-800 overflow-hidden shrink-0">
                            ${thumbMarkup}
                        </div>
                        <div class="min-w-0 space-y-1">
                            <h3 class="font-semibold text-white truncate">${escapeHtml(media.title)}</h3>
                            <p class="text-xs text-slate-400">${escapeHtml(metaLine)}</p>
                            <p class="text-xs text-slate-500">
                                Creator: ${escapeHtml(media.creator?.name || '-')}
                            </p>
                            ${
                                media.thumbnail_url
                                    ? `<a href="${escapeHtml(media.thumbnail_url)}" target="_blank" rel="noopener noreferrer"
                                        class="inline-block text-xs text-violet-400 hover:underline">
                                        Buka URL Gambar API
                                    </a>`
                                    : '<span class="inline-block text-xs text-slate-600">Tanpa file gambar</span>'
                            }
                        </div>
                    </div>

                    <div class="flex sm:flex-col justify-end gap-2 shrink-0">
                        <button type="button" data-edit-id="${media.id}"
                            class="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition">
                            Edit
                        </button>
                        <button type="button" data-delete-id="${media.id}"
                            class="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 transition disabled:opacity-50">
                            Hapus
                        </button>
                    </div>
                </article>
            `;
        })
        .join('');
}

function renderStudioPagination(meta) {
    const paginationEl = document.querySelector('#studio-pagination');
    if (!paginationEl) return;
    paginationEl.innerHTML = '';

    if (!meta || meta.last_page <= 1) return;

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.textContent = 'Sebelumnya';
    prevBtn.disabled = meta.current_page <= 1;
    prevBtn.className =
        'px-3 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-40 transition';
    prevBtn.addEventListener('click', () => loadStudioMedia(meta.current_page - 1));

    const infoSpan = document.createElement('span');
    infoSpan.textContent = `Halaman ${meta.current_page} dari ${meta.last_page}`;
    infoSpan.className = 'text-xs text-slate-400';

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.textContent = 'Berikutnya';
    nextBtn.disabled = meta.current_page >= meta.last_page;
    nextBtn.className =
        'px-3 py-1.5 rounded-lg text-xs bg-slate-950 border border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-40 transition';
    nextBtn.addEventListener('click', () => loadStudioMedia(meta.current_page + 1));

    paginationEl.append(prevBtn, infoSpan, nextBtn);
}

async function loadStudioMedia(page = 1) {
    currentPage = page;

    const statusEl = document.querySelector('#studio-status');
    const alertEl = document.querySelector('#studio-alert');
    const refreshBtn = document.querySelector('#studio-refresh-btn');
    const mineCheckbox = document.querySelector('#filter-mine');
    const searchInput = document.querySelector('#studio-search-input');

    statusEl.textContent = 'Memuat daftar konten Creator Studio...';
    statusEl.className = 'text-sm text-slate-400';
    refreshBtn.disabled = true;

    try {
        const params = new URLSearchParams({ page: String(page) });
        if (mineCheckbox.checked) {
            params.set('mine', '1');
        }
        if (searchInput.value.trim()) {
            params.set('search', searchInput.value.trim());
        }

        const result = await apiFetch(`/creator-studio/media?${params.toString()}`);
        studioItems = result.data || [];

        const total = result.meta?.total ?? studioItems.length;
        statusEl.textContent = `Menampilkan ${studioItems.length} dari ${total} konten studio`;
        statusEl.className = 'text-sm text-slate-400';

        renderStudioList(studioItems);
        renderStudioPagination(result.meta);
    } catch (error) {
        statusEl.textContent = `Gagal memuat Creator Studio: ${error.message}`;
        statusEl.className = 'text-sm text-rose-400';
        if (error.status !== 401) {
            showBanner(alertEl, 'error', error.message);
        }
    } finally {
        refreshBtn.disabled = false;
    }
}

async function handleMediaSubmit(event) {
    event.preventDefault();

    const form = event.target;
    const alertEl = document.querySelector('#studio-alert');
    const submitBtn = document.querySelector('#media-submit-btn');
    const thumbnailInput = form.querySelector('#thumbnail');
    const isEditing = Boolean(editingMediaId);

    clearFieldErrors(form);
    clearBanner(alertEl);
    submitBtn.disabled = true;
    submitBtn.textContent = isEditing ? 'Memperbarui...' : 'Menyimpan...';

    try {
        const formData = new FormData(form);

        if (!thumbnailInput.files || thumbnailInput.files.length === 0) {
            formData.delete('thumbnail');
        }

        if (isEditing) {
            // Method spoofing agar PHP dapat mem-parsing multipart/form-data untuk PATCH
            formData.append('_method', 'PATCH');
            await apiFetch(`/creator-studio/media/${editingMediaId}`, {
                method: 'POST',
                body: formData,
            });
            showBanner(alertEl, 'success', 'Konten media berhasil diperbarui.');
        } else {
            await apiFetch('/creator-studio/media', {
                method: 'POST',
                body: formData,
            });
            showBanner(alertEl, 'success', 'Konten media baru berhasil ditambahkan.');
        }

        const nextPage = isEditing ? currentPage : 1;
        resetFormMode();
        await loadStudioMedia(nextPage);
    } catch (error) {
        if (error.status === 422 && error.body?.errors) {
            showFieldErrors(form, error.body.errors);
            showBanner(alertEl, 'error', 'Validasi gagal. Periksa field yang ditandai merah.');
        } else if (error.status === 403) {
            showBanner(
                alertEl,
                'error',
                error.message || 'Kamu tidak memiliki hak akses creator (403).',
            );
        } else if (error.status !== 401) {
            showBanner(alertEl, 'error', error.message || 'Gagal menyimpan konten.');
        }
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = editingMediaId ? 'Simpan Perubahan' : 'Simpan Konten';
    }
}

async function handleDeleteMedia(mediaId, buttonEl) {
    const media = studioItems.find((item) => item.id === Number(mediaId));
    const titleLabel = media ? `"${media.title}"` : `#${mediaId}`;
    const confirmed = confirm(
        `Yakin ingin menghapus konten ${titleLabel}? Tindakan ini tidak dapat dibatalkan.`,
    );
    if (!confirmed) return;

    const alertEl = document.querySelector('#studio-alert');
    clearBanner(alertEl);
    buttonEl.disabled = true;
    const originalText = buttonEl.textContent;
    buttonEl.textContent = 'Menghapus...';

    try {
        const res = await apiFetch(`/creator-studio/media/${mediaId}`, {
            method: 'DELETE',
        });

        if (Number(editingMediaId) === Number(mediaId)) {
            resetFormMode();
        }

        showBanner(alertEl, 'success', res?.message || 'Konten berhasil dihapus.');
        await loadStudioMedia(currentPage);
    } catch (error) {
        if (error.status !== 401) {
            showBanner(alertEl, 'error', error.message || 'Gagal menghapus konten.');
        }
    } finally {
        buttonEl.disabled = false;
        buttonEl.textContent = originalText;
    }
}

// Jalankan route guard segera sebelum konten studio ditampilkan
const guardPassed = enforceCreatorGuard();

window.addEventListener('pageshow', () => {
    enforceCreatorGuard();
});

if (guardPassed) {
    document.addEventListener('DOMContentLoaded', () => {
        if (!enforceCreatorGuard()) return;

        renderNavbar('studio');

        document.querySelector('#media-form').addEventListener('submit', handleMediaSubmit);
        document.querySelector('#cancel-edit-btn').addEventListener('click', resetFormMode);

        document.querySelector('#thumbnail').addEventListener('change', (event) => {
            const file = event.target.files?.[0];
            revokePreviewUrl();
            if (file) {
                activePreviewObjectUrl = URL.createObjectURL(file);
                setThumbnailPreview(activePreviewObjectUrl);
            } else {
                setThumbnailPreview('');
            }
        });

        document.querySelector('#studio-refresh-btn').addEventListener('click', () => {
            loadStudioMedia(currentPage);
        });

        document.querySelector('#filter-mine').addEventListener('change', () => {
            document.querySelector('#studio-list').addEventListener(
            'error',
            (event) => {
                if (event.target.matches('img[data-studio-thumb]')) {
                    event.target.parentElement.innerHTML =
                        '<div class="w-full h-full flex items-center justify-center text-[10px] text-slate-500 text-center px-1">Gagal muat</div>';
                }
            },
            true,
        );

        loadStudioMedia(1);
        });

        document.querySelector('#studio-search-form').addEventListener('submit', (event) => {
            event.preventDefault();
            document.querySelector('#studio-list').addEventListener(
            'error',
            (event) => {
                if (event.target.matches('img[data-studio-thumb]')) {
                    event.target.parentElement.innerHTML =
                        '<div class="w-full h-full flex items-center justify-center text-[10px] text-slate-500 text-center px-1">Gagal muat</div>';
                }
            },
            true,
        );

        loadStudioMedia(1);
        });

        document.querySelector('#studio-list').addEventListener('click', (event) => {
            const editBtn = event.target.closest('[data-edit-id]');
            if (editBtn) {
                enterEditMode(editBtn.dataset.editId);
                return;
            }

            const deleteBtn = event.target.closest('[data-delete-id]');
            if (deleteBtn) {
                handleDeleteMedia(deleteBtn.dataset.deleteId, deleteBtn);
            }
        });

        document.querySelector('#studio-list').addEventListener(
            'error',
            (event) => {
                if (event.target.matches('img[data-studio-thumb]')) {
                    event.target.parentElement.innerHTML =
                        '<div class="w-full h-full flex items-center justify-center text-[10px] text-slate-500 text-center px-1">Gagal muat</div>';
                }
            },
            true,
        );

        loadStudioMedia(1);
    });
}
