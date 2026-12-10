<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\CompletionController;
use CoachAtleet\Json;

final class CompletionControllerTest extends DatabaseTestCase
{
    public function testCreateUpsertsOnResubmit(): void
    {
        $coachId = $this->createUser('mark6@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne7@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->pdo->prepare("INSERT INTO trainings (created_by_coach_id, title, training_date, status) VALUES (?, 'Tempo', ?, 'gepubliceerd')")
            ->execute([$coachId, date('Y-m-d')]);
        $trainingId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO training_assignments (training_id, athlete_id, source) VALUES (?, ?, 'individual')")
            ->execute([$trainingId, $athleteId]);

        $this->loginAs($athleteId);
        Json::setTestBody(['training_id' => $trainingId, 'status' => 'gedaan', 'perceived_effort' => 7]);
        $first = $this->capture(static fn () => CompletionController::create());
        self::assertSame(201, $first['status']);

        Json::setTestBody(['training_id' => $trainingId, 'status' => 'deels', 'perceived_effort' => 6, 'note' => 'Kuit voelde strak']);
        $second = $this->capture(static fn () => CompletionController::create());
        self::assertSame(201, $second['status']);
        self::assertSame($first['body']['id'], $second['body']['id']);

        $row = $this->pdo->prepare('SELECT status, note FROM completions WHERE id = ?');
        $row->execute([$second['body']['id']]);
        $completion = $row->fetch();
        self::assertSame('deels', $completion['status']);
        self::assertSame('Kuit voelde strak', $completion['note']);
    }

    public function testCreateRejectsUnassignedTraining(): void
    {
        $coachId = $this->createUser('mark7@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne8@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->pdo->prepare("INSERT INTO trainings (created_by_coach_id, title, training_date, status) VALUES (?, 'Tempo', ?, 'gepubliceerd')")
            ->execute([$coachId, date('Y-m-d')]);
        $trainingId = (int) $this->pdo->lastInsertId();

        $this->loginAs($athleteId);
        Json::setTestBody(['training_id' => $trainingId, 'status' => 'gedaan']);
        $result = $this->capture(static fn () => CompletionController::create());

        self::assertSame(404, $result['status']);
    }

    public function testUpdateChangesOwnCompletionOnly(): void
    {
        $coachId = $this->createUser('mark8@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne9@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $completionId = $this->seedCompletion($coachId, $athleteId, 'gedaan');

        $this->loginAs($athleteId);
        Json::setTestBody(['status' => 'deels']);
        $result = $this->capture(static fn () => CompletionController::update((string) $completionId));
        self::assertSame(200, $result['status']);

        $row = $this->pdo->prepare('SELECT status FROM completions WHERE id = ?');
        $row->execute([$completionId]);
        self::assertSame('deels', $row->fetchColumn());
    }

    public function testUpdateForbiddenForOtherAthlete(): void
    {
        $coachId = $this->createUser('mark9@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne10@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $otherAthleteId = $this->createUser('esther3@voorbeeld.nl', 'wachtwoord123', 'Esther');
        $completionId = $this->seedCompletion($coachId, $athleteId, 'gedaan');

        $this->loginAs($otherAthleteId);
        Json::setTestBody(['status' => 'deels']);
        $result = $this->capture(static fn () => CompletionController::update((string) $completionId));

        self::assertSame(404, $result['status']);
    }

    public function testUpdateRejectedAfter24HourEditWindow(): void
    {
        $coachId = $this->createUser('mark11@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne11@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->pdo->prepare("INSERT INTO trainings (created_by_coach_id, title, training_date, status) VALUES (?, 'Tempo', '2020-01-01', 'gepubliceerd')")
            ->execute([$coachId]);
        $trainingId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO completions (training_id, athlete_id, status, submitted_at) VALUES (?, ?, 'gedaan', NOW())")
            ->execute([$trainingId, $athleteId]);
        $completionId = (int) $this->pdo->lastInsertId();

        $this->loginAs($athleteId);
        Json::setTestBody(['status' => 'deels']);
        $result = $this->capture(static fn () => CompletionController::update((string) $completionId));

        self::assertSame(409, $result['status']);
    }

    // Datum moet altijd "vandaag" zijn, niet een hardcoded kalenderdatum: CompletionController::
    // update() wijst wijzigingen af buiten het 24-uurs-bewerkvenster (zie self::STATUSES-check
    // eronder), dus een vaste datum in het verleden breekt deze fixture vanzelf zodra de
    // kalender 'm voorbijstreeft — precies wat hier gebeurde (`2026-12-02` was ooit "morgen",
    // werd onopgemerkt "8 dagen geleden" en liet `testUpdateChangesOwnCompletionOnly` falen).
    private function seedCompletion(int $coachId, int $athleteId, string $status = 'gedaan'): int
    {
        $this->pdo->prepare(
            "INSERT INTO trainings (created_by_coach_id, title, training_date, status) VALUES (?, 'Tempo', ?, 'gepubliceerd')"
        )->execute([$coachId, date('Y-m-d')]);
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
