<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\ComplaintController;

final class ComplaintControllerTest extends DatabaseTestCase
{
    public function testShowRequiresAcceptedLink(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->pdo->prepare(
            "INSERT INTO complaints (athlete_id, context, body_location, side, pain_level, onset)
             VALUES (?, 'na_afloop', 'Enkel', 'links', 6, 'plotseling')"
        )->execute([$athleteId]);
        $complaintId = (int) $this->pdo->lastInsertId();

        $this->loginAs($coachId);
        $noLink = $this->capture(static fn () => ComplaintController::show((string) $complaintId));
        self::assertSame(404, $noLink['status']);

        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at)
             VALUES (?, ?, 'accepted', 'athlete', NOW())"
        )->execute([$coachId, $athleteId]);

        $result = $this->capture(static fn () => ComplaintController::show((string) $complaintId));
        self::assertSame(200, $result['status']);
        self::assertSame('Sanne de Vries', $result['body']['athleteName']);
        self::assertSame('links', $result['body']['side']);
    }
}
