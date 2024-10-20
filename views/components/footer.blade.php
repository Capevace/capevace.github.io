<footer class="bg-gray-800 text-white py-8">
    <div class="container mx-auto px-4">
        <div class="flex flex-wrap justify-between">
            <div class="w-full md:w-1/3 mb-6 md:mb-0">
                <h3 class="text-lg font-bold mb-2">Lukas Mateffy</h3>
                <p>Software Architect, Developer & Designer</p>
            </div>
            <div class="w-full md:w-1/3 mb-6 md:mb-0">
                <h3 class="text-lg font-bold mb-2">Links</h3>
                <ul>
                    <li><a href="{{ route('home') }}" class="hover:text-gray-300">Home</a></li>
                    <li><a href="{{ route('projects') }}" class="hover:text-gray-300">Projects</a></li>
                    {{-- Add more links as needed --}}
                </ul>
            </div>
            <div class="w-full md:w-1/3">
                <h3 class="text-lg font-bold mb-2">Connect</h3>
                {{-- Add social media links or contact information --}}
            </div>
        </div>
        <div class="mt-8 text-center">
            <p>&copy; {{ date('Y') }} Lukas Mateffy. All rights reserved.</p>
        </div>
    </div>
</footer>
