# FlipPlay Frontend

Frontend berbasis **HTML, Tailwind CSS, dan JavaScript Murni (ES Modules)** yang terintegrasi dengan REST API FlipPlay (`../Project-FlipPlay-Module4-api`).

## Menjalankan Frontend

1. Pastikan backend Laravel sudah berjalan di `http://127.0.0.1:8000`:
   ```bash
   cd ../Project-FlipPlay-Module4-api
   php artisan serve
   ```
2. Jika perlu mengubah alamat API backend, edit `js/config.js`:
   ```js
   export const API_BASE_URL = 'http://127.0.0.1:8000/api';
   ```
3. Jalankan folder ini lewat **Live Server** di VS Code (`index.html`) atau jalankan server statis:
   ```bash
   php -S 127.0.0.1:5500
   ```
   Lalu buka `http://127.0.0.1:5500`.

## Halaman

- `index.html` — Katalog publik FlipPlay, filter/pencarian, detail media & URL file cover, serta manajemen Koleksi Saya (login required).
- `login.html` — Halaman login JWT + penampil pesan flash (sesi berakhir, logout, akses ditolak).
- `register.html` — Halaman registrasi pengguna baru (role default `user`) + validasi error per field.
- `creator-studio.html` — Halaman Creator Studio dengan route guard (`creator` only), form tambah/ubah media menggunakan `FormData` + upload `thumbnail`, dan hapus media.
