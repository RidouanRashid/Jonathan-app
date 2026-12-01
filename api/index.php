<?php

declare(strict_types=1);

require __DIR__ . '/vendor/autoload.php';

use CoachAtleet\Auth;
use CoachAtleet\Response;

$dotenv = Dotenv\Dotenv::createImmutable(dirname(__DIR__));
$dotenv->safeLoad();

// Playwright-e2e-tests sturen deze header mee (zie e2e/playwright.config.ts) zodat ze tegen
// coach-atleet-test draaien i.p.v. de echte coach-atleet — CLAUDE.md: "Alleen hier mag
// testdata staan". Nooit actief buiten development, en alleen op basis van een header die
// een productie-client nooit zou sturen (geen security-grens, enkel een dev-gemak).
if (($_ENV['APP_ENV'] ?? '') === 'development' && ($_SERVER['HTTP_X_E2E_TEST'] ?? '') === '1') {
    $_ENV['DB_NAME'] = $_ENV['DB_TEST_NAME'] ?? 'coach-atleet-test';
}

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
