@csrf

@if ($errors->any())
    <ul class="errors">
        @foreach ($errors->all() as $error)
            <li>{{ $error }}</li>
        @endforeach
    </ul>
@endif

<label>
    Name
    <input name="name" value="{{ old('name', $package->name) }}" required>
</label>

<label>
    Type
    <select name="type">
        @foreach (['Library', 'Tool', 'App', 'Experiment', 'Research', 'WordPress Plugin'] as $type)
            <option @selected(old('type', $package->type) === $type)>{{ $type }}</option>
        @endforeach
    </select>
</label>

<label>
    Technology
    <input name="technology" value="{{ old('technology', $package->technology) }}" required>
</label>

<label>
    Description
    <textarea name="description" rows="4" required>{{ old('description', $package->description) }}</textarea>
</label>

<label>
    GitHub URL
    <input name="github_url" type="url" value="{{ old('github_url', $package->github_url) }}">
</label>

<label>
    Install command
    <input name="install" value="{{ old('install', $package->install) }}" placeholder="composer require vendor/package">
</label>

<label>
    Stars
    <input name="stars" type="number" min="0" value="{{ old('stars', $package->stars ?? 0) }}">
</label>
