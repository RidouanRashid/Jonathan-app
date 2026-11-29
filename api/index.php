<?php

declare(strict_types=1);

require __DIR__ . '/vendor/autoload.php';

use CoachAtleet\Auth;
use CoachAtleet\Response;

$dotenv = Dotenv\Dotenv::createImmutable(dirname(__DIR__));
$dotenv->safeLoad();

set_exception_handler(function (\Throwable $e) {
    error_log($e->getMessage());
    Response::error('Er ging iets mis op de server', 500);
});

Auth::start();

$router = require __DIR__ . '/routes.php';

// Reken de helft van het pad vóór /api weg, zodat routes.php altijd met '/api/...' kan
// werken, ongeacht of de app op http://localhost/Jonathan-app/api/... draait of ergens anders.
$scriptDir = rtrim(dirname($_SERVER['SCRIPT_NAME']), '/');
$requestPath = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/';
$relative = substr($requestPath, strlen($scriptDir));
if ($relative === false || $relative === '') {
    $relative = '/';
}
$path = '/api' . $relative;

$router->dispatch($_SERVER['REQUEST_METHOD'], $path);
