<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Storage;

class CreatorStudioController extends Controller
{
    /**
     * Menampilkan daftar konten di Creator Studio (khusus role creator).
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $perPage = (int) $request->input('per_page', 10);

        $query = Media::with(['creator', 'users'])->filter($request);

        if ($request->boolean('mine')) {
            $query->where('creator_id', auth('api')->id());
        }

        return MediaResource::collection($query->latest('id')->paginate($perPage));
    }

    /**
     * Membuat konten baru di Creator Studio beserta upload thumbnail opsional ke disk public.
     */
    public function store(StoreMediaRequest $request): JsonResponse
    {
        $data = Arr::except($request->validated(), ['thumbnail']);
        $data['creator_id'] = auth('api')->id();

        if ($request->hasFile('thumbnail')) {
            $data['thumbnail_path'] = $request->file('thumbnail')->store('thumbnails', 'public');
        }

        $media = Media::create($data);
        $media->load(['creator', 'users']);

        return (new MediaResource($media))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Menampilkan detail satu konten di Creator Studio.
     */
    public function show(Media $media): MediaResource
    {
        $media->load(['creator', 'users']);

        return new MediaResource($media);
    }

    /**
     * Memperbarui konten di Creator Studio (mendukung update thumbnail via PATCH atau POST + _method=PATCH).
     */
    public function update(StoreMediaRequest $request, Media $media): MediaResource
    {
        $data = Arr::except($request->validated(), ['thumbnail']);

        if ($request->hasFile('thumbnail')) {
            $this->deleteThumbnailIfExists($media->thumbnail_path);
            $data['thumbnail_path'] = $request->file('thumbnail')->store('thumbnails', 'public');
        }

        $media->update($data);
        $media->load(['creator', 'users']);

        return new MediaResource($media);
    }

    /**
     * Menghapus konten beserta file thumbnail dari disk public.
     */
    public function destroy(Media $media): JsonResponse
    {
        $this->deleteThumbnailIfExists($media->thumbnail_path);
        $media->delete();

        return response()->json([
            'message' => 'Media berhasil dihapus',
        ], 200);
    }

    /**
     * Menghapus file thumbnail lama dari public storage jika tersedia.
     */
    private function deleteThumbnailIfExists(?string $path): void
    {
        if (! empty($path) && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }
}
