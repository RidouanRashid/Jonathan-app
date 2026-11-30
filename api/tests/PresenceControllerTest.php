<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\PresenceController;

final class PresenceControllerTest extends DatabaseTestCase
{
    public function testFormulaMatchesGedaanPlusDeelsOverGeplandMinAfgemeld(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at)
             VALUES (?, ?, 'accepted', 'athlete', NOW())"
        )->execute([$coachId, $athleteId]);

        // 4 gepland: gedaan, deels, afgemeld, niet_gedaan -> (1+1)/(4-1) = 2/3 = 67%.
        foreach (['gedaan', 'deels', 'afgemeld', 'niet_gedaan'] as $i => $status) {
            $this->pdo->prepare(
                "INSERT INTO trainings (created_by_coach_id, title, training_date, status)
                 VALUES (?, 'Training', CURDATE(), 'gepubliceerd')"
            )->execute([$coachId]);
            $trainingId = (int) $this->pdo->lastInsertId();
            $this->pdo->prepare(
                'INSERT INTO completions (training_id, athlete_id, status) VALUES (?, ?, ?)'
            )->execute([$trainingId, $athleteId, $status]);
        }

        $this->loginAs($coachId);
        $result = $this->capture(static fn () => PresenceController::show());

        self::assertSame(200, $result['status']);
        self::assertSame(67, $result['body']['athletes'][0]['percentage']);
        self::assertSame(1, $result['body']['totalAfgemeld']);
        self::assertSame(0, $result['body']['totalNietIngevuld']);
    }

    public function testExportCsvListsEachAthleteOnOwnRow(): void
    {
        $coachId = $this->createUser('mark2@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne2@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at)
             VALUES (?, ?, 'accepted', 'athlete', NOW())"
        )->execute([$coachId, $athleteId]);
        $this->pdo->prepare(
            "INSERT INTO trainings (created_by_coach_id, title, training_date, status) VALUES (?, 'Training', CURDATE(), 'gepubliceerd')"
        )->execute([$coachId]);
        $trainingId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare('INSERT INTO completions (training_id, athlete_id, status) VALUES (?, ?, ?)')->execute([$trainingId, $athleteId, 'gedaan']);

        $this->loginAs($coachId);
        ob_start();
        PresenceController::exportCsv();
        $csv = (string) ob_get_clean();

        self::assertStringContainsString('Naam;Gedaan;Deels', $csv);
        self::assertStringContainsString('"Sanne de Vries";1;0;0;0;0;0;100', $csv);
    }
}
