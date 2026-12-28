# FlipPlay — REST API & Frontend Integration

Platform hiburan digital terpadu yang mengintegrasikan layanan streaming video dan digital reading (**Anime, Drama, Manga, dan Light Novel**) berbasis **Laravel REST API** (dengan autentikasi JWT, Role-Based Access Control, Creator Studio, File Upload, dan CORS) yang terintegrasi dengan **Frontend JavaScript Murni** (`../flipplay-frontend`).

---

## Teknologi yang Digunakan

### Backend (`Project-FlipPlay-Module4-api`)
- **PHP 8.3+** & **Laravel 13**
- **MySQL** (atau SQLite untuk testing)
- **JWT Auth** (`php-open-source-saver/jwt-auth`)
- **Laravel Storage (`public` disk)** untuk upload cover/thumbnail media
- **Laravel CORS** (`config/cors.php`)

### Frontend (`../flipplay-frontend`)
- **HTML5** & **Tailwind CSS** (CDN)
- **Vanilla JavaScript (ES Modules)** dengan `fetch` terpusat (`apiFetch`) dan konfigurasi terpusat (`js/config.js`)

---

## Struktur Folder

```text
c:\laragon\www\
├── Project-FlipPlay-Module4-api/       # Backend Laravel REST API
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/            # AuthController, MediaController, CreatorStudioController, UserController
│   │   │   ├── Middleware/             # CheckRole (RBAC role:creator)
│   │   │   ├── Requests/               # LoginRequest, RegisterRequest, StoreMediaRequest, dll.
│   │   │   └── Resources/              # MediaResource, UserResource
│   │   └── Models/                     # User, Media
│   ├── config/
│   │   ├── auth.php                    # Guard api -> jwt
│   │   ├── cors.php                    # Konfigurasi CORS (CORS_ALLOWED_ORIGINS)
│   │   └── jwt.php                     # Konfigurasi JWT TTL & secret
│   ├── database/
│   │   ├── migrations/
│   │   └── seeders/                    # DatabaseSeeder, CreatorSeeder, MediaSeeder
│   ├── routes/api.php                  # Definisi seluruh endpoint REST API
│   ├── tests/Feature/FlipPlayApiTest.php
│   ├── .env.example
│   ├── API.md                          # Dokumentasi detail request/response API
│   └── FlipPlay_API.postman_collection.json
└── flipplay-frontend/                  # Frontend JavaScript Murni
    ├── index.html                      # Halaman utama (Katalog & Koleksi Saya)
    ├── login.html                      # Halaman login
    ├── register.html                   # Halaman registrasi akun baru (role user)
    ├── creator-studio.html             # Halaman Creator Studio (khusus role creator + route guard)
    └── js/
        ├── config.js                   # Konfigurasi terpusat API_BASE_URL
        ├── api.js                      # Wrapper terpusat apiFetch & manajemen sesi/401
        ├── ui.js                       # Navbar berbasis role, banner error, logout
        ├── home.js                     # Logic katalog, filter, koleksi, modal detail
        ├── login.js                    # Logic login & flash message
        ├── register.js                 # Logic registrasi & validasi 422 per field
        └── creator-studio.js           # Route guard, CRUD FormData + _method=PATCH, upload thumbnail
```

---

## Cara Instalasi & Menjalankan Backend

1. Pastikan layanan **MySQL** di Laragon berjalan (klik **Start All** di Laragon) dan database `flipplay_db` sudah tersedia.
2. Masuk ke folder backend lalu install dependency:
   ```bash
   cd Project-FlipPlay-Module4-api
   composer install
   ```
3. Salin file `.env.example` menjadi `.env` dan sesuaikan kredensial database:
   ```bash
   cp .env.example .env
   ```
4. Generate `APP_KEY` dan `JWT_SECRET`:
   ```bash
   php artisan key:generate
   php artisan jwt:secret
   ```
5. Jalankan migrasi, seeder, dan buat symlink storage publik:
   ```bash
   php artisan migrate --seed
   php artisan storage:link
   ```
6. Jalankan server API Laravel:
   ```bash
   php artisan serve
   ```
   Backend akan berjalan di `http://127.0.0.1:8000` (base API: `http://127.0.0.1:8000/api`).

---

## Cara Menjalankan Frontend

Folder frontend berada di `../flipplay-frontend`.

1. Periksa konfigurasi base URL API pada `flipplay-frontend/js/config.js`:
   ```js
   export const API_BASE_URL = 'http://127.0.0.1:8000/api';
   ```
2. Jalankan frontend menggunakan salah satu cara berikut:
   - **Live Server (VS Code):** buka folder `flipplay-frontend`, klik kanan `index.html` → **Open with Live Server** (misal `http://127.0.0.1:5500`).
   - **PHP Built-in Server:**
     ```bash
     cd flipplay-frontend
     php -S 127.0.0.1:5500
     ```
     Lalu buka `http://127.0.0.1:5500` di browser.
   - **Laragon Virtual Host:** jika dijalankan via `http://flipplay-frontend.test`, pastikan backend juga disesuaikan di `js/config.js` (atau tetap arahkan ke `http://127.0.0.1:8000/api` saat `php artisan serve` aktif).

---

## Akun Demo

Akun berikut otomatis dibuat saat menjalankan `php artisan migrate --seed`:

| Role | Nama | Email | Password | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `user` | John Doe | `john@flipplay.test` | `password123` | Pengguna biasa (dapat mengelola koleksi, tidak memiliki akses Creator Studio) |
| `user` | Jane Smith | `jane@flipplay.test` | `password123` | Pengguna biasa |
| `creator` | FlipPlay Creator | `creator@flipplay.test` | `password123` | Memiliki akses penuh ke Creator Studio & upload thumbnail |

> **Catatan:** Registrasi publik melalui `/api/auth/register` selalu membuat pengguna dengan role `user`.

---

## Dokumentasi Endpoint API

Base URL lokal: `http://127.0.0.1:8000/api`. Dokumentasi lengkap contoh payload & respons tersedia di [API.md](./API.md).

| Method | Endpoint | Auth | Role | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Tidak | Public | Mendaftarkan pengguna baru (role otomatis `user`) |
| `POST` | `/api/auth/login` | Tidak | Public | Login dan mengembalikan token JWT serta data user |
| `GET` | `/api/auth/me` | Ya (Bearer) | `user`, `creator` | Mengambil profil pengguna yang sedang login |
| `POST` | `/api/auth/logout` | Ya (Bearer) | `user`, `creator` | Mengakhiri sesi dan mem-blacklist token JWT |
| `GET` | `/api/media` | Tidak | Public | Menampilkan daftar katalog media (support `search`, `title`, `type`, `genre`, `page`, `per_page`) |
| `GET` | `/api/media/{media}` | Tidak | Public | Menampilkan detail satu media berdasarkan ID |
| `GET` | `/api/users/{user}/collection` | Ya (Bearer) | `user`, `creator` | Menampilkan daftar koleksi media milik pengguna |
| `POST` | `/api/users/{user}/collection` | Ya (Bearer) | `user`, `creator` | Menambahkan media ke koleksi pengguna (`409` jika sudah ada) |
| `DELETE` | `/api/users/{user}/collection/{media}` | Ya (Bearer) | `user`, `creator` | Menghapus media dari koleksi pengguna |
| `GET` | `/api/creator-studio/media` | Ya (Bearer) | `creator` | Menampilkan daftar media di Creator Studio (support `?mine=1`) |
| `POST` | `/api/creator-studio/media` | Ya (Bearer) | `creator` | Menambah media baru beserta upload gambar `thumbnail` (`FormData`) |
| `GET` | `/api/creator-studio/media/{media}` | Ya (Bearer) | `creator` | Menampilkan detail satu media di Creator Studio |
| `PATCH` | `/api/creator-studio/media/{media}` | Ya (Bearer) | `creator` | Mengubah data media dan/atau mengganti `thumbnail` (mendukung `POST` + `_method=PATCH`) |
| `DELETE` | `/api/creator-studio/media/{media}` | Ya (Bearer) | `creator` | Menghapus media dan file thumbnail dari storage |
| `GET` | `/api/users` | Ya (Bearer) | `creator` | Menampilkan daftar seluruh pengguna |
| `POST` | `/api/users` | Ya (Bearer) | `creator` | Menambahkan pengguna baru |
| `GET` | `/api/users/{user}` | Ya (Bearer) | `creator` | Menampilkan detail pengguna dan koleksinya |
| `PATCH` | `/api/users/{user}` | Ya (Bearer) | `creator` | Mengubah data pengguna |
| `DELETE` | `/api/users/{user}` | Ya (Bearer) | `creator` | Menghapus pengguna |

---

## Pengujian API & Otomatis

- **Automated Feature Test (PHPUnit):**
  ```bash
  php artisan test
  ```
- **Postman Collection:**
  Import file [`FlipPlay_API.postman_collection.json`](./FlipPlay_API.postman_collection.json) ke Postman, lalu jalankan folder 1 hingga folder 6 secara berurutan (variabel `user_token`, `creator_token`, dan `created_media_id` terisi otomatis oleh test script Postman).

---

## Deploy Readiness Checklist

Sebelum deploy ke production (misalnya Laravel ke Railway & frontend statis ke Vercel):
1. Set `APP_ENV=production` dan `APP_DEBUG=false`.
2. Generate `APP_KEY` dan `JWT_SECRET` baru khusus production.
3. Konfigurasi database production terpisah dan jalankan `php artisan migrate --force`.
4. Jalankan `php artisan storage:link` dan siapkan persistent volume pada `/app/storage/app/public`.
5. Set `CORS_ALLOWED_ORIGINS` ke domain frontend production (misal `https://flipplay.vercel.app`).
6. Ubah `API_BASE_URL` di `flipplay-frontend/js/config.js` ke URL backend production.
