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

    <x-section class="bg-white">
        <h2 class="text-3xl font-bold mb-8 text-center">Featured Projects</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            @foreach($featuredProjects as $project)
                <x-project-card :project="$project" />
            @endforeach
        </div>
        <div class="text-center mt-12">
            <a href="{{ route('projects') }}" class="bg-teal-600 text-white px-6 py-3 rounded-lg hover:bg-teal-700 transition">View All Projects</a>
        </div>
    </x-section>

    <x-section class="bg-gray-100">
        <h2 class="text-3xl font-bold mb-8 text-center">About Me</h2>
        <div class="max-w-3xl mx-auto text-center">
            <p class="text-lg mb-6">
                I'm a passionate software architect, developer, and designer with a keen interest in cutting-edge technologies. 
                My work spans from web applications to machine learning projects, always aiming to create innovative solutions.
            </p>
            <p class="text-lg">
                When I'm not coding, you can find me exploring new tech trends, contributing to open-source projects, 
                or tinkering with home automation and robotics.
            </p>
        </div>
    </x-section>
</x-app-layout>
