<?php

// The Laravel IDE's console: runs `php artisan …` or a tinker-style PHP
// snippet inside the app, like the real CLI would. The worker writes the
// input to /tmp/ide-console.json and reads the exit status from
// /tmp/ide-console.status; everything printed goes to the console pane.

chdir('/app');
foreach (['APP_RUNNING_IN_CONSOLE' => 'true', 'COLUMNS' => '100', 'LINES' => '40', 'TERM' => 'xterm-256color'] as $k => $v) {
    putenv("$k=$v");
    $_ENV[$k] = $_SERVER[$k] = $v;
}
define('LARAVEL_START', microtime(true));

$__input = json_decode(file_get_contents('/tmp/ide-console.json'), true);
$argv = $__input['mode'] === 'artisan' ? $__input['argv'] : ['artisan', 'tinker'];
$_SERVER['argv'] = $GLOBALS['argv'] = $argv;
$_SERVER['argc'] = $GLOBALS['argc'] = count($argv);

require '/app/vendor/autoload.php';
$app = require_once '/app/bootstrap/app.php';

if ($__input['mode'] === 'artisan') {
    $output = new Symfony\Component\Console\Output\StreamOutput(
        fopen('php://output', 'w'),
        Symfony\Component\Console\Output\OutputInterface::VERBOSITY_NORMAL,
        true,
    );
    $input = new Symfony\Component\Console\Input\ArgvInput($argv);
    $input->setInteractive(false);
    $kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
    $status = $kernel->handle($input, $output);
    $kernel->terminate($input, $status);
    file_put_contents('/tmp/ide-console.status', (string) $status);

    return;
}

// ── tinker-style eval ────────────────────────────────────────────────────
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$__src = trim((string) $__input['code']);
$__src = rtrim(preg_replace('/^<\?php\s*/', '', $__src), "; \n\t");

// eval()'d code has no imports of its own: give it the usual tinker aliases
$__uses = 'use Illuminate\Support\Facades\{DB, Route, Schema, Cache, Config, Storage, Hash, Log, Artisan, Http}; '
    .'use Illuminate\Support\{Str, Arr, Collection, Carbon}; ';
foreach (glob('/app/app/Models/*.php') ?: [] as $__f) {
    $__uses .= 'use App\Models\\'.basename($__f, '.php').'; ';
}

// Split off the last statement so its value can be shown: "$a = 2; $a * 21" -> 42
$__cut = -1;
$__depth = 0;
$__pos = -6;
foreach (token_get_all('<?php '.$__src) as $__t) {
    $__text = is_array($__t) ? $__t[1] : $__t;
    if (is_array($__t) && in_array($__t[0], [T_CURLY_OPEN, T_DOLLAR_OPEN_CURLY_BRACES], true)) {
        $__depth++;
    } elseif (in_array($__text, ['{', '(', '['], true)) {
        $__depth++;
    } elseif (in_array($__text, ['}', ')', ']'], true)) {
        $__depth--;
    } elseif ($__text === ';' && $__depth === 0) {
        $__cut = $__pos;
    }
    $__pos += strlen($__text);
}
$__head = $__cut >= 0 ? substr($__src, 0, $__cut + 1) : '';
$__tail = trim($__cut >= 0 ? substr($__src, $__cut + 1) : $__src);

$__dump = function ($value) {
    $cloner = new Symfony\Component\VarDumper\Cloner\VarCloner;
    $dumper = new Symfony\Component\VarDumper\Dumper\CliDumper('php://output');
    $dumper->setColors(true);
    if ($value instanceof Illuminate\Database\Eloquent\Model || $value instanceof Illuminate\Support\Collection) {
        echo "\e[90m", get_class($value), "\e[39m\n";
        $value = $value->toArray();
    }
    echo '= ';
    $dumper->dump($cloner->cloneVar($value));
};

try {
    try {
        $__result = eval($__uses.$__head.' return ('.$__tail.');');
        $__show = true;
    } catch (ParseError) {
        $__result = eval($__uses.$__src.';');
        $__show = $__result !== null;
    }
    if ($__show) {
        $__dump($__result);
    }
    file_put_contents('/tmp/ide-console.status', '0');
} catch (Throwable $e) {
    $__where = str_contains($e->getFile(), "eval()'d code") ? 'your code' : str_replace('/app/', '', $e->getFile());
    echo "\e[37;41m ", get_class($e), " \e[39;49m ", $e->getMessage(), "\n\e[90m", $__where, ':', $e->getLine(), "\e[39m\n";
    file_put_contents('/tmp/ide-console.status', '1');
}
