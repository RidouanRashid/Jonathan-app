<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\CoachProfileController;
use CoachAtleet\Json;

final class CoachProfileControllerTest extends DatabaseTestCase
{
    public function testShowReturnsCodeAndFixedDisciplineList(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $this->loginAs($coachId);

        $result = $this->capture(static fn () => CoachProfileController::show());

        self::assertSame(200, $result['status']);
        self::assertNotEmpty($result['body']['code']);
        self::assertContains('Sprint', $result['body']['availableDisciplines']);
    }

    public function testUpdateOnlyStoresKnownDisciplinesAndPreservesOthers(): void
    {
        $coachId = $this->createUser('mark2@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $this->loginAs($coachId);

        Json::setTestBody(['disciplines' => ['Sprint', 'Niet-bestaand', 'Horden'], 'visibility' => 'eigen_club']);
        $update = $this->capture(static fn () => CoachProfileController::update());
        self::assertSame(200, $update['status']);

        $show = $this->capture(static fn () => CoachProfileController::show());
        self::assertSame(['Sprint', 'Horden'], $show['body']['disciplines']);

        // Alleen complaint_alerts bijwerken mag daily_summary niet resetten.
        Json::setTestBody(['complaint_alerts' => false]);
        $this->capture(static fn () => CoachProfileController::update());
        $after = $this->capture(static fn () => CoachProfileController::show());
        self::assertFalse($after['body']['notifications']['complaintAlerts']);
        self::assertTrue($after['body']['notifications']['dailySummary']);
    }

    public function testSwitchRoleRejectsRoleTheAccountDoesNotHave(): void
    {
        $coachId = $this->createUser('mark3@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $this->loginAs($coachId);

        Json::setTestBody(['role' => 'athlete']);
        $result = $this->capture(static fn () => CoachProfileController::switchRole());

        self::assertSame(422, $result['status']);
        self::assertSame('role_not_available', $result['body']['error']);
    }
}
