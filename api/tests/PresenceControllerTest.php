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

    public function testGroupIdFiltersToGroupMembersOnly(): void
    {
        $coachId = $this->createUser('mark3@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $inGroupId = $this->createUser('sanne3@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $soloId = $this->createUser('milan3@voorbeeld.nl', 'wachtwoord123', 'Milan Jansen');
        foreach ([$inGroupId, $soloId] as $athleteId) {
            $this->pdo->prepare(
                "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at)
                 VALUES (?, ?, 'accepted', 'athlete', NOW())"
            )->execute([$coachId, $athleteId]);
        }
        $this->pdo->prepare("INSERT INTO `groups` (owner_coach_id, name) VALUES (?, 'Sprintgroep')")->execute([$coachId]);
        $groupId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare('INSERT INTO group_members (group_id, athlete_id) VALUES (?, ?)')->execute([$groupId, $inGroupId]);

        $this->loginAs($coachId);
        $_GET['group_id'] = (string) $groupId;
        $grouped = $this->capture(static fn () => PresenceController::show());
        self::assertCount(1, $grouped['body']['athletes']);
        self::assertSame('Sanne de Vries', $grouped['body']['athletes'][0]['athleteName']);

        $_GET['group_id'] = '0';
        $solo = $this->capture(static fn () => PresenceController::show());
        self::assertCount(1, $solo['body']['athletes']);
        self::assertSame('Milan Jansen', $solo['body']['athletes'][0]['athleteName']);
        unset($_GET['group_id']);
    }
}
