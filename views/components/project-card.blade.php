@props(['project'])

<div class="bg-white shadow-lg rounded-lg overflow-hidden">
    <img src="{{ $project['image'] }}" alt="{{ $project['name'] }}" class="w-full h-48 object-cover">
    <div class="p-6">
        <h3 class="font-bold text-xl mb-2">{{ $project['name'] }}</h3>
        <p class="text-gray-700 text-base mb-4">{{ $project['description'] }}</p>
        <div class="flex flex-wrap gap-2">
            @foreach($project['tags'] as $tag)
                <x-tag>{{ $tag }}</x-tag>
            @endforeach
        </div>
        <a href="{{ $project['url'] }}" class="mt-4 inline-block bg-teal-600 text-white px-4 py-2 rounded hover:bg-teal-700 transition">View Project</a>
    </div>
</div>
