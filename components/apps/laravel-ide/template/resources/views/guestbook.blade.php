@extends('layouts.app')

@section('title', 'Guestbook')

@section('content')
    <h1>Guestbook</h1>
    <p class="muted">Please sign my guestbook! ({{ $entries->count() }} {{ Str::plural('entry', $entries->count()) }} so far)</p>

    <form method="POST" action="{{ route('guestbook.store') }}" class="sign">
        @csrf
        @if ($errors->any())
            <ul class="errors">
                @foreach ($errors->all() as $error)
                    <li>{{ $error }}</li>
                @endforeach
            </ul>
        @endif
        <input name="name" value="{{ old('name') }}" placeholder="Your name" maxlength="40">
        <textarea name="message" rows="3" placeholder="Your message">{{ old('message') }}</textarea>
        <button type="submit">Sign</button>
    </form>

    @foreach ($entries as $entry)
        <article class="entry">
            <p>{{ $entry->message }}</p>
            <p class="meta">{{ $entry->name }} · {{ $entry->created_at->diffForHumans() }}</p>
        </article>
    @endforeach
@endsection
