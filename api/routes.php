<?php

declare(strict_types=1);

use CoachAtleet\Controllers\AthleteInviteController;
use CoachAtleet\Controllers\AuthController;
use CoachAtleet\Controllers\CoachController;
use CoachAtleet\Controllers\CoachOverviewController;
use CoachAtleet\Controllers\GroupController;
use CoachAtleet\Controllers\LinksController;
use CoachAtleet\Controllers\OnboardingController;
use CoachAtleet\Controllers\PushController;
use CoachAtleet\Controllers\TrainingController;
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

// Sectie 2 — coach: plannen & uploaden (zie docs/screens.md).
$router->get('/api/coach/overview', [CoachOverviewController::class, 'show']);

$router->get('/api/groups', [GroupController::class, 'index']);
$router->post('/api/groups', [GroupController::class, 'create']);
$router->get('/api/groups/:id', [GroupController::class, 'show']);
$router->put('/api/groups/:id', [GroupController::class, 'update']);
$router->delete('/api/groups/:id/members/:athleteId', [GroupController::class, 'removeMember']);
$router->get('/api/groups/:id/join-link', [GroupController::class, 'joinLink']);
$router->post('/api/groups/join', [GroupController::class, 'joinByCode']);

$router->get('/api/trainings', [TrainingController::class, 'index']);
$router->get('/api/templates', [TrainingController::class, 'templates']);
$router->post('/api/trainings', [TrainingController::class, 'create']);
$router->get('/api/trainings/:id', [TrainingController::class, 'show']);
$router->put('/api/trainings/:id', [TrainingController::class, 'update']);
$router->post('/api/trainings/:id/publish', [TrainingController::class, 'publish']);
$router->post('/api/trainings/:id/cancel', [TrainingController::class, 'cancel']);
$router->post('/api/trainings/:id/move', [TrainingController::class, 'move']);
$router->post('/api/trainings/:id/blocks', [TrainingController::class, 'createBlock']);
$router->delete('/api/blocks/:id', [TrainingController::class, 'deleteBlock']);
$router->post('/api/blocks/:id/exercises', [TrainingController::class, 'createExercise']);
$router->delete('/api/exercises/:id', [TrainingController::class, 'deleteExercise']);
$router->post('/api/exercises/:id/series', [TrainingController::class, 'setSeries']);

return $router;
