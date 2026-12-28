<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Database\Seeders\CreatorSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class FlipPlayApiTest extends TestCase
{
    use RefreshDatabase;

    private function loginAndGetToken(User $user, string $password = 'password'): string
    {
        $response = $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => $password,
        ]);

        $response->assertStatus(200);

        return (string) $response->json('token');
    }

    // =========================================================================
    // 1. AUTENTIKASI JWT & REGISTRASI / LOGIN / ME / LOGOUT
    // =========================================================================

    public function test_user_can_register_and_gets_default_user_role_even_if_role_is_injected(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'name' => 'New FlipPlay User',
            'email' => 'newuser@flipplay.test',
            'password' => 'secret123',
            'role' => 'creator',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('message', 'User registered successfully')
            ->assertJsonPath('user.email', 'newuser@flipplay.test')
            ->assertJsonPath('user.role', 'user');

        $this->assertDatabaseHas('users', [
            'email' => 'newuser@flipplay.test',
            'role' => 'user',
        ]);
    }

    public function test_register_validation_fails_with_invalid_or_duplicate_data(): void
    {
        User::factory()->create(['email' => 'taken@flipplay.test']);

        $emptyResponse = $this->postJson('/api/auth/register', []);
        $emptyResponse->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'email', 'password']);

        $duplicateResponse = $this->postJson('/api/auth/register', [
            'name' => 'Another User',
            'email' => 'taken@flipplay.test',
            'password' => 'secret123',
        ]);
        $duplicateResponse->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_user_can_login_and_receive_jwt_token(): void
    {
        User::factory()->create([
            'email' => 'member@flipplay.test',
            'password' => 'password123',
            'role' => 'user',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'member@flipplay.test',
            'password' => 'password123',
        ]);

        $response->assertStatus(200)
            ->assertJsonStructure([
                'message',
                'user' => ['id', 'name', 'email', 'role'],
                'token',
                'token_type',
                'expires_in',
            ])
            ->assertJsonPath('user.role', 'user')
            ->assertJsonPath('token_type', 'bearer');
    }

    public function test_login_fails_with_wrong_credentials(): void
    {
        User::factory()->create([
            'email' => 'member@flipplay.test',
            'password' => 'password123',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'member@flipplay.test',
            'password' => 'wrong-password',
        ]);

        $response->assertStatus(401)
            ->assertJson(['message' => 'Invalid email or password']);
    }

    public function test_authenticated_user_can_access_me_and_logout_blacklists_token(): void
    {
        $user = User::factory()->create([
            'email' => 'me@flipplay.test',
            'password' => 'password123',
        ]);

        $token = $this->loginAndGetToken($user, 'password123');

        $meResponse = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/auth/me');

        $meResponse->assertStatus(200)
            ->assertJsonPath('user.email', 'me@flipplay.test');

        $logoutResponse = $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/auth/logout');

        $logoutResponse->assertStatus(200)
            ->assertJson(['message' => 'Successfully logged out']);

        // Token yang sudah di-logout harus ditolak (401)
        $afterLogoutResponse = $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/auth/me');

        $afterLogoutResponse->assertStatus(401);
    }

    // =========================================================================
    // 2. MIDDLEWARE, PUBLIC ROUTES & PROTECTED ROUTES
    // =========================================================================

    public function test_public_media_routes_work_without_authentication(): void
    {
        Media::factory(12)->create();
        $target = Media::factory()->create(['title' => 'Chainsaw Man']);

        $indexResponse = $this->getJson('/api/media');
        $indexResponse->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'title', 'type', 'genre', 'thumbnail_path', 'thumbnail_url'],
                ],
                'links',
                'meta',
            ]);

        $searchResponse = $this->getJson('/api/media?search=Chainsaw');
        $searchResponse->assertStatus(200);
        $this->assertCount(1, $searchResponse->json('data'));
        $this->assertEquals('Chainsaw Man', $searchResponse->json('data.0.title'));

        $showResponse = $this->getJson("/api/media/{$target->id}");
        $showResponse->assertStatus(200)
            ->assertJsonPath('data.id', $target->id);

        $notFoundResponse = $this->getJson('/api/media/999999');
        $notFoundResponse->assertStatus(404);
    }

    public function test_protected_routes_reject_requests_without_token(): void
    {
        $user = User::factory()->create();
        $media = Media::factory()->create();

        $this->getJson('/api/auth/me')->assertStatus(401);
        $this->postJson('/api/auth/logout')->assertStatus(401);
        $this->getJson("/api/users/{$user->id}/collection")->assertStatus(401);
        $this->postJson("/api/users/{$user->id}/collection", ['media_id' => $media->id])->assertStatus(401);
        $this->deleteJson("/api/users/{$user->id}/collection/{$media->id}")->assertStatus(401);
        $this->getJson('/api/creator-studio/media')->assertStatus(401);
        $this->postJson('/api/creator-studio/media', [])->assertStatus(401);
        $this->getJson("/api/creator-studio/media/{$media->id}")->assertStatus(401);
        $this->patchJson("/api/creator-studio/media/{$media->id}", [])->assertStatus(401);
        $this->deleteJson("/api/creator-studio/media/{$media->id}")->assertStatus(401);
        $this->getJson('/api/users')->assertStatus(401);

        // Malformed / invalid bearer token must return 401 JSON
        $this->withHeader('Authorization', 'Bearer invalid.jwt.token')
            ->getJson('/api/auth/me')
            ->assertStatus(401);
    }

    // =========================================================================
    // 3. RBAC (ROLE USER VS CREATOR) & SEEDER
    // =========================================================================

    public function test_creator_seeder_creates_creator_account_and_can_login(): void
    {
        $this->seed(CreatorSeeder::class);

        $this->assertDatabaseHas('users', [
            'email' => 'creator@flipplay.test',
            'role' => 'creator',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email' => 'creator@flipplay.test',
            'password' => 'password123',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('user.role', 'creator');
    }

    public function test_database_seeder_populates_users_creator_and_media(): void
    {
        $this->seed();

        $this->assertDatabaseHas('users', ['email' => 'john@flipplay.test', 'role' => 'user']);
        $this->assertDatabaseHas('users', ['email' => 'jane@flipplay.test', 'role' => 'user']);
        $this->assertDatabaseHas('users', ['email' => 'creator@flipplay.test', 'role' => 'creator']);
        $this->assertGreaterThanOrEqual(5, Media::count());
    }

    public function test_regular_user_is_forbidden_from_accessing_all_creator_studio_endpoints(): void
    {
        $user = User::factory()->create(['password' => 'password123']);
        $media = Media::factory()->create();
        $token = $this->loginAndGetToken($user, 'password123');

        $headers = ['Authorization' => "Bearer {$token}"];

        $this->withHeaders($headers)->getJson('/api/creator-studio/media')->assertStatus(403);
        $this->withHeaders($headers)->postJson('/api/creator-studio/media', [
            'title' => 'Unauthorized Content',
            'type' => 'Anime',
            'genre' => 'Action',
        ])->assertStatus(403);
        $this->withHeaders($headers)->getJson("/api/creator-studio/media/{$media->id}")->assertStatus(403);
        $this->withHeaders($headers)->patchJson("/api/creator-studio/media/{$media->id}", [
            'title' => 'Hacked Title',
        ])->assertStatus(403);
        $this->withHeaders($headers)->deleteJson("/api/creator-studio/media/{$media->id}")->assertStatus(403);
        $this->withHeaders($headers)->getJson('/api/users')->assertStatus(403);
    }

    // =========================================================================
    // 4. CREATOR STUDIO CRUD & FILE UPLOAD
    // =========================================================================

    public function test_creator_can_perform_crud_and_upload_thumbnail_to_public_disk(): void
    {
        Storage::fake('public');

        $creator = User::factory()->creator()->create(['password' => 'password123']);
        $token = $this->loginAndGetToken($creator, 'password123');
        $headers = ['Authorization' => "Bearer {$token}"];

        $thumbnail = UploadedFile::fake()->image('frieren-cover.jpg', 600, 800);

        // Create (POST with multipart file)
        $createResponse = $this->withHeaders($headers)->post('/api/creator-studio/media', [
            'title' => "Frieren: Beyond Journey's End",
            'type' => 'Anime',
            'genre' => 'Fantasy',
            'duration' => 24,
            'release_year' => 2023,
            'description' => 'Epic fantasy anime.',
            'thumbnail' => $thumbnail,
        ], ['Accept' => 'application/json']);

        $createResponse->assertStatus(201)
            ->assertJsonPath('data.title', "Frieren: Beyond Journey's End")
            ->assertJsonPath('data.creator_id', $creator->id);

        $mediaId = $createResponse->json('data.id');
        $storedPath = $createResponse->json('data.thumbnail_path');
        $thumbnailUrl = $createResponse->json('data.thumbnail_url');

        $this->assertNotNull($storedPath);
        $this->assertStringStartsWith('thumbnails/', $storedPath);
        $this->assertStringContainsString("/storage/{$storedPath}", $thumbnailUrl);
        Storage::disk('public')->assertExists($storedPath);

        // Index & Show inside Creator Studio
        $this->withHeaders($headers)->getJson('/api/creator-studio/media')
            ->assertStatus(200)
            ->assertJsonPath('data.0.title', "Frieren: Beyond Journey's End");

        $this->withHeaders($headers)->getJson("/api/creator-studio/media/{$mediaId}")
            ->assertStatus(200)
            ->assertJsonPath('data.thumbnail_url', $thumbnailUrl);

        // Public media detail also exposes thumbnail_url
        $this->getJson("/api/media/{$mediaId}")
            ->assertStatus(200)
            ->assertJsonPath('data.thumbnail_url', $thumbnailUrl);

        // Creator can also access user management endpoints
        $this->withHeaders($headers)->getJson('/api/users')->assertStatus(200);
        $this->withHeaders($headers)->getJson("/api/users/{$creator->id}")->assertStatus(200);

        // Update text fields via PATCH JSON
        $patchJsonResponse = $this->withHeaders($headers)->patchJson("/api/creator-studio/media/{$mediaId}", [
            'genre' => 'High Fantasy',
        ]);
        $patchJsonResponse->assertStatus(200)
            ->assertJsonPath('data.genre', 'High Fantasy')
            ->assertJsonPath('data.title', "Frieren: Beyond Journey's End");

        // Update thumbnail via POST with _method=PATCH
        $newThumbnail = UploadedFile::fake()->image('frieren-new.png', 600, 800);
        $patchFileResponse = $this->withHeaders($headers)->post("/api/creator-studio/media/{$mediaId}", [
            '_method' => 'PATCH',
            'thumbnail' => $newThumbnail,
        ], ['Accept' => 'application/json']);

        $patchFileResponse->assertStatus(200);
        $newPath = $patchFileResponse->json('data.thumbnail_path');
        $this->assertNotEquals($storedPath, $newPath);
        Storage::disk('public')->assertMissing($storedPath);
        Storage::disk('public')->assertExists($newPath);

        // Delete removes DB record and thumbnail file
        $deleteResponse = $this->withHeaders($headers)->deleteJson("/api/creator-studio/media/{$mediaId}");
        $deleteResponse->assertStatus(200)
            ->assertJson(['message' => 'Media berhasil dihapus']);

        $this->assertDatabaseMissing('media', ['id' => $mediaId]);
        Storage::disk('public')->assertMissing($newPath);
    }

    public function test_creator_studio_validates_required_fields_duplicate_title_and_invalid_files(): void
    {
        Storage::fake('public');

        $creator = User::factory()->creator()->create(['password' => 'password123']);
        $token = $this->loginAndGetToken($creator, 'password123');
        $headers = ['Authorization' => "Bearer {$token}"];

        Media::factory()->create(['title' => 'One Piece']);

        // Missing required fields
        $this->withHeaders($headers)->postJson('/api/creator-studio/media', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['title', 'type', 'genre']);

        // Duplicate title
        $this->withHeaders($headers)->postJson('/api/creator-studio/media', [
            'title' => 'One Piece',
            'type' => 'Manga',
            'genre' => 'Adventure',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['title']);

        // Invalid file type (not an image)
        $badFile = UploadedFile::fake()->create('script.pdf', 100, 'application/pdf');
        $this->withHeaders($headers)->post('/api/creator-studio/media', [
            'title' => 'Bad Upload Media',
            'type' => 'Anime',
            'genre' => 'Action',
            'thumbnail' => $badFile,
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['thumbnail']);

        // Oversized image (> 10240 KB)
        $oversizedImage = UploadedFile::fake()->image('huge.jpg')->size(11000);
        $this->withHeaders($headers)->post('/api/creator-studio/media', [
            'title' => 'Huge Upload Media',
            'type' => 'Anime',
            'genre' => 'Action',
            'thumbnail' => $oversizedImage,
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['thumbnail']);
    }

    // =========================================================================
    // 5. AUTHENTICATED USER COLLECTION (MODUL 4 CONTINUATION)
    // =========================================================================

    public function test_authenticated_user_can_manage_media_collection(): void
    {
        $user = User::factory()->create(['password' => 'password123']);
        $media = Media::factory()->create();
        $token = $this->loginAndGetToken($user, 'password123');
        $headers = ['Authorization' => "Bearer {$token}"];

        // Add to collection
        $this->withHeaders($headers)->postJson("/api/users/{$user->id}/collection", [
            'media_id' => $media->id,
        ])->assertStatus(200)
            ->assertJson(['message' => 'Media berhasil ditambahkan ke koleksi']);

        // Duplicate add returns 409
        $this->withHeaders($headers)->postJson("/api/users/{$user->id}/collection", [
            'media_id' => $media->id,
        ])->assertStatus(409)
            ->assertJson(['message' => 'Media sudah ada di koleksi']);

        // Invalid media_id returns 422
        $this->withHeaders($headers)->postJson("/api/users/{$user->id}/collection", [
            'media_id' => 999999,
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['media_id']);

        // Get collection
        $getResponse = $this->withHeaders($headers)->getJson("/api/users/{$user->id}/collection");
        $getResponse->assertStatus(200);
        $this->assertCount(1, $getResponse->json('data'));

        // Remove from collection
        $this->withHeaders($headers)->deleteJson("/api/users/{$user->id}/collection/{$media->id}")
            ->assertStatus(200)
            ->assertJson(['message' => 'Media berhasil dihapus dari koleksi']);

        // Remove missing returns 404
        $this->withHeaders($headers)->deleteJson("/api/users/{$user->id}/collection/{$media->id}")
            ->assertStatus(404)
            ->assertJson(['message' => 'Media tidak ditemukan di dalam koleksi pengguna']);
    }
}
