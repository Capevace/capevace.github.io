@extends('layouts.app')

@section('title', "Edit {$package->name}")

@section('content')
    <h1>Edit {{ $package->name }}</h1>

    <form method="POST" action="{{ route('packages.update', $package) }}">
        @method('PUT')
        @include('packages._form')
        <button type="submit">Save</button>
        <a href="{{ route('packages.show', $package) }}">Cancel</a>
    </form>
@endsection
