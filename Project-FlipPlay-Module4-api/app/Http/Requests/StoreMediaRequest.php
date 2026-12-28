<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMediaRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $isPatch = $this->isMethod('PATCH');
        $media = $this->route('medium') ?? $this->route('media');
        $mediaId = is_object($media) ? $media->id : $media;

        return [
            'title' => [
                $isPatch ? 'sometimes' : 'required',
                'string',
                'max:255',
                Rule::unique('media', 'title')->ignore($mediaId),
            ],
            'type' => [
                $isPatch ? 'sometimes' : 'required',
                'string',
                'max:100',
            ],
            'genre' => [
                $isPatch ? 'sometimes' : 'required',
                'string',
                'max:100',
            ],
            'duration' => [
                'nullable',
                'integer',
                'min:0',
            ],
            'release_year' => [
                'nullable',
                'integer',
                'min:1800',
                'max:'.(date('Y') + 10),
            ],
            'description' => [
                'nullable',
                'string',
            ],
            'thumbnail' => [
                'nullable',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:10240',
            ],
        ];
    }

    /**
     * Custom validation messages in Indonesian.
     */
    public function messages(): array
    {
        return [
            'title.required' => 'Judul media wajib diisi',
            'title.string' => 'Judul media harus berupa teks',
            'title.max' => 'Judul media maksimal 255 karakter',
            'title.unique' => 'Judul media sudah ada di sistem, tidak boleh duplikat',
            'type.required' => 'Jenis media wajib diisi',
            'genre.required' => 'Genre media wajib diisi',
            'duration.integer' => 'Durasi harus berupa angka (menit)',
            'release_year.integer' => 'Tahun rilis harus berupa tahun yang valid',
            'thumbnail.image' => 'Thumbnail harus berupa file gambar',
            'thumbnail.mimes' => 'Format thumbnail harus jpg, jpeg, png, atau webp',
            'thumbnail.max' => 'Ukuran thumbnail maksimal 10 MB',
        ];
    }
}
