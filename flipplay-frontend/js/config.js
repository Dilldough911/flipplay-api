/**
 * Konfigurasi terpusat Base URL REST API FlipPlay.
 *
 * Saat berpindah environment (misalnya dari local ke production Railway),
 * cukup ubah nilai API_BASE_URL di file ini tanpa menyentuh file JavaScript lainnya.
 *
 * Default lokal (php artisan serve): http://127.0.0.1:8000/api
 * Jika memakai Virtual Host Laragon: http://project-flipplay-module4-api.test/api
 */
export const API_BASE_URL = 'http://127.0.0.1:8000/api';
