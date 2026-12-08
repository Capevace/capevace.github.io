@extends('layouts.app')

@section('content')
    <h1>Laravel, running in your browser</h1>

    <p>
        This is a Laravel {{ app()->version() }} app. PHP {{ PHP_VERSION }} runs as WebAssembly
        inside this browser tab, the database is SQLite, and there is no server behind it.
    </p>

    <ul class="facts">
        <li><b>{{ \App\Models\Package::count() }}</b> packages in the database</li>
        <li><b>{{ count(\Illuminate\Support\Facades\Route::getRoutes()) }}</b> routes registered</li>
        <li><b>{{ count(get_included_files()) }}</b> PHP files loaded for this request</li>
    </ul>

    <h2>Try it</h2>
    <ol class="steps">
        <li>Open <code>routes/web.php</code> and add a route.</li>
        <li>Change this page in <code>resources/views/home.blade.php</code>.</li>
        <li>Run <code>php artisan route:list</code> or <code>migrate:fresh --seed</code> in the console below.</li>
        <li>Visit <a href="{{ route('hello', 'Laravel') }}">/hello/Laravel</a>, or a page that doesn't exist: <a href="/nope">/nope</a>.</li>
    </ol>
@endsection
