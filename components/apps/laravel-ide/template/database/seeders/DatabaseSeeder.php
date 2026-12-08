<?php

namespace Database\Seeders;

use App\Models\GuestbookEntry;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(PackageSeeder::class);

        GuestbookEntry::create([
            'name' => 'MateffyOS',
            'message' => 'First! This guestbook is a table in an SQLite file that lives in your browser, so you are the only one who will ever read it.',
        ]);
    }
}
