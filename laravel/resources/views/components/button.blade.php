@props(['block' => false, 'inverted' => false, 'color' => null, 'leftIcon' => null, 'rightIcon' => null, 'href' => null, 'internal' => false, 'newTab' => false])

@php
$buttonClass = 'btn ' . ($block ? 'btn-block ' : '') . ($inverted ? 'bg-button-default text-button-default' : 'bg-button-inverted text-button-inverted');
@endphp

@if ($href)
    @if ($internal)
        <a href="{{ $href }}" {{ $attributes->merge(['class' => $buttonClass]) }}>
            @if ($leftIcon)
                <span>{!! $leftIcon !!}</span>
            @endif
            {{ $slot }}
            @if ($rightIcon)
                <span>{!! $rightIcon !!}</span>
            @endif
        </a>
    @else
        <a href="{{ $href }}" {{ $attributes->merge(['class' => $buttonClass]) }} @if($newTab) target="_blank" rel="noopener noreferrer" @endif>
            @if ($leftIcon)
                <span>{!! $leftIcon !!}</span>
            @endif
            {{ $slot }}
            @if ($rightIcon)
                <span>{!! $rightIcon !!}</span>
            @endif
        </a>
    @endif
@else
    <button {{ $attributes->merge(['class' => $buttonClass]) }}>
        @if ($leftIcon)
            <span>{!! $leftIcon !!}</span>
        @endif
        {{ $slot }}
        @if ($rightIcon)
            <span>{!! $rightIcon !!}</span>
        @endif
    </button>
@endif
