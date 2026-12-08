<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Package extends Model
{
    protected $fillable = [
        'name',
        'slug',
        'type',
        'technology',
        'description',
        'github_url',
        'url',
        'install',
        'stars',
        'released_on',
    ];

    protected function casts(): array
    {
        return [
            'stars' => 'integer',
            'released_on' => 'date',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (Package $package) {
            $package->slug = Str::slug($package->name);
        });
    }

    /** /packages/{slug} instead of /packages/{id} */
    public function getRouteKeyName(): string
    {
        return 'slug';
    }

    /** "PHP, Laravel" -> ['PHP', 'Laravel'] */
    public function technologies(): array
    {
        return array_map('trim', explode(',', $this->technology));
    }
}
