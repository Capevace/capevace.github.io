<x-app-layout>
    <x-slot name="title">
        Projects - Lukas Mateffy
    </x-slot>

    <x-section class="bg-white">
        <h1 class="text-4xl font-bold mb-8 text-center">My Projects</h1>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            @foreach($projects as $project)
                <x-project-card :project="$project" />
            @endforeach
        </div>
    </x-section>
</x-app-layout>
