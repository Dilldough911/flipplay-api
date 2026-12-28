<?php

namespace App\Http\Controllers;

use App\Http\Requests\AddToCollectionRequest;
use App\Http\Requests\StoreUserRequest;
use App\Http\Resources\MediaResource;
use App\Http\Resources\UserResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class UserController extends Controller
{
    /**
     * Display a listing of the resource.
     * Mengambil daftar user beserta media yang ada di koleksinya.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $perPage = (int) $request->input('per_page', 10);
        $users = User::with('media')->latest('id')->paginate($perPage);

        return UserResource::collection($users);
    }

    /**
     * Store a newly created resource in storage.
     * Menambahkan user baru.
     */
    public function store(StoreUserRequest $request): JsonResponse
    {
        $data = $request->validated();
        $user = User::create($data);

        return (new UserResource($user))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Display the specified resource.
     * Mengambil detail satu user beserta koleksi medianya.
     */
    public function show(User $user): UserResource
    {
        $user->load('media');

        return new UserResource($user);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(StoreUserRequest $request, User $user): UserResource
    {
        $user->update($request->validated());

        return new UserResource($user);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(User $user): JsonResponse
    {
        $user->delete();

        return response()->json([
            'message' => 'Pengguna berhasil dihapus',
        ], 200);
    }

    /**
     * Menampilkan daftar koleksi media milik pengguna tertentu.
     */
    public function getCollection(User $user): AnonymousResourceCollection
    {
        $collection = $user->media()->paginate(10);

        return MediaResource::collection($collection);
    }

    /**
     * Custom Action: Menambahkan media ke dalam koleksi pengguna (attach).
     * Mencegah duplikasi data dengan status 409 Conflict.
     */
    public function addToCollection(AddToCollectionRequest $request, User $user): JsonResponse
    {
        $mediaId = (int) $request->validated()['media_id'];

        return DB::transaction(function () use ($user, $mediaId) {
            // Cek apakah media sudah pernah dimasukkan ke koleksi user ini
            if ($user->media()->where('media_id', $mediaId)->exists()) {
                return response()->json([
                    'message' => 'Media sudah ada di koleksi',
                ], 409);
            }

            // Tambahkan relasi ke tabel pivot media_user
            $user->media()->attach($mediaId);

            return response()->json([
                'message' => 'Media berhasil ditambahkan ke koleksi',
            ], 200);
        });
    }

    /**
     * Custom Action: Menghapus media dari koleksi pengguna (detach).
     */
    public function removeFromCollection(User $user, Media $media): JsonResponse
    {
        if (!$user->media()->where('media_id', $media->id)->exists()) {
            return response()->json([
                'message' => 'Media tidak ditemukan di dalam koleksi pengguna',
            ], 404);
        }

        $user->media()->detach($media->id);

        return response()->json([
            'message' => 'Media berhasil dihapus dari koleksi',
        ], 200);
    }
}
