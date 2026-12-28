<?php

namespace Database\Seeders;

use App\Models\Media;
use App\Models\User;
use Illuminate\Database\Seeder;

class MediaSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $creatorId = User::where('role', 'creator')->value('id');

        $mediaList = [
            [
                'title' => 'Attack on Titan',
                'type' => 'Anime',
                'genre' => 'Action',
                'duration' => 24,
                'release_year' => 2013,
                'description' => 'After his hometown is destroyed and his mother is killed, young Eren Jaeger vows to cleanse the earth of the giant humanoid Titans.',
            ],
            [
                'title' => "Frieren: Beyond Journey's End",
                'type' => 'Anime',
                'genre' => 'Fantasy',
                'duration' => 24,
                'release_year' => 2023,
                'description' => 'An elf mage embarks on a new journey to understand humanity after the passing of her former hero party.',
            ],
            [
                'title' => 'Crash Landing on You',
                'type' => 'Drama',
                'genre' => 'Romance',
                'duration' => 70,
                'release_year' => 2019,
                'description' => 'A paragliding mishap drops a South Korean heiress into North Korea, where she meets a principled army officer.',
            ],
            [
                'title' => 'Vincenzo',
                'type' => 'Drama',
                'genre' => 'Crime',
                'duration' => 80,
                'release_year' => 2021,
                'description' => 'During a visit to his motherland, a Korean-Italian mafia lawyer gives an unrivaled conglomerate a taste of its own medicine.',
            ],
            [
                'title' => 'One Piece',
                'type' => 'Manga',
                'genre' => 'Adventure',
                'duration' => 15,
                'release_year' => 1997,
                'description' => 'Monkey D. Luffy sets sail with his Straw Hat Pirates crew in search of the legendary treasure One Piece.',
            ],
            [
                'title' => 'Jujutsu Kaisen',
                'type' => 'Manga',
                'genre' => 'Action',
                'duration' => 12,
                'release_year' => 2018,
                'description' => 'A boy swallows a cursed talisman and becomes host to a powerful Curse while training at Tokyo Jujutsu High.',
            ],
            [
                'title' => 'Solo Leveling',
                'type' => 'Light Novel',
                'genre' => 'Fantasy',
                'duration' => 20,
                'release_year' => 2016,
                'description' => 'In a world where hunters battle deadly monsters, the weakest hunter Sung Jinwoo gains a mysterious system that lets him level up.',
            ],
            [
                'title' => 'Mushoku Tensei: Jobless Reincarnation',
                'type' => 'Light Novel',
                'genre' => 'Fantasy',
                'duration' => 25,
                'release_year' => 2012,
                'description' => 'Reincarnated into a world of swords and magic, a man resolves to live his new life to the fullest without regrets.',
            ],
        ];

        foreach ($mediaList as $item) {
            Media::firstOrCreate(
                ['title' => $item['title']],
                array_merge($item, ['creator_id' => $creatorId])
            );
        }

        // Generate 5 additional random media items if fewer than 10 exist
        $remaining = max(0, 10 - Media::count());
        if ($remaining > 0) {
            Media::factory($remaining)->create([
                'creator_id' => $creatorId,
            ]);
        }
    }
}
