<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Response;

final class PushController
{
    public static function subscribe(): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }
        $input = Json::body();

        $endpoint = trim((string) ($input['endpoint'] ?? ''));
        $keys = $input['keys'] ?? [];

        if ($endpoint === '') {
            Response::error('invalid_endpoint', 422);
            return;
        }

        $pdo = Database::connection();
        $pdo->prepare(
            'INSERT INTO push_subscriptions (user_id, endpoint, public_key, auth_token) VALUES (?, ?, ?, ?)'
        )->execute([
            $userId,
            $endpoint,
            (string) ($keys['p256dh'] ?? ''),
            (string) ($keys['auth'] ?? ''),
        ]);

        Response::json(['status' => 'ok'], 201);
    }
}
