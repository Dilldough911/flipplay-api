import { apiFetch, getStoredUser, getToken } from './api.js';
import {
    clearBanner,
    escapeHtml,
    renderNavbar,
    showBanner,
} from './ui.js';

let currentMode = 'catalog'; // 'catalog' | 'collection'
let currentPage = 1;
let lastLoadedItems = [];
let collectionIds = new Set();

function renderMediaPlaceholder(title) {
    const initials = escapeHtml((title || 'FP').slice(0, 2).toUpperCase());
    return `
        <div class="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 text-slate-500">
            <span class="text-2xl font-bold tracking-widest text-slate-400">${initials}</span>
            <span class="text-[11px] mt-1">Tanpa Cover</span>
        </div>
    `;
}

function buildThumbnailBlock(media) {
    if (!media.thumbnail_url) {
        return renderMediaPlaceholder(media.title);
    }

    return `
        <img src="${escapeHtml(media.thumbnail_url)}"
            alt="Cover ${escapeHtml(media.title)}"
            data-media-thumb
            class="w-full h-full object-cover group-hover:scale-105 transition duration-300">
    `;
}

function renderMediaCards(items) {
    const gridEl = document.querySelector('#media-grid');
    if (!gridEl) return;

    if (!items || items.length === 0) {
        gridEl.innerHTML = `
            <div class="col-span-full bg-slate-900/60 border border-slate-800 rounded-2xl p-10 text-center text-slate-400 text-sm">
                ${
                    currentMode === 'collection'
                        ? 'Koleksi kamu masih kosong. Tambahkan anime, drama, manga, atau light novel dari katalog!'
                        : 'Tidak ada konten media yang sesuai dengan pencarian.'
                }
            </div>
        `;
        return;
    }

    gridEl.innerHTML = items
        .map((media) => {
            const isSaved = currentMode === 'collection' || collectionIds.has(media.id);
            const metaParts = [
                media.release_year ? `${media.release_year}` : null,
                media.duration ? `${media.duration} mnt` : null,
                media.creator?.name ? `oleh ${media.creator.name}` : null,
            ]
                .filter(Boolean)
                .join(' • ');

            return `
                <article class="group bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between hover:border-slate-700 transition">
                    <div>
                        <div class="relative h-48 bg-slate-950 overflow-hidden">
                            ${buildThumbnailBlock(media)}
                            <div class="absolute top-3 left-3 flex flex-wrap gap-1.5">
                                <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur text-violet-300 border border-violet-500/30">
                                    ${escapeHtml(media.type)}
                                </span>
                                <span class="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-black/70 backdrop-blur text-slate-200 border border-slate-700">
                                    ${escapeHtml(media.genre)}
                                </span>
                            </div>
                        </div>

                        <div class="p-5 space-y-2.5">
                            <h2 class="text-lg font-bold text-white line-clamp-1">${escapeHtml(media.title)}</h2>
                            ${
                                metaParts
                                    ? `<p class="text-xs text-slate-400">${escapeHtml(metaParts)}</p>`
                                    : ''
                            }
                            <p class="text-sm text-slate-300 line-clamp-2 min-h-[2.5rem]">
                                ${escapeHtml(media.description || 'Belum ada deskripsi untuk konten ini.')}
                            </p>
                        </div>
                    </div>

                    <div class="px-5 pb-5 pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80">
                        <div class="flex items-center gap-2">
                            <button type="button" data-detail-id="${media.id}"
                                class="text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg transition">
                                Detail
                            </button>
                            ${
                                media.thumbnail_url
                                    ? `<a href="${escapeHtml(media.thumbnail_url)}" target="_blank" rel="noopener noreferrer"
                                        class="text-xs font-medium text-violet-400 hover:text-violet-300 px-2 py-1.5">
                                        URL File
                                    </a>`
                                    : ''
                            }
                        </div>

                        <button type="button" data-collection-action="${isSaved ? 'remove' : 'add'}" data-media-id="${media.id}"
                            class="text-xs font-semibold px-3 py-1.5 rounded-lg transition disabled:opacity-50 ${
                                isSaved
                                    ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25'
                                    : 'bg-violet-600/90 hover:bg-violet-500 text-white'
                            }">
                            ${isSaved ? 'Hapus Koleksi' : '+ Koleksi'}
                        </button>
                    </div>
                </article>
            `;
        })
        .join('');
}

function renderPagination(meta) {
    const paginationEl = document.querySelector('#pagination');
    if (!paginationEl) return;
    paginationEl.innerHTML = '';

    if (!meta || meta.last_page <= 1) return;

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.textContent = 'Sebelumnya';
    prevBtn.disabled = meta.current_page <= 1;
    prevBtn.className =
        'px-3.5 py-1.5 rounded-lg text-sm bg-slate-900 border border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-40 transition';
    prevBtn.addEventListener('click', () => loadMedia(meta.current_page - 1));

    const infoSpan = document.createElement('span');
    infoSpan.textContent = `Halaman ${meta.current_page} dari ${meta.last_page}`;
    infoSpan.className = 'text-xs text-slate-400';

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.textContent = 'Berikutnya';
    nextBtn.disabled = meta.current_page >= meta.last_page;
    nextBtn.className =
        'px-3.5 py-1.5 rounded-lg text-sm bg-slate-900 border border-slate-700 text-slate-200 hover:bg-slate-800 disabled:opacity-40 transition';
    nextBtn.addEventListener('click', () => loadMedia(meta.current_page + 1));

    paginationEl.append(prevBtn, infoSpan, nextBtn);
}

async function syncCollectionIds() {
    const token = getToken();
    const user = getStoredUser();

    if (!token || !user?.id) {
        collectionIds = new Set();
        return;
    }

    try {
        const result = await apiFetch(`/users/${user.id}/collection`);
        collectionIds = new Set((result.data || []).map((item) => item.id));
    } catch {
        collectionIds = new Set();
    }
}

async function loadMedia(page = 1) {
    currentPage = page;

    const statusEl = document.querySelector('#status-message');
    const gridEl = document.querySelector('#media-grid');
    const alertEl = document.querySelector('#home-alert');
    const refreshBtn = document.querySelector('#refresh-btn');
    const filterBtn = document.querySelector('#filter-submit-btn');

    statusEl.textContent =
        currentMode === 'collection' ? 'Memuat koleksi saya...' : 'Memuat katalog FlipPlay...';
    statusEl.className = 'text-sm text-slate-400';
    refreshBtn.disabled = true;
    filterBtn.disabled = true;

    try {
        let result;

        if (currentMode === 'collection') {
            const token = getToken();
            const user = getStoredUser();

            if (!token || !user?.id) {
                // Memanggil endpoint protected agar penolakan 401 ditangani terpusat
                await apiFetch('/auth/me');
                return;
            }

            result = await apiFetch(`/users/${user.id}/collection?page=${page}`);
            collectionIds = new Set((result.data || []).map((item) => item.id));
        } else {
            await syncCollectionIds();

            const params = new URLSearchParams({ page: String(page) });
            const search = document.querySelector('#filter-search').value.trim();
            const type = document.querySelector('#filter-type').value;
            const genre = document.querySelector('#filter-genre').value.trim();

            if (search) params.set('search', search);
            if (type) params.set('type', type);
            if (genre) params.set('genre', genre);

            result = await apiFetch(`/media?${params.toString()}`);
        }

        lastLoadedItems = result.data || [];
        const total = result.meta?.total ?? lastLoadedItems.length;
        statusEl.textContent =
            currentMode === 'collection'
                ? `Menampilkan ${lastLoadedItems.length} dari ${total} item di koleksi`
                : `Menampilkan ${lastLoadedItems.length} dari ${total} konten`;
        statusEl.className = 'text-sm text-slate-400';

        renderMediaCards(lastLoadedItems);
        renderPagination(result.meta);
    } catch (error) {
        statusEl.textContent = `Gagal memuat data: ${error.message}`;
        statusEl.className = 'text-sm text-rose-400';
        gridEl.innerHTML = '';
        showBanner(alertEl, 'error', error.message);
    } finally {
        refreshBtn.disabled = false;
        filterBtn.disabled = false;
    }
}

async function handleCollectionAction(buttonEl) {
    const alertEl = document.querySelector('#home-alert');
    const mediaId = Number(buttonEl.dataset.mediaId);
    const action = buttonEl.dataset.collectionAction;
    const token = getToken();
    const user = getStoredUser();

    buttonEl.disabled = true;
    const originalText = buttonEl.textContent;
    buttonEl.textContent = 'Memproses...';
    clearBanner(alertEl);

    try {
        if (!token || !user?.id) {
            // Mengirim request ke protected endpoint saat belum login agar ditolak 401
            await apiFetch('/auth/me');
            return;
        }

        if (action === 'add') {
            const res = await apiFetch(`/users/${user.id}/collection`, {
                method: 'POST',
                body: JSON.stringify({ media_id: mediaId }),
            });
            collectionIds.add(mediaId);
            showBanner(alertEl, 'success', res?.message || 'Berhasil ditambahkan ke koleksi.');
        } else {
            const res = await apiFetch(`/users/${user.id}/collection/${mediaId}`, {
                method: 'DELETE',
            });
            collectionIds.delete(mediaId);
            showBanner(alertEl, 'info', res?.message || 'Dihapus dari koleksi.');
        }

        if (currentMode === 'collection') {
            await loadMedia(currentPage);
        } else {
            renderMediaCards(lastLoadedItems);
        }
    } catch (error) {
        if (error.status !== 401) {
            showBanner(alertEl, 'error', error.message);
        }
    } finally {
        buttonEl.disabled = false;
        buttonEl.textContent = originalText;
    }
}

function openDetailModal(mediaId) {
    const media = lastLoadedItems.find((item) => item.id === Number(mediaId));
    if (!media) return;

    document.querySelector('#media-grid').addEventListener(
        'error',
        (event) => {
            if (event.target.matches('img[data-media-thumb]')) {
                event.target.parentElement.innerHTML =
                    '<div class="w-full h-full flex items-center justify-center bg-slate-900 text-xs text-slate-500">Gagal memuat gambar</div>';
            }
        },
        true,
    );

    const modalEl = document.querySelector('#detail-modal');
    const coverWrapper = document.querySelector('#modal-cover-wrapper');
    const titleEl = document.querySelector('#modal-title');
    const metaEl = document.querySelector('#modal-meta');
    const descEl = document.querySelector('#modal-description');
    const urlBoxEl = document.querySelector('#modal-file-url-box');
    const urlLinkEl = document.querySelector('#modal-file-url');

    coverWrapper.innerHTML = media.thumbnail_url
        ? `<img src="${escapeHtml(media.thumbnail_url)}" alt="${escapeHtml(media.title)}" class="w-full h-full object-cover">`
        : renderMediaPlaceholder(media.title);

    titleEl.textContent = media.title;
    metaEl.textContent = [
        media.type,
        media.genre,
        media.release_year ? `Rilis ${media.release_year}` : null,
        media.duration ? `${media.duration} menit` : null,
        media.creator?.name ? `Creator: ${media.creator.name}` : null,
    ]
        .filter(Boolean)
        .join(' • ');
    descEl.textContent = media.description || 'Belum ada deskripsi.';

    if (media.thumbnail_url) {
        urlLinkEl.href = media.thumbnail_url;
        urlLinkEl.textContent = media.thumbnail_url;
        urlBoxEl.classList.remove('hidden');
    } else {
        urlBoxEl.classList.add('hidden');
    }

    modalEl.classList.remove('hidden');
}

function switchTab(mode) {
    currentMode = mode;

    const catalogTab = document.querySelector('#tab-catalog');
    const collectionTab = document.querySelector('#tab-collection');
    const filterForm = document.querySelector('#filter-form');

    if (mode === 'catalog') {
        catalogTab.className = 'px-3.5 py-1.5 rounded-lg text-sm font-medium bg-violet-600 text-white transition';
        collectionTab.className = 'px-3.5 py-1.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white transition';
        filterForm.classList.remove('hidden');
    } else {
        collectionTab.className = 'px-3.5 py-1.5 rounded-lg text-sm font-medium bg-violet-600 text-white transition';
        catalogTab.className = 'px-3.5 py-1.5 rounded-lg text-sm font-medium text-slate-300 hover:text-white transition';
        filterForm.classList.add('hidden');
    }

    loadMedia(1);
}

document.addEventListener('DOMContentLoaded', () => {
    renderNavbar('home');

    document.querySelector('#tab-catalog').addEventListener('click', () => switchTab('catalog'));
    document.querySelector('#tab-collection').addEventListener('click', () => switchTab('collection'));

    document.querySelector('#filter-form').addEventListener('submit', (event) => {
        event.preventDefault();
        loadMedia(1);
    });

    document.querySelector('#filter-reset-btn').addEventListener('click', () => {
        document.querySelector('#filter-search').value = '';
        document.querySelector('#filter-type').value = '';
        document.querySelector('#filter-genre').value = '';
        loadMedia(1);
    });

    document.querySelector('#refresh-btn').addEventListener('click', () => loadMedia(currentPage));

    document.querySelector('#media-grid').addEventListener('click', (event) => {
        const detailBtn = event.target.closest('[data-detail-id]');
        if (detailBtn) {
            openDetailModal(detailBtn.dataset.detailId);
            return;
        }

        const collectionBtn = event.target.closest('[data-collection-action]');
        if (collectionBtn) {
            handleCollectionAction(collectionBtn);
        }
    });

    document.querySelector('#media-grid').addEventListener(
        'error',
        (event) => {
            if (event.target.matches('img[data-media-thumb]')) {
                event.target.parentElement.innerHTML =
                    '<div class="w-full h-full flex items-center justify-center bg-slate-900 text-xs text-slate-500">Gagal memuat gambar</div>';
            }
        },
        true,
    );

    const modalEl = document.querySelector('#detail-modal');
    document.querySelector('#modal-close-btn').addEventListener('click', () => modalEl.classList.add('hidden'));
    modalEl.addEventListener('click', (event) => {
        if (event.target === modalEl) {
            modalEl.classList.add('hidden');
        }
    });

    loadMedia(1);
});
