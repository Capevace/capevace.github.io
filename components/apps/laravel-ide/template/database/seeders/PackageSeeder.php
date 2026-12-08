<?php

namespace Database\Seeders;

use App\Models\Package;
use Illuminate\Database\Seeder;

class PackageSeeder extends Seeder
{
    /** packages.json: the PHP projects from mateffy.me/projects */
    public function run(): void
    {
        $packages = json_decode(file_get_contents(__DIR__.'/packages.json'), true);

        foreach ($packages as $package) {
            Package::create($package);
        }
    }
}
