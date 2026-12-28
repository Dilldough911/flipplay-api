<?php

namespace Database\Factories;

use App\Models\Media;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Media>
 */
class MediaFactory extends Factory
{
    protected $model = Media::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $types = ['Anime', 'Drama', 'Manga', 'Light Novel'];
        $genres = ['Action', 'Adventure', 'Comedy', 'Fantasy', 'Horror', 'Mystery', 'Romance', 'Sci-Fi', 'Slice of Life', 'Thriller'];

        return [
            'title' => fake()->unique()->sentence(3),
            'type' => fake()->randomElement($types),
            'genre' => fake()->randomElement($genres),
            'duration' => fake()->numberBetween(10, 180),
            'release_year' => fake()->numberBetween(2000, 2026),
            'description' => fake()->paragraph(),
        ];
    }
}
