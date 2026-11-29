<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\LinksController;
use CoachAtleet\Json;

final class LinksCoachSideTest extends DatabaseTestCase
{
    public function testAcceptAddsToGroupAndDeclineMarksDeclined(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athlete1 = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $athlete2 = $this->createUser('milan@voorbeeld.nl', 'wachtwoord123', 'Milan');
        $this->pdo->prepare('INSERT INTO `groups` (owner_coach_id, name) VALUES (?, ?)')->execute([$coachId, 'Sprintgroep']);
        $groupId = (int) $this->pdo->lastInsertId();

        $this->pdo->prepare("INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by) VALUES (?, ?, 'pending', 'athlete')")
            ->execute([$coachId, $athlete1]);
        $link1 = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by) VALUES (?, ?, 'pending', 'athlete')")
            ->execute([$coachId, $athlete2]);
        $link2 = (int) $this->pdo->lastInsertId();

        $this->loginAs($coachId);

        $pending = $this->capture(static fn () => LinksController::pendingForCoach());
        self::assertCount(2, $pending['body']['requests']);

        Json::setTestBody(['group_id' => $groupId]);
        $accept = $this->capture(static fn () => LinksController::accept((string) $link1));
        self::assertSame(200, $accept['status']);

        $member = $this->pdo->prepare('SELECT 1 FROM group_members WHERE group_id = ? AND athlete_id = ?');
        $member->execute([$groupId, $athlete1]);
        self::assertNotFalse($member->fetch());

        $decline = $this->capture(static fn () => LinksController::decline((string) $link2));
        self::assertSame(200, $decline['status']);

        $status = $this->pdo->prepare('SELECT status FROM coach_athlete_links WHERE id = ?');
        $status->execute([$link2]);
        self::assertSame('declined', $status->fetchColumn());
    }

    public function testAcceptForOtherCoachesRequestIs404(): void
    {
        $coachId = $this->createUser('mark2@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $otherCoachId = $this->createUser('esther@voorbeeld.nl', 'wachtwoord123', 'Esther', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne2@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->pdo->prepare("INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by) VALUES (?, ?, 'pending', 'athlete')")
            ->execute([$coachId, $athleteId]);
        $linkId = (int) $this->pdo->lastInsertId();

        $this->loginAs($otherCoachId);
        $result = $this->capture(static fn () => LinksController::accept((string) $linkId));

        self::assertSame(404, $result['status']);
    }
}
