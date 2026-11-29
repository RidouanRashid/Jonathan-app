<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\PushController;
use CoachAtleet\Json;

final class PushControllerTest extends DatabaseTestCase
{
    public function testSubscribeStoresSubscription(): void
    {
        $userId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($userId);

        Json::setTestBody([
            'endpoint' => 'https://fcm.googleapis.com/fcm/send/abc123',
            'keys' => ['p256dh' => 'public-key', 'auth' => 'auth-secret'],
        ]);
        $result = $this->capture(static fn () => PushController::subscribe());

        self::assertSame(201, $result['status']);
        $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM push_subscriptions WHERE user_id = ?');
        $stmt->execute([$userId]);
        self::assertSame('1', (string) $stmt->fetchColumn());
    }

    public function testSubscribeRejectsEmptyEndpoint(): void
    {
        $userId = $this->createUser('sanne2@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($userId);

        Json::setTestBody(['endpoint' => '', 'keys' => []]);
        $result = $this->capture(static fn () => PushController::subscribe());

        self::assertSame(422, $result['status']);
    }

    public function testSubscribeRequiresLogin(): void
    {
        Json::setTestBody(['endpoint' => 'https://example.com', 'keys' => []]);
        $result = $this->capture(static fn () => PushController::subscribe());

        self::assertSame(401, $result['status']);
    }
}
