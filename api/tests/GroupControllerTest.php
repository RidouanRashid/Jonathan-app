<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\GroupController;
use CoachAtleet\Json;

final class GroupControllerTest extends DatabaseTestCase
{
    public function testCreateAndListGroup(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $this->loginAs($coachId);

        Json::setTestBody(['name' => 'Sprintgroep', 'discipline' => '100m-400m']);
        $create = $this->capture(static fn () => GroupController::create());
        self::assertSame(201, $create['status']);

        $list = $this->capture(static fn () => GroupController::index());
        self::assertSame(200, $list['status']);
        self::assertSame('Sprintgroep', $list['body']['groups'][0]['name']);
    }

    public function testShowIsForbiddenForOtherCoach(): void
    {
        $coachId = $this->createUser('mark2@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $otherCoachId = $this->createUser('esther@voorbeeld.nl', 'wachtwoord123', 'Esther', isAthlete: false, isCoach: true);
        $this->pdo->prepare('INSERT INTO `groups` (owner_coach_id, name) VALUES (?, ?)')->execute([$coachId, 'Sprintgroep']);
        $groupId = (int) $this->pdo->lastInsertId();

        $this->loginAs($otherCoachId);
        $result = $this->capture(static fn () => GroupController::show((string) $groupId));

        self::assertSame(403, $result['status']);
    }

    public function testJoinLinkIsStableAndJoinByCodeAddsAthleteAndAcceptsLink(): void
    {
        $coachId = $this->createUser('mark3@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $this->pdo->prepare('UPDATE coach_profiles SET code = ? WHERE user_id = ?')->execute(['MK-1234', $coachId]);
        $this->pdo->prepare('INSERT INTO `groups` (owner_coach_id, name) VALUES (?, ?)')->execute([$coachId, 'Sprintgroep']);
        $groupId = (int) $this->pdo->lastInsertId();

        $this->loginAs($coachId);
        $first = $this->capture(static fn () => GroupController::joinLink((string) $groupId));
        $second = $this->capture(static fn () => GroupController::joinLink((string) $groupId));
        self::assertSame($first['body']['code'], $second['body']['code']);

        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->loginAs($athleteId);
        Json::setTestBody(['code' => $first['body']['code']]);
        $join = $this->capture(static fn () => GroupController::joinByCode());

        self::assertSame(201, $join['status']);
        self::assertSame($groupId, $join['body']['groupId']);

        $member = $this->pdo->prepare('SELECT 1 FROM group_members WHERE group_id = ? AND athlete_id = ?');
        $member->execute([$groupId, $athleteId]);
        self::assertNotFalse($member->fetch());

        $link = $this->pdo->prepare("SELECT status FROM coach_athlete_links WHERE coach_id = ? AND athlete_id = ?");
        $link->execute([$coachId, $athleteId]);
        self::assertSame('accepted', $link->fetchColumn());
    }

    public function testJoinByCodeWithUnknownCodeFails(): void
    {
        $athleteId = $this->createUser('sanne2@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($athleteId);

        Json::setTestBody(['code' => 'ONBEKEND']);
        $result = $this->capture(static fn () => GroupController::joinByCode());

        self::assertSame(404, $result['status']);
    }
}
