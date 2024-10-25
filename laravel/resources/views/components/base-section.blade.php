@props(['color', 'title', 'subtitle', 'tags' => [], 'image'])

<x-section :color="$color" class="px-5 md:px-14 pt-32 pb-52 -mt-24 relative clip-wave">
    <div class="max-w-7xl mx-auto flex flex-col lg:flex-row w-full relative gap-16">
        <div class="lg:w-2/5 text-lg">
            <h1 class="font-semibold text-3xl mb-2 flex items-center justify-between gap-4 relative">
                {{ $title }}
            </h1>

            @if ($subtitle)
                <h2 class="font-semibold text-2xl mb-8 text-section-alt">
                    {{ $subtitle }}
                </h2>
            @endif

            {{ $slot }}
        </div>

        <div class="flex-1 overflow-visible pt-0">
            <img class="lg:absolute lg:w-full" src="{{ $image }}" loading="lazy">
        </div>
    </div>
</x-section>
