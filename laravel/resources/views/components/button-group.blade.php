@props(['fullWidth' => false])

<div {{ $attributes->merge(['class' => 'flex flex-col space-y-3 md:flex-row md:space-y-0 md:space-x-3' . ($fullWidth ? ' w-full' : '')]) }}>
    {{ $slot }}
</div>
