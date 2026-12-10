<?php

declare(strict_types=1);

use CoachAtleet\Controllers\AthleteController;
use CoachAtleet\Controllers\AthleteInviteController;
use CoachAtleet\Controllers\AthleteProfileController;
use CoachAtleet\Controllers\AthleteTodayController;
use CoachAtleet\Controllers\AthleteTrainingController;
use CoachAtleet\Controllers\AuthController;
use CoachAtleet\Controllers\ChatController;
use CoachAtleet\Controllers\ClubController;
use CoachAtleet\Controllers\CoachController;
use CoachAtleet\Controllers\CoachOverviewController;
use CoachAtleet\Controllers\CoachProfileController;
use CoachAtleet\Controllers\CompetitionController;
use CoachAtleet\Controllers\CompletionController;
use CoachAtleet\Controllers\ComplaintController;
use CoachAtleet\Controllers\ExerciseLibraryController;
use CoachAtleet\Controllers\GroupController;
use CoachAtleet\Controllers\LinksController;
use CoachAtleet\Controllers\OnboardingController;
use CoachAtleet\Controllers\PresenceController;
use CoachAtleet\Controllers\PrController;
use CoachAtleet\Controllers\PrivacyController;
use CoachAtleet\Controllers\PushController;
use CoachAtleet\Controllers\TrainingController;
use CoachAtleet\Controllers\TwoFactorController;
use CoachAtleet\Controllers\UploadController;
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
$router->put('/api/auth/email', [AuthController::class, 'updateEmail']);
$router->put('/api/auth/password', [AuthController::class, 'updatePassword']);

// 3.16/5.24/8.33/9.27 "Tweestapsverificatie" / "Inloggen & beveiliging".
$router->post('/api/auth/2fa/setup', [TwoFactorController::class, 'setup']);
$router->post('/api/auth/2fa/confirm', [TwoFactorController::class, 'confirm']);
$router->post('/api/auth/2fa/disable', [TwoFactorController::class, 'disable']);
$router->post('/api/auth/2fa/verify', [TwoFactorController::class, 'verify']);

$router->post('/api/onboarding/age', [OnboardingController::class, 'setAge']);
$router->post('/api/onboarding/consent/health', [OnboardingController::class, 'setHealthConsent']);
$router->post('/api/onboarding/consent/parent', [OnboardingController::class, 'confirmParentConsent']);
$router->post('/api/onboarding/consent/parent/resend', [OnboardingController::class, 'resendParentConsent']);

$router->post('/api/push/subscribe', [PushController::class, 'subscribe']);

$router->get('/api/coaches/search', [CoachController::class, 'search']);
$router->get('/api/coaches/by-code/:code', [CoachController::class, 'byCode']);

$router->post('/api/links/request', [LinksController::class, 'request']);
$router->delete('/api/links/:id', [LinksController::class, 'cancel']);
$router->delete('/api/links/coach/:coachId', [LinksController::class, 'unlink']);

$router->get('/api/athlete-invites/me', [AthleteInviteController::class, 'getOrCreate']);

// 1.12/8.27/8.28 "Clubbeheer" (zie docs/screens.md).
$router->post('/api/club', [ClubController::class, 'create']);
$router->get('/api/club', [ClubController::class, 'show']);
$router->post('/api/club/invite-link', [ClubController::class, 'inviteLink']);
$router->post('/api/club/coaches/:id/approve', [ClubController::class, 'approve']);
$router->post('/api/club/coaches/:id/decline', [ClubController::class, 'decline']);
$router->post('/api/club/reports/:id/resolve', [ClubController::class, 'resolveReport']);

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
$router->post('/api/trainings/weeks/copy', [TrainingController::class, 'copyWeek']);
$router->post('/api/trainings', [TrainingController::class, 'create']);
$router->get('/api/trainings/:id', [TrainingController::class, 'show']);
$router->put('/api/trainings/:id', [TrainingController::class, 'update']);
$router->post('/api/trainings/:id/publish', [TrainingController::class, 'publish']);
$router->post('/api/trainings/:id/cancel', [TrainingController::class, 'cancel']);
$router->post('/api/trainings/:id/move', [TrainingController::class, 'move']);
$router->get('/api/trainings/:id/athletes/:athleteId', [TrainingController::class, 'showForAthlete']);
$router->post('/api/trainings/:id/athletes/:athleteId/overrides', [TrainingController::class, 'setAthleteOverride']);
$router->post('/api/trainings/:id/blocks', [TrainingController::class, 'createBlock']);
$router->delete('/api/blocks/:id', [TrainingController::class, 'deleteBlock']);
$router->post('/api/blocks/:id/exercises', [TrainingController::class, 'createExercise']);
$router->delete('/api/exercises/:id', [TrainingController::class, 'deleteExercise']);
$router->post('/api/exercises/:id/series', [TrainingController::class, 'setSeries']);

$router->get('/api/exercise-library', [ExerciseLibraryController::class, 'index']);
$router->post('/api/exercise-library', [ExerciseLibraryController::class, 'create']);

$router->get('/api/uploads', [UploadController::class, 'index']);
$router->post('/api/uploads', [UploadController::class, 'create']);
$router->get('/api/uploads/:id', [UploadController::class, 'show']);
$router->put('/api/upload-rows/:rowId', [UploadController::class, 'updateRow']);
$router->post('/api/uploads/:id/assign', [UploadController::class, 'assign']);
$router->delete('/api/uploads/:id', [UploadController::class, 'delete']);

// Sectie 3 — coach: opvolgen & atleten (zie docs/screens.md).
$router->get('/api/completions', [CompletionController::class, 'index']);
$router->get('/api/completions/:id', [CompletionController::class, 'show']);
$router->post('/api/completions/reminders', [CompletionController::class, 'sendReminders']);

$router->get('/api/complaints/latest', [ComplaintController::class, 'latest']);
$router->get('/api/complaints/:id', [ComplaintController::class, 'show']);
$router->post('/api/complaints', [ComplaintController::class, 'create']);

$router->post('/api/completions', [CompletionController::class, 'create']);
$router->put('/api/completions/:id', [CompletionController::class, 'update']);

$router->get('/api/presence', [PresenceController::class, 'show']);
$router->get('/api/presence/export.csv', [PresenceController::class, 'exportCsv']);

$router->get('/api/chats', [ChatController::class, 'index']);
$router->get('/api/chats/with/:userId', [ChatController::class, 'withUser']);
$router->get('/api/chats/:id/messages', [ChatController::class, 'messages']);
$router->post('/api/chats/:id/messages', [ChatController::class, 'send']);
$router->post('/api/chats/:id/report', [ChatController::class, 'report']);
$router->post('/api/chats/:id/block', [ChatController::class, 'block']);
$router->post('/api/groups/:id/messages', [ChatController::class, 'sendToGroup']);

$router->get('/api/athletes', [AthleteController::class, 'index']);
$router->get('/api/athletes/:id', [AthleteController::class, 'show']);

// Sectie 4/5 — atleet: vóór en ná de training (zie docs/screens.md).
$router->get('/api/athlete/today', [AthleteTodayController::class, 'today']);
$router->post('/api/trainings/:id/signout', [AthleteTodayController::class, 'signoff']);
$router->delete('/api/trainings/:id/signout', [AthleteTodayController::class, 'undoSignoff']);
$router->get('/api/athlete/trainings', [AthleteTrainingController::class, 'index']);
$router->get('/api/athlete/trainings/history', [AthleteTrainingController::class, 'history']);
$router->get('/api/athlete/trainings/feed', [AthleteTrainingController::class, 'feed']);
$router->get('/api/athlete/trainings/:id', [AthleteTrainingController::class, 'show']);
$router->get('/api/athlete/trainings/:id/review', [AthleteTodayController::class, 'completion']);
$router->get('/api/athlete/pending-completions', [AthleteTrainingController::class, 'pendingCompletions']);

$router->post('/api/trainings/:id/competition', [CompetitionController::class, 'complete']);
$router->get('/api/trainings/:id/competition', [CompetitionController::class, 'show']);

$router->get('/api/prs', [PrController::class, 'index']);
$router->get('/api/prs/missing', [PrController::class, 'missing']);
$router->post('/api/prs', [PrController::class, 'create']);

$router->get('/api/athlete/profile', [AthleteProfileController::class, 'show']);
$router->get('/api/athlete/settings', [AthleteProfileController::class, 'getSettings']);
$router->put('/api/athlete/settings', [AthleteProfileController::class, 'updateSettings']);
$router->get('/api/privacy-settings', [AthleteProfileController::class, 'getPrivacySettings']);
$router->put('/api/privacy-settings', [AthleteProfileController::class, 'updatePrivacySettings']);

$router->get('/api/links/requests', [LinksController::class, 'pendingForCoach']);
$router->post('/api/links/:id/accept', [LinksController::class, 'accept']);
$router->post('/api/links/:id/decline', [LinksController::class, 'decline']);

$router->get('/api/coach/profile', [CoachProfileController::class, 'show']);
$router->put('/api/coach/profile', [CoachProfileController::class, 'update']);
$router->post('/api/profile/switch-role', [CoachProfileController::class, 'switchRole']);

$router->get('/api/privacy/my-data', [PrivacyController::class, 'myData']);
$router->post('/api/privacy/export', [PrivacyController::class, 'requestExport']);
$router->post('/api/account/delete', [PrivacyController::class, 'requestDeletion']);

return $router;
