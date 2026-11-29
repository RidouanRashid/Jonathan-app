<?php

declare(strict_types=1);

use CoachAtleet\Database;
use CoachAtleet\Response;
use CoachAtleet\Router;

$router = new Router();

// Health-check: bewijst dat router, .env en databaseverbinding werken. Echte endpoints
// komen per sectie in fase 1 (zie docs/screens.md).
$router->get('/api/health', function () {
    try {
        Database::connection()->query('SELECT 1');
        Response::json(['status' => 'ok']);
    } catch (\Throwable $e) {
        Response::error('Database niet bereikbaar', 503);
    }
});

return $router;
