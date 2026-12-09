<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\LinksController;
use CoachAtleet\Json;

final class LinksControllerTest extends DatabaseTestCase
{
    public function testRequestCreatesPendingLink(): void
    {
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $this->loginAs($athleteId);

        Json::setTestBody(['coach_id' => $coachId]);
        $result = $this->capture(static fn () => LinksController::request());

        self::assertSame(201, $result['status']);
        $stmt = $this->pdo->prepare('SELECT status FROM coach_athlete_links WHERE coach_id = ? AND athlete_id = ?');
        $stmt->execute([$coachId, $athleteId]);
        self::assertSame('pending', $stmt->fetchColumn());
    }

    public function testRequestFailsForUnknownCoach(): void
    {
        $athleteId = $this->createUser('sanne2@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($athleteId);

        Json::setTestBody(['coach_id' => 999999]);
        $result = $this->capture(static fn () => LinksController::request());

        self::assertSame(404, $result['status']);
        self::assertSame('coach_not_found', $result['body']['error']);
    }

    public function testRequestFailsWhenAlreadyLinked(): void
    {
        $athleteId = $this->createUser('sanne3@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $coachId = $this->createUser('mark2@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by) VALUES (?, ?, 'pending', 'athlete')"
        )->execute([$coachId, $athleteId]);
        $this->loginAs($athleteId);

        Json::setTestBody(['coach_id' => $coachId]);
        $result = $this->capture(static fn () => LinksController::request());

        self::assertSame(409, $result['status']);
    }

    public function testCancelByOwningAthleteSucceeds(): void
    {
        $athleteId = $this->createUser('sanne4@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $coachId = $this->createUser('mark3@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by) VALUES (?, ?, 'pending', 'athlete')"
        )->execute([$coachId, $athleteId]);
        $linkId = (int) $this->pdo->lastInsertId();

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => LinksController::cancel((string) $linkId));

        self::assertSame(200, $result['status']);
    }

    public function testCancelByDifferentAthleteIsForbidden(): void
    {
        $athleteId = $this->createUser('sanne5@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $otherAthleteId = $this->createUser('milan@voorbeeld.nl', 'wachtwoord123', 'Milan');
        $coachId = $this->createUser('mark4@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by) VALUES (?, ?, 'pending', 'athlete')"
        )->execute([$coachId, $athleteId]);
        $linkId = (int) $this->pdo->lastInsertId();

        $this->loginAs($otherAthleteId);
        $result = $this->capture(static fn () => LinksController::cancel((string) $linkId));

        self::assertSame(403, $result['status']);
    }

    public function testCancelUnknownLinkReturns404(): void
    {
        $athleteId = $this->createUser('sanne6@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($athleteId);

        $result = $this->capture(static fn () => LinksController::cancel('999999'));

        self::assertSame(404, $result['status']);
    }

    public function testUnlinkRemovesAcceptedLinkAndClosesChat(): void
    {
        $athleteId = $this->createUser('sanne7@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $coachId = $this->createUser('mark5@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at) VALUES (?, ?, 'accepted', 'athlete', NOW())"
        )->execute([$coachId, $athleteId]);

        $this->pdo->prepare("INSERT INTO chats (type) VALUES ('direct')")->execute();
        $chatId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare('INSERT INTO chat_participants (chat_id, user_id) VALUES (?, ?), (?, ?)')
            ->execute([$chatId, $athleteId, $chatId, $coachId]);

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => LinksController::unlink((string) $coachId));

        self::assertSame(200, $result['status']);

        $link = $this->pdo->prepare('SELECT id FROM coach_athlete_links WHERE coach_id = ? AND athlete_id = ?');
        $link->execute([$coachId, $athleteId]);
        self::assertFalse($link->fetch());

        $participants = $this->pdo->prepare('SELECT COUNT(*) FROM chat_participants WHERE chat_id = ?');
        $participants->execute([$chatId]);
        self::assertSame(0, (int) $participants->fetchColumn());
    }

    public function testUnlinkUnknownCoachReturns404(): void
    {
        $athleteId = $this->createUser('sanne8@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($athleteId);

        $result = $this->capture(static fn () => LinksController::unlink('999999'));

        self::assertSame(404, $result['status']);
    }
}
