<?php

namespace Database\Seeders;

use App\Models\Media;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Buat user biasa untuk demo/testing (role default 'user')
        $john = User::firstOrCreate(
            ['email' => 'john@flipplay.test'],
            [
                'name' => 'John Doe',
                'password' => Hash::make('password123'),
            ]
        );

        $jane = User::firstOrCreate(
            ['email' => 'jane@flipplay.test'],
            [
                'name' => 'Jane Smith',
                'password' => Hash::make('password123'),
            ]
        );

        // Jalankan CreatorSeeder (akun creator) lalu MediaSeeder
        $this->call([
            CreatorSeeder::class,
            MediaSeeder::class,
        ]);

        // Pasangkan beberapa koleksi awal ke user John Doe jika belum terpasang
        $firstMedia = Media::first();
        if ($firstMedia && ! $john->media()->where('media_id', $firstMedia->id)->exists()) {
            $john->media()->attach($firstMedia->id);
        }
    }
}
