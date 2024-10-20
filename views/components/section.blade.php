@props(['class' => ''])

<section {{ $attributes->merge(['class' => "w-full px-5 md:px-14 py-8 pb-16 relative $class"]) }}>
    {{ $slot }}
</section>
