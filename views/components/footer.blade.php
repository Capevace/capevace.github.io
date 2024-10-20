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
                    <li><a href="#about" class="hover:text-gray-300">About</a></li>
                    <li><a href="#contact" class="hover:text-gray-300">Contact</a></li>
                </ul>
            </div>
            <div class="w-full md:w-1/3">
                <h3 class="text-lg font-bold mb-2">Connect</h3>
                <ul>
                    <li><a href="https://github.com/yourusername" target="_blank" rel="noopener noreferrer" class="hover:text-gray-300">GitHub</a></li>
                    <li><a href="https://linkedin.com/in/yourusername" target="_blank" rel="noopener noreferrer" class="hover:text-gray-300">LinkedIn</a></li>
                    <li><a href="https://twitter.com/yourusername" target="_blank" rel="noopener noreferrer" class="hover:text-gray-300">Twitter</a></li>
                </ul>
            </div>
        </div>
        <div class="mt-8 text-center">
            <p>&copy; {{ date('Y') }} Lukas Mateffy. All rights reserved.</p>
        </div>
    </div>
</footer>
