<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Http\Request;

class Media extends Model
{
    use HasFactory;

    protected $table = 'media';

    protected $fillable = [
        'creator_id',
        'title',
        'type',
        'genre',
        'duration',
        'release_year',
        'description',
        'thumbnail_path',
    ];

    protected $casts = [
        'creator_id' => 'integer',
        'duration' => 'integer',
        'release_year' => 'integer',
    ];

    /**
     * Relasi many-to-one ke User (creator pembuat konten)
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'creator_id');
    }

    /**
     * Relasi many-to-many ke User (koleksi pengguna)
     */
    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class)->withTimestamps();
    }

    /**
     * Scope untuk pencarian judul media
     */
    public function scopeSearch(Builder $query, ?string $search): Builder
    {
        if (! empty($search)) {
            $query->where('title', 'like', "%{$search}%");
        }

        return $query;
    }

    /**
     * Scope filter terpusat untuk pencarian dan filter media (digunakan katalog publik & Creator Studio).
     */
    public function scopeFilter(Builder $query, Request $request): Builder
    {
        if ($request->filled('search')) {
            $query->search($request->input('search'));
        }

        if ($request->filled('title')) {
            $query->search($request->input('title'));
        }

        if ($request->filled('type')) {
            $query->where('type', $request->input('type'));
        }

        if ($request->filled('genre')) {
            $query->where('genre', $request->input('genre'));
        }

        return $query;
    }
}
