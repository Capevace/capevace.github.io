@props(['size' => 'md'])

@php
    $classes = [
        'md' => 'text-sm px-2 py-1',
        'lg' => 'text-base pb-1.5 px-3',
    ][$size] ?? 'text-sm px-2 py-1';
@endphp

<span {{ $attributes->merge(['class' => "tag-$size bg-teal-700/20 border border-primary-700 bg-gradient-to-br from-primary-800 to-primary-950 text-teal-100 cursor-default font-light font-smono $classes"]) }}>
    {{ $slot }}
</span>
