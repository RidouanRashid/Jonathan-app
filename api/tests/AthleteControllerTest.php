<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\AthleteController;

final class AthleteControllerTest extends DatabaseTestCase
{
    public function testIndexGroupsAthletesAndListsUnassignedAsIndividueel(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $grouped = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $unassigned = $this->createUser('lina@voorbeeld.nl', 'wachtwoord123', 'Lina Moreau');

        $this->pdo->prepare('INSERT INTO `groups` (owner_coach_id, name) VALUES (?, ?)')->execute([$coachId, 'Sprintgroep']);
        $groupId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare('INSERT INTO group_members (group_id, athlete_id) VALUES (?, ?)')->execute([$groupId, $grouped]);

        foreach ([$grouped, $unassigned] as $athleteId) {
            $this->pdo->prepare(
                "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at)
                 VALUES (?, ?, 'accepted', 'athlete', NOW())"
            )->execute([$coachId, $athleteId]);
        }

        $this->loginAs($coachId);
        $result = $this->capture(static fn () => AthleteController::index());

        self::assertSame(200, $result['status']);
        $groupNames = array_column($result['body']['groups'], 'groupName');
        self::assertContains('Sprintgroep', $groupNames);
        self::assertContains('Individueel', $groupNames);
    }

    public function testShowIsForbiddenWithoutAcceptedLink(): void
    {
        $coachId = $this->createUser('mark2@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne2@voorbeeld.nl', 'wachtwoord123', 'Sanne');

        $this->loginAs($coachId);
        $result = $this->capture(static fn () => AthleteController::show((string) $athleteId));

        self::assertSame(403, $result['status']);
    }

    public function testShowReturnsPrsAndRecentTrainings(): void
    {
        $coachId = $this->createUser('mark3@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne3@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at)
             VALUES (?, ?, 'accepted', 'athlete', NOW())"
        )->execute([$coachId, $athleteId]);
        $this->pdo->prepare(
            "INSERT INTO prs (athlete_id, exercise_name, value, achieved_at) VALUES (?, '400m', '55,10', '2026-11-20')"
        )->execute([$athleteId]);

        $this->loginAs($coachId);
        $result = $this->capture(static fn () => AthleteController::show((string) $athleteId));

        self::assertSame(200, $result['status']);
        self::assertSame('55,10', $result['body']['prs'][0]['value']);
    }

    public function testShowReturnsGroupOtherCoachAndPresenceData(): void
    {
        $coachId = $this->createUser('mark4@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $otherCoachId = $this->createUser('esther4@voorbeeld.nl', 'wachtwoord123', 'Esther Visser', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne4@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->pdo->prepare("UPDATE users SET parent_email = 'ouder@voorbeeld.nl' WHERE id = ?")->execute([$athleteId]);
        $this->pdo->prepare("UPDATE coach_profiles SET disciplines = 'Kracht' WHERE user_id = ?")->execute([$otherCoachId]);

        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at)
             VALUES (?, ?, 'accepted', 'athlete', '2025-09-12 10:00:00')"
        )->execute([$coachId, $athleteId]);
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at)
             VALUES (?, ?, 'accepted', 'athlete', NOW())"
        )->execute([$otherCoachId, $athleteId]);

        $groupRes = $this->pdo->prepare("INSERT INTO `groups` (owner_coach_id, name) VALUES (?, 'Sprintgroep')");
        $groupRes->execute([$coachId]);
        $groupId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare('INSERT INTO group_coaches (group_id, coach_id) VALUES (?, ?)')->execute([$groupId, $coachId]);
        $this->pdo->prepare('INSERT INTO group_members (group_id, athlete_id) VALUES (?, ?)')->execute([$groupId, $athleteId]);

        $this->pdo->prepare(
            "INSERT INTO complaints (athlete_id, context, body_location, side, pain_level, kind) VALUES (?, 'na_afloop', 'Enkel', 'links', 6, 'plotseling')"
        )->execute([$athleteId]);

        $this->loginAs($coachId);
        $result = $this->capture(static fn () => AthleteController::show((string) $athleteId));

        self::assertSame(200, $result['status']);
        $body = $result['body'];
        self::assertSame('ouder@voorbeeld.nl', $body['parentEmail']);
        self::assertSame('Sprintgroep', $body['groupName']);
        self::assertSame('Esther Visser', $body['otherCoach']['name']);
        self::assertSame('Kracht', $body['otherCoach']['disciplines']);
        self::assertSame('2025-09-12 10:00:00', $body['linkedSince']);
        self::assertSame(1, $body['complaintsCount']);
    }

    public function testShowComputesProgressChartForMostPracticedExercise(): void
    {
        $coachId = $this->createUser('mark4@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne4@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at)
             VALUES (?, ?, 'accepted', 'athlete', NOW())"
        )->execute([$coachId, $athleteId]);

        foreach (['2026-11-09' => '44,1', '2026-11-16' => '43,8'] as $date => $resultValue) {
            $this->pdo->prepare("INSERT INTO trainings (created_by_coach_id, title, training_date, status) VALUES (?, 'Tempo', ?, 'gepubliceerd')")
                ->execute([$coachId, $date]);
            $trainingId = (int) $this->pdo->lastInsertId();
            $this->pdo->prepare("INSERT INTO blocks (training_id, title, sort_order) VALUES (?, 'Baanwerk', 0)")->execute([$trainingId]);
            $blockId = (int) $this->pdo->lastInsertId();
            $this->pdo->prepare("INSERT INTO exercises (block_id, name, sort_order) VALUES (?, '300m tempo', 0)")->execute([$blockId]);
            $exerciseId = (int) $this->pdo->lastInsertId();
            $this->pdo->prepare("INSERT INTO schema_rows (exercise_id, volume, sort_order) VALUES (?, '4x300m', 0)")->execute([$exerciseId]);
            $schemaRowId = (int) $this->pdo->lastInsertId();
            $this->pdo->prepare("INSERT INTO completions (training_id, athlete_id, status, submitted_at) VALUES (?, ?, 'gedaan', NOW())")
                ->execute([$trainingId, $athleteId]);
            $completionId = (int) $this->pdo->lastInsertId();
            $this->pdo->prepare('INSERT INTO completion_results (completion_id, schema_row_id, result_value) VALUES (?, ?, ?)')
                ->execute([$completionId, $schemaRowId, $resultValue]);
        }

        $this->loginAs($coachId);
        $result = $this->capture(static fn () => AthleteController::show((string) $athleteId));

        self::assertSame(200, $result['status']);
        self::assertSame('300m tempo', $result['body']['progressChart']['exerciseName']);
        self::assertCount(2, $result['body']['progressChart']['weeks']);
        self::assertSame(44.1, $result['body']['progressChart']['weeks'][0]['average']);
        self::assertSame(43.8, $result['body']['progressChart']['weeks'][1]['average']);
    }
}
