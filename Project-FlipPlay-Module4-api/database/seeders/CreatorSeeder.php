<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class CreatorSeeder extends Seeder
{
    /**
     * Run the database seeds.
     * Akun creator dibuat khusus melalui seeder karena register publik hanya menghasilkan role 'user'.
     */
    public function run(): void
    {
        $creator = User::firstOrNew(['email' => 'creator@flipplay.test']);

        $creator->forceFill([
            'name' => 'FlipPlay Creator',
            'password' => 'password123',
            'role' => 'creator',
        ])->save();
    }
}
