<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\PrivacyController;
use CoachAtleet\Json;

final class PrivacyControllerTest extends DatabaseTestCase
{
    public function testDeletionRequiresExactConfirmationWord(): void
    {
        $userId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $this->loginAs($userId);

        Json::setTestBody(['confirmation' => 'verwijder']);
        $wrong = $this->capture(static fn () => PrivacyController::requestDeletion());
        self::assertSame(422, $wrong['status']);

        $this->loginAs($userId);
        Json::setTestBody(['confirmation' => 'VERWIJDER']);
        $result = $this->capture(static fn () => PrivacyController::requestDeletion());
        self::assertSame(200, $result['status']);

        $row = $this->pdo->prepare('SELECT deletion_requested_at, scheduled_purge_at FROM users WHERE id = ?');
        $row->execute([$userId]);
        $data = $row->fetch();
        self::assertNotNull($data['deletion_requested_at']);
        self::assertNotNull($data['scheduled_purge_at']);
    }

    public function testMyDataRequiresLogin(): void
    {
        $result = $this->capture(static fn () => PrivacyController::myData());
        self::assertSame(401, $result['status']);
    }
}
