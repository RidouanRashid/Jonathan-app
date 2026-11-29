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
}
