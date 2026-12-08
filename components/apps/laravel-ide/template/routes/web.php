<?php

use App\Http\Controllers\GuestbookController;
use App\Http\Controllers\PackageController;
use App\Models\Package;
use Illuminate\Support\Facades\Route;

Route::view('/', 'home')->name('home');

// index, create, store, show, edit, update, destroy
Route::resource('packages', PackageController::class);

Route::get('/guestbook', [GuestbookController::class, 'index'])->name('guestbook');
Route::post('/guestbook', [GuestbookController::class, 'store'])->name('guestbook.store');

Route::get('/hello/{name?}', function (string $name = 'stranger') {
    return "Hello, {$name}! This string came from a closure in routes/web.php.";
})->name('hello');

// Arrays and models are returned as JSON
Route::get('/api/packages', function () {
    return Package::orderByDesc('stars')->get(['name', 'slug', 'technology', 'stars']);
})->name('api.packages');
