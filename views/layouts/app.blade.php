<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $title ?? 'Lukas Mateffy – Software Architect, Developer & Designer' }}</title>
    <link href="{{ asset('css/app.css') }}" rel="stylesheet">
    @stack('styles')
</head>
<body>
    <x-navbar />

    <main>
        {{ $slot }}
    </main>

    <x-footer />

    <script src="{{ asset('js/app.js') }}"></script>
    @stack('scripts')
</body>
</html>
