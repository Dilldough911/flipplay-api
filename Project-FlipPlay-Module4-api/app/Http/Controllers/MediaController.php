<?php

namespace App\Http\Controllers;

use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class MediaController extends Controller
{
    /**
     * Display a listing of the resource (Public Catalog).
     * Mendukung query filter/pencarian berdasarkan judul, jenis (type), dan genre.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $perPage = (int) $request->input('per_page', 10);
        $media = Media::with(['users', 'creator'])
            ->filter($request)
            ->latest('id')
            ->paginate($perPage);

        return MediaResource::collection($media);
    }

    /**
     * Display the specified resource (Public Catalog).
     */
    public function show(Media $media): MediaResource
    {
        $media->load(['users', 'creator']);

        return new MediaResource($media);
    }
}
