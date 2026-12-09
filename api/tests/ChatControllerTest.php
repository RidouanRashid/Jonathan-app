<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\ChatController;
use CoachAtleet\Json;

final class ChatControllerTest extends DatabaseTestCase
{
    public function testSendAndReceiveMessageBetweenCoachAndAthlete(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne');

        $this->loginAs($coachId);
        $with = $this->capture(static fn () => ChatController::withUser((string) $athleteId));
        $chatId = $with['body']['chatId'];

        Json::setTestBody(['body' => 'Hoe ging de training?']);
        $send = $this->capture(static fn () => ChatController::send((string) $chatId));
        self::assertSame(201, $send['status']);

        $this->loginAs($athleteId);
        $messages = $this->capture(static fn () => ChatController::messages((string) $chatId));
        self::assertSame(200, $messages['status']);
        self::assertCount(1, $messages['body']['messages']);
        self::assertSame('Hoe ging de training?', $messages['body']['messages'][0]['body']);
        self::assertFalse($messages['body']['messages'][0]['mine']);
    }

    public function testMessagesIncludeTrainingCardDetailsViaTheAthleteParticipant(): void
    {
        $coachId = $this->createUser('mark4@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne4@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->pdo->prepare("INSERT INTO trainings (created_by_coach_id, title, training_date, status) VALUES (?, 'Tempo 4x300m', '2026-11-26', 'gepubliceerd')")
            ->execute([$coachId]);
        $trainingId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO completions (training_id, athlete_id, status, perceived_effort, submitted_at) VALUES (?, ?, 'deels', 8, NOW())")
            ->execute([$trainingId, $athleteId]);

        $this->loginAs($athleteId);
        $chatId = $this->capture(static fn () => ChatController::withUser((string) $coachId))['body']['chatId'];
        Json::setTestBody(['body' => 'Waarom haalde ik rep 4 niet meer?', 'training_id' => $trainingId]);
        $this->capture(static fn () => ChatController::send((string) $chatId));

        $messages = $this->capture(static fn () => ChatController::messages((string) $chatId));
        $message = $messages['body']['messages'][0];

        self::assertSame('Tempo 4x300m', $message['trainingTitle']);
        self::assertSame('deels', $message['completionStatus']);
        self::assertSame(8, $message['perceivedEffort']);
    }

    public function testMessagesForbiddenForNonParticipant(): void
    {
        $coachId = $this->createUser('mark2@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne2@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $outsiderId = $this->createUser('milan@voorbeeld.nl', 'wachtwoord123', 'Milan');

        $this->loginAs($coachId);
        $chatId = $this->capture(static fn () => ChatController::withUser((string) $athleteId))['body']['chatId'];

        $this->loginAs($outsiderId);
        $result = $this->capture(static fn () => ChatController::messages((string) $chatId));

        self::assertSame(403, $result['status']);
    }

    public function testGroupMessageFansOutToEachMembersOwnChat(): void
    {
        $coachId = $this->createUser('mark3@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athlete1 = $this->createUser('sanne3@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $athlete2 = $this->createUser('milan2@voorbeeld.nl', 'wachtwoord123', 'Milan');
        $this->pdo->prepare('INSERT INTO `groups` (owner_coach_id, name) VALUES (?, ?)')->execute([$coachId, 'Sprintgroep']);
        $groupId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare('INSERT INTO group_members (group_id, athlete_id) VALUES (?, ?), (?, ?)')
            ->execute([$groupId, $athlete1, $groupId, $athlete2]);

        $this->loginAs($coachId);
        Json::setTestBody(['body' => 'Morgen verzamelen bij de ingang.']);
        $result = $this->capture(static fn () => ChatController::sendToGroup((string) $groupId));

        self::assertSame(201, $result['status']);
        self::assertSame(2, $result['body']['sentTo']);

        // Geen gedeelde groepschat: elke atleet heeft zijn eigen 1-op-1 chat met dezelfde tekst.
        $chats = $this->pdo->query('SELECT COUNT(*) FROM chats')->fetchColumn();
        self::assertSame('2', (string) $chats);

        $this->loginAs($athlete1);
        $chatId = $this->capture(static fn () => ChatController::withUser((string) $coachId))['body']['chatId'];
        $messages = $this->capture(static fn () => ChatController::messages((string) $chatId));
        self::assertSame('Morgen verzamelen bij de ingang.', $messages['body']['messages'][0]['body']);
    }

    public function testReportRecordsChatReport(): void
    {
        $coachId = $this->createUser('mark5@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne5@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->pdo->prepare('UPDATE coach_profiles SET club_name = ? WHERE user_id = ?')->execute(['AV Sprint', $coachId]);

        $this->loginAs($athleteId);
        $chatId = $this->capture(static fn () => ChatController::withUser((string) $coachId))['body']['chatId'];

        $messagesBefore = $this->capture(static fn () => ChatController::messages((string) $chatId));
        self::assertSame('AV Sprint', $messagesBefore['body']['clubName']);
        self::assertFalse($messagesBefore['body']['blocked']);

        $result = $this->capture(static fn () => ChatController::report((string) $chatId));
        self::assertSame(201, $result['status']);

        $stmt = $this->pdo->prepare('SELECT reporter_id, reported_user_id FROM chat_reports WHERE chat_id = ?');
        $stmt->execute([$chatId]);
        $report = $stmt->fetch();
        self::assertSame($athleteId, (int) $report['reporter_id']);
        self::assertSame($coachId, (int) $report['reported_user_id']);
    }

    public function testBlockPreventsFurtherMessagesInBothDirections(): void
    {
        $coachId = $this->createUser('mark6@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne6@voorbeeld.nl', 'wachtwoord123', 'Sanne');

        $this->loginAs($athleteId);
        $chatId = $this->capture(static fn () => ChatController::withUser((string) $coachId))['body']['chatId'];

        $blockResult = $this->capture(static fn () => ChatController::block((string) $chatId));
        self::assertSame(201, $blockResult['status']);

        Json::setTestBody(['body' => 'Nog een bericht?']);
        $sendByBlocker = $this->capture(static fn () => ChatController::send((string) $chatId));
        self::assertSame(403, $sendByBlocker['status']);
        self::assertSame('blocked', $sendByBlocker['body']['error']);

        $this->loginAs($coachId);
        Json::setTestBody(['body' => 'Hallo nog daar?']);
        $sendByBlocked = $this->capture(static fn () => ChatController::send((string) $chatId));
        self::assertSame(403, $sendByBlocked['status']);

        $messages = $this->capture(static fn () => ChatController::messages((string) $chatId));
        self::assertTrue($messages['body']['blocked']);
    }
}
