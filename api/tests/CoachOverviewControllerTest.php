<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\CoachOverviewController;

final class CoachOverviewControllerTest extends DatabaseTestCase
{
    public function testRequiresLogin(): void
    {
        $result = $this->capture(static fn () => CoachOverviewController::show());
        self::assertSame(401, $result['status']);
    }

    public function testShowsPendingComplaintsAndTodayTrainings(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at)
             VALUES (?, ?, 'accepted', 'athlete', NOW())"
        )->execute([$coachId, $athleteId]);
        $this->pdo->prepare(
            "INSERT INTO complaints (athlete_id, context, body_location, side, pain_level, onset)
             VALUES (?, 'na_afloop', 'Enkel', 'links', 6, 'plotseling')"
        )->execute([$athleteId]);
        $this->pdo->prepare(
            "INSERT INTO trainings (created_by_coach_id, title, training_date, training_time, status)
             VALUES (?, 'Tempo 300m + kracht', CURDATE(), '17:30:00', 'gepubliceerd')"
        )->execute([$coachId]);

        $this->loginAs($coachId);
        $result = $this->capture(static fn () => CoachOverviewController::show());

        self::assertSame(200, $result['status']);
        self::assertSame('Mark Koster', $result['body']['coachName']);
        self::assertCount(1, $result['body']['actionNeeded']['complaints']);
        self::assertSame('Sanne de Vries', $result['body']['actionNeeded']['complaints'][0]['athleteName']);
        self::assertCount(1, $result['body']['todayTrainings']);
        self::assertSame('Tempo 300m + kracht', $result['body']['todayTrainings'][0]['title']);
    }
}
