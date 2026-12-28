# Dokumentasi Endpoint API FlipPlay

Base URL lokal: `http://127.0.0.1:8000/api`

Seluruh endpoint terlindungi menggunakan header:
```http
Accept: application/json
Authorization: Bearer <jwt_token>
```

---

## Daftar Endpoint

| Method | Endpoint | Auth | Role | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Tidak | Public | Registrasi akun baru (`role` otomatis `user`) |
| `POST` | `/api/auth/login` | Tidak | Public | Login dan mendapatkan JWT token |
| `GET` | `/api/auth/me` | Ya (Bearer) | `user`, `creator` | Mengambil profil pengguna yang sedang login |
| `POST` | `/api/auth/logout` | Ya (Bearer) | `user`, `creator` | Logout dan mem-blacklist token JWT |
| `GET` | `/api/media` | Tidak | Public | Daftar katalog media (paginated + filter) |
| `GET` | `/api/media/{media}` | Tidak | Public | Detail satu media |
| `GET` | `/api/users/{user}/collection` | Ya (Bearer) | `user`, `creator` | Daftar koleksi media milik pengguna |
| `POST` | `/api/users/{user}/collection` | Ya (Bearer) | `user`, `creator` | Menambahkan media ke koleksi pengguna |
| `DELETE` | `/api/users/{user}/collection/{media}` | Ya (Bearer) | `user`, `creator` | Menghapus media dari koleksi pengguna |
| `GET` | `/api/creator-studio/media` | Ya (Bearer) | `creator` | Daftar media di Creator Studio |
| `POST` | `/api/creator-studio/media` | Ya (Bearer) | `creator` | Tambah konten baru + upload `thumbnail` |
| `GET` | `/api/creator-studio/media/{media}` | Ya (Bearer) | `creator` | Detail konten di Creator Studio |
| `PATCH` | `/api/creator-studio/media/{media}` | Ya (Bearer) | `creator` | Update konten (mendukung `POST` + `_method=PATCH`) |
| `DELETE` | `/api/creator-studio/media/{media}` | Ya (Bearer) | `creator` | Hapus konten & file thumbnail |
| `GET` | `/api/users` | Ya (Bearer) | `creator` | Daftar semua user |
| `POST` | `/api/users` | Ya (Bearer) | `creator` | Tambah user baru |
| `GET` | `/api/users/{user}` | Ya (Bearer) | `creator` | Detail user & koleksinya |
| `PATCH` | `/api/users/{user}` | Ya (Bearer) | `creator` | Update data user |
| `DELETE` | `/api/users/{user}` | Ya (Bearer) | `creator` | Hapus user |

---

## Detail Request & Response Utama

### 1. `POST /api/auth/register`
- **Body (JSON):** `name` (required), `email` (required, unique), `password` (required, min 6)
- **201 Created:**
  ```json
  {
    "message": "User registered successfully",
    "user": { "id": 4, "name": "Budi", "email": "budi@example.com", "role": "user" }
  }
  ```
- **422 Unprocessable Entity:** Mengembalikan objek `errors` per field (`name`, `email`, `password`).

### 2. `POST /api/auth/login`
- **Body (JSON):** `email` (required), `password` (required)
- **200 OK:**
  ```json
  {
    "message": "Login successfully",
    "user": { "id": 3, "name": "FlipPlay Creator", "email": "creator@flipplay.test", "role": "creator" },
    "token": "<jwt_token>",
    "token_type": "bearer",
    "expires_in": 3600
  }
  ```
- **401 Unauthorized:** `{ "message": "Invalid email or password" }`

### 3. `POST /api/creator-studio/media` (`multipart/form-data`)
- **Fields:**
  - `title` (required, string, max 255, unique)
  - `type` (required, string, max 100)
  - `genre` (required, string, max 100)
  - `duration` (nullable, integer, min 0)
  - `release_year` (nullable, integer, min 1800)
  - `description` (nullable, string)
  - `thumbnail` (nullable, image: `jpg,jpeg,png,webp`, max 10240 KB)
- **201 Created:** Mengembalikan resource media beserta `thumbnail_path` dan `thumbnail_url` (`http://127.0.0.1:8000/storage/thumbnails/...`).
- **403 Forbidden:** Jika diakses oleh akun dengan `role: user`.
- **422 Unprocessable Entity:** Mengembalikan `errors` per field.

### 4. `PATCH /api/creator-studio/media/{media}` (atau `POST` + `_method=PATCH`)
- Gunakan `POST` dengan `FormData` yang berisi `_method=PATCH` saat mengirim file `thumbnail` agar PHP dapat mem-parsing `multipart/form-data`.
- Field `title`, `type`, `genre` bersifat `sometimes` (opsional saat update). Jika `thumbnail` tidak dikirim, thumbnail lama tetap dipertahankan.
