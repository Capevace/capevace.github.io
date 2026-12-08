@extends('layouts.app')

@section('title', 'New package')

@section('content')
    <h1>New package</h1>

    <form method="POST" action="{{ route('packages.store') }}">
        @include('packages._form')
        <button type="submit">Create</button>
    </form>
@endsection
