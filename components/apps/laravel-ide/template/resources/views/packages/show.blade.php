@extends('layouts.app')

@section('title', $package->name)

@section('content')
    <p><a href="{{ route('packages.index') }}">← All packages</a></p>

    <h1>{{ $package->name }}</h1>
    <p class="meta">
        <span class="tag">{{ $package->type }}</span>
        {{ $package->technology }}
        @if ($package->released_on)
            · {{ $package->released_on->format('F Y') }}
        @endif
        @if ($package->stars)
            · <span class="stars">★ {{ $package->stars }}</span>
        @endif
    </p>

    <p>{{ $package->description }}</p>

    @if ($package->install)
        <pre><code>{{ $package->install }}</code></pre>
    @endif

    @if ($package->github_url)
        <p class="muted">{{ $package->github_url }}</p>
    @endif

    <div class="actions">
        <a class="btn" href="{{ route('packages.edit', $package) }}">Edit</a>
        <form method="POST" action="{{ route('packages.destroy', $package) }}">
            @csrf
            @method('DELETE')
            <button class="danger" type="submit">Delete</button>
        </form>
    </div>
@endsection
