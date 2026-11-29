<?php

declare(strict_types=1);

use CoachAtleet\Controllers\AthleteInviteController;
use CoachAtleet\Controllers\AuthController;
use CoachAtleet\Controllers\CoachController;
use CoachAtleet\Controllers\LinksController;
use CoachAtleet\Controllers\OnboardingController;
use CoachAtleet\Controllers\PushController;
use CoachAtleet\Database;
use CoachAtleet\Response;
use CoachAtleet\Router;

$router = new Router();

// Health-check: bewijst dat router, .env en databaseverbinding werken.
$router->get('/api/health', function () {
    try {
        Database::connection()->query('SELECT 1');
        Response::json(['status' => 'ok']);
    } catch (\Throwable $e) {
        Response::error('Database niet bereikbaar', 503);
    }
});

// Sectie 1 — onboarding, inloggen & koppelen (zie docs/screens.md).
$router->post('/api/auth/register', [AuthController::class, 'register']);
$router->post('/api/auth/login', [AuthController::class, 'login']);
$router->post('/api/auth/logout', [AuthController::class, 'logout']);
$router->get('/api/auth/me', [AuthController::class, 'me']);
$router->post('/api/auth/password/forgot', [AuthController::class, 'forgotPassword']);
$router->post('/api/auth/password/reset', [AuthController::class, 'resetPassword']);

$router->post('/api/onboarding/age', [OnboardingController::class, 'setAge']);
$router->post('/api/onboarding/consent/health', [OnboardingController::class, 'setHealthConsent']);
$router->post('/api/onboarding/consent/parent', [OnboardingController::class, 'confirmParentConsent']);

$router->post('/api/push/subscribe', [PushController::class, 'subscribe']);

$router->get('/api/coaches/search', [CoachController::class, 'search']);
$router->get('/api/coaches/by-code/:code', [CoachController::class, 'byCode']);

$router->post('/api/links/request', [LinksController::class, 'request']);
$router->delete('/api/links/:id', [LinksController::class, 'cancel']);

$router->get('/api/athlete-invites/me', [AthleteInviteController::class, 'getOrCreate']);

return $router;
