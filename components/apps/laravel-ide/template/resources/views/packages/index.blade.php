@extends('layouts.app')

@section('title', 'Packages')

@section('content')
    <div class="head">
        <h1>Packages</h1>
        <a class="btn" href="{{ route('packages.create') }}">+ New package</a>
    </div>

    <form class="filters" method="GET" action="{{ route('packages.index') }}">
        <input type="search" name="q" value="{{ request('q') }}" placeholder="Search…">
        <select name="tech">
            <option value="">All technologies</option>
            @foreach ($technologies as $tech)
                <option @selected(request('tech') === $tech)>{{ $tech }}</option>
            @endforeach
        </select>
        <button type="submit">Filter</button>
    </form>

    @forelse ($packages as $package)
        <article class="card">
            <h2><a href="{{ route('packages.show', $package) }}">{{ $package->name }}</a></h2>
            <p>{{ Str::limit($package->description, 140) }}</p>
            <p class="meta">
                <span class="tag">{{ $package->type }}</span>
                @foreach ($package->technologies() as $tech)
                    <a class="tag" href="{{ route('packages.index', ['tech' => $tech]) }}">{{ $tech }}</a>
                @endforeach
                @if ($package->stars)
                    <span class="stars">★ {{ $package->stars }}</span>
                @endif
            </p>
        </article>
    @empty
        <p class="empty">Nothing found. <a href="{{ route('packages.index') }}">Show all</a></p>
    @endforelse
@endsection
