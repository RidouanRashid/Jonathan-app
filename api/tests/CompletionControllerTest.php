<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\CompletionController;

final class CompletionControllerTest extends DatabaseTestCase
{
    private function seedCompletion(int $coachId, int $athleteId, string $status = 'gedaan'): int
    {
        $this->pdo->prepare(
            "INSERT INTO trainings (created_by_coach_id, title, training_date, status) VALUES (?, 'Tempo', '2026-12-02', 'gepubliceerd')"
        )->execute([$coachId]);
        $trainingId = (int) $this->pdo->lastInsertId();

        $this->pdo->prepare(
            "INSERT INTO completions (training_id, athlete_id, status, perceived_effort, submitted_at) VALUES (?, ?, ?, 7, NOW())"
        )->execute([$trainingId, $athleteId, $status]);

        return (int) $this->pdo->lastInsertId();
    }

    public function testIndexListsOwnCompletionsOnly(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $otherCoachId = $this->createUser('esther@voorbeeld.nl', 'wachtwoord123', 'Esther', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');

        $this->seedCompletion($coachId, $athleteId);
        $this->seedCompletion($otherCoachId, $athleteId);

        $this->loginAs($coachId);
        $result = $this->capture(static fn () => CompletionController::index());

        self::assertSame(200, $result['status']);
        self::assertCount(1, $result['body']['completions']);
        self::assertSame('Sanne de Vries', $result['body']['completions'][0]['athleteName']);
    }

    public function testIndexFiltersByNietIngevuld(): void
    {
        $coachId = $this->createUser('mark2@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne2@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->seedCompletion($coachId, $athleteId, 'gedaan');
        $this->seedCompletion($coachId, $athleteId, 'niet_ingevuld');

        $this->loginAs($coachId);
        $_GET['filter'] = 'niet_ingevuld';
        $result = $this->capture(static fn () => CompletionController::index());

        self::assertCount(1, $result['body']['completions']);
        self::assertSame('niet_ingevuld', $result['body']['completions'][0]['status']);
    }

    public function testShowMarksAcknowledgedAndReturnsResults(): void
    {
        $coachId = $this->createUser('mark3@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne3@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $completionId = $this->seedCompletion($coachId, $athleteId);

        $this->loginAs($coachId);
        $result = $this->capture(static fn () => CompletionController::show((string) $completionId));

        self::assertSame(200, $result['status']);
        self::assertSame('Sanne de Vries', $result['body']['athleteName']);

        $ack = $this->pdo->prepare('SELECT acknowledged_at FROM completions WHERE id = ?');
        $ack->execute([$completionId]);
        self::assertNotNull($ack->fetchColumn());
    }

    public function testShowForOtherCoachesCompletionIs404(): void
    {
        $coachId = $this->createUser('mark4@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $otherCoachId = $this->createUser('esther2@voorbeeld.nl', 'wachtwoord123', 'Esther', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne4@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $completionId = $this->seedCompletion($coachId, $athleteId);

        $this->loginAs($otherCoachId);
        $result = $this->capture(static fn () => CompletionController::show((string) $completionId));

        self::assertSame(404, $result['status']);
    }
}
