<nav class="w-full flex px-5 flex-row gap-4 justify-between items-center mb-14 relative">
    <a href="{{ route('home') }}" class="block text-4xl font-bold {{ request()->routeIs('home') ? 'opacity-100' : 'opacity-90 hover:opacity-100' }}">
        Mat_
    </a>
    <ul class="flex gap-8 md:text-base">
        <li>
            <a href="{{ route('home') }}" class="font-semibold transition duration-100 block text-no-wrap {{ request()->routeIs('home') ? 'opacity-100' : 'opacity-60 hover:opacity-90' }}">
                Home
            </a>
        </li>
        <li>
            <a href="{{ route('projects') }}" class="font-semibold transition duration-100 block text-no-wrap {{ request()->routeIs('projects') ? 'opacity-100' : 'opacity-60 hover:opacity-90' }}">
                Projects
            </a>
        </li>
        <li>
            <a href="#about" class="font-semibold transition duration-100 block text-no-wrap opacity-60 hover:opacity-90">
                About
            </a>
        </li>
        <li>
            <a href="#contact" class="font-semibold transition duration-100 block text-no-wrap opacity-60 hover:opacity-90">
                Contact
            </a>
        </li>
    </ul>
</nav>
