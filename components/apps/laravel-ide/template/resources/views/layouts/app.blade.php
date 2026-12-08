<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('title', 'Home') · {{ config('app.name') }}</title>
    <link rel="stylesheet" href="{{ asset('css/app.css') }}">
</head>
<body>
    <header class="top">
        <a class="brand" href="{{ route('home') }}">{{ config('app.name') }}</a>
        <nav>
            <a href="{{ route('packages.index') }}" @class(['on' => request()->is('packages*')])>Packages</a>
            <a href="{{ route('guestbook') }}" @class(['on' => request()->is('guestbook')])>Guestbook</a>
            <a href="{{ route('api.packages') }}">JSON</a>
        </nav>
    </header>

    <main>
        @if (session('status'))
            <p class="flash">{{ session('status') }}</p>
        @endif

        @yield('content')
    </main>

    <footer>
        Laravel {{ app()->version() }} · PHP {{ PHP_VERSION }} ({{ PHP_SAPI }})
        · rendered in {{ number_format((microtime(true) - LARAVEL_START) * 1000) }} ms
    </footer>
</body>
</html>
