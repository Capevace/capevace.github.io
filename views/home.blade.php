<x-app-layout>
    <x-slot name="title">
        Lukas Mateffy – Software Architect, Developer & Designer
    </x-slot>

    <x-section class="bg-teal-600 text-teal-50">
        <div class="absolute inset-0 bg-teal-900 bg-opacity-50 bg-top transform transition duration-2500 ease-out bg-screenshot filter blur-[30px] hue-rotate-[273deg] bg-[url('/images/blur.png')]"></div>
        <div class="absolute inset-0 header-background"></div>

        <div class="flex flex-col-reverse gap-20 md:gap-0 md:flex-row items-center md:items-start justify-center xl:gap-40 w-full relative">
            <x-macintosh />
            <div class="text-center pt-12 md:pt-20">
                <h1 class="font-bold text-teal-100 text-4xl md:text-6xl mb-2 md:mb-5">Lukas Mateffy</h1>
                <h2 class="font-bold text-2xl md:text-4xl text-teal-100 opacity-50 mb-8 md:mb-16">Developer & Inventor</h2>

                <p class="font-bold text-sm text-teal-100 opacity-50 mb-4">tinkering with</p>
                <div class="flex flex-wrap items-center justify-center gap-3 max-w-lg">
                    @foreach(['Web Apps', 'LLM-based Tools', 'Machine Learning', 'Real Estate Technology', 'Home Automation', 'Robotics'] as $tag)
                        <x-tag size="lg">{{ $tag }}</x-tag>
                    @endforeach
                </div>
            </div>
        </div>
    </x-section>

    {{-- Add other sections here --}}
</x-app-layout>
