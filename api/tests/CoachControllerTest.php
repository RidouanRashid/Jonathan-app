<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\CoachController;

final class CoachControllerTest extends DatabaseTestCase
{
    public function testSearchRequiresLogin(): void
    {
        $result = $this->capture(static fn () => CoachController::search());

        self::assertSame(401, $result['status']);
    }

    public function testSearchFindsCoachByNameAndClub(): void
    {
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $this->pdo->prepare('UPDATE coach_profiles SET club_name = ?, disciplines = ? WHERE user_id = ?')
            ->execute(['AV Sprint', '100m-400m,400mH', $coachId]);

        $this->loginAs($athleteId);
        $_GET['q'] = 'Mark';

        $result = $this->capture(static fn () => CoachController::search());

        self::assertSame(200, $result['status']);
        self::assertCount(1, $result['body']['coaches']);
        self::assertSame('Mark Koster', $result['body']['coaches'][0]['name']);
        self::assertSame('none', $result['body']['coaches'][0]['linkStatus']);
    }

    public function testSearchShowsPendingStatusForExistingRequest(): void
    {
        $athleteId = $this->createUser('sanne2@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $coachId = $this->createUser('esther@voorbeeld.nl', 'wachtwoord123', 'Esther Visser', isAthlete: false, isCoach: true);
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by) VALUES (?, ?, 'pending', 'athlete')"
        )->execute([$coachId, $athleteId]);

        $this->loginAs($athleteId);
        $_GET['q'] = 'Esther';

        $result = $this->capture(static fn () => CoachController::search());

        self::assertSame('pending', $result['body']['coaches'][0]['linkStatus']);
    }

    public function testByCodeFindsCoach(): void
    {
        $athleteId = $this->createUser('sanne3@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $coachId = $this->createUser('coach@voorbeeld.nl', 'wachtwoord123', 'Coach Test', isAthlete: false, isCoach: true);
        $this->pdo->prepare('UPDATE coach_profiles SET code = ? WHERE user_id = ?')->execute(['ABC123', $coachId]);

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => CoachController::byCode('ABC123'));

        self::assertSame(200, $result['status']);
        self::assertSame($coachId, $result['body']['id']);
    }

    public function testByCodeReturns404ForUnknownCode(): void
    {
        $athleteId = $this->createUser('sanne4@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($athleteId);

        $result = $this->capture(static fn () => CoachController::byCode('ONBEKEND'));

        self::assertSame(404, $result['status']);
    }
}
