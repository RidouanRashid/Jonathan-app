<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\AthleteTrainingController;

final class AthleteTrainingControllerTest extends DatabaseTestCase
{
    private function makeCoach(): int
    {
        return $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
    }

    private function makeAthlete(string $email = 'sanne@voorbeeld.nl'): int
    {
        return $this->createUser($email, 'wachtwoord123', 'Sanne de Vries');
    }

    private function assignTraining(int $coachId, int $athleteId, string $date, string $status = 'gepubliceerd'): int
    {
        $this->pdo->prepare(
            "INSERT INTO trainings (created_by_coach_id, title, training_date, training_time, status)
             VALUES (?, 'Tempo 300m', ?, '17:30', ?)"
        )->execute([$coachId, $date, $status]);
        $trainingId = (int) $this->pdo->lastInsertId();

        $this->pdo->prepare("INSERT INTO training_assignments (training_id, athlete_id, source) VALUES (?, ?, 'individual')")
            ->execute([$trainingId, $athleteId]);

        return $trainingId;
    }

    public function testIndexOnlyShowsOwnAssignedTrainingsForTheWeek(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $otherAthleteId = $this->makeAthlete('esther@voorbeeld.nl');

        $this->assignTraining($coachId, $athleteId, '2026-12-02');
        $this->assignTraining($coachId, $otherAthleteId, '2026-12-03');
        $this->assignTraining($coachId, $athleteId, '2025-01-05');

        $this->loginAs($athleteId);
        $_GET['week'] = '2026-W49';
        $result = $this->capture(static fn () => AthleteTrainingController::index());

        self::assertSame(200, $result['status']);
        self::assertCount(1, $result['body']['trainings']);
        self::assertSame('Tempo 300m', $result['body']['trainings'][0]['title']);
    }

    public function testConceptTrainingsAreHiddenFromTheAthlete(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $this->assignTraining($coachId, $athleteId, '2026-12-02', 'concept');

        $this->loginAs($athleteId);
        $_GET['week'] = '2026-W49';
        $result = $this->capture(static fn () => AthleteTrainingController::index());

        self::assertCount(0, $result['body']['trainings']);
    }

    public function testShowIsForbiddenForUnassignedAthlete(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $otherAthleteId = $this->makeAthlete('esther2@voorbeeld.nl');
        $trainingId = $this->assignTraining($coachId, $athleteId, '2026-12-02');

        $this->loginAs($otherAthleteId);
        $result = $this->capture(static fn () => AthleteTrainingController::show((string) $trainingId));

        self::assertSame(404, $result['status']);
    }

    public function testShowReturnsBlocksAndOwnCompletion(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $trainingId = $this->assignTraining($coachId, $athleteId, '2026-12-02');

        $this->pdo->prepare("INSERT INTO blocks (training_id, title, sort_order) VALUES (?, 'Baanwerk', 0)")->execute([$trainingId]);
        $blockId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO exercises (block_id, name, sort_order) VALUES (?, 'Tempo 4x300m', 0)")->execute([$blockId]);
        $exerciseId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO schema_rows (exercise_id, volume, intensity, rest, sort_order) VALUES (?, '4x300m', 'deels', '4 min', 0)")
            ->execute([$exerciseId]);
        $this->pdo->prepare("INSERT INTO completions (training_id, athlete_id, status, submitted_at) VALUES (?, ?, 'gedaan', NOW())")
            ->execute([$trainingId, $athleteId]);

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => AthleteTrainingController::show((string) $trainingId));

        self::assertSame(200, $result['status']);
        self::assertSame('Tempo 4x300m', $result['body']['blocks'][0]['exercises'][0]['name']);
        self::assertSame('gedaan', $result['body']['completion']['status']);
    }

    public function testShowExposesExpectedEffortForThe51QuickCompleteHint(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $trainingId = $this->assignTraining($coachId, $athleteId, '2026-12-02');
        $this->pdo->prepare('UPDATE trainings SET expected_effort = 7 WHERE id = ?')->execute([$trainingId]);

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => AthleteTrainingController::show((string) $trainingId));

        self::assertSame(7, $result['body']['expectedEffort']);
    }

    public function testIndexReturnsPresencePercentage(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $doneId = $this->assignTraining($coachId, $athleteId, '2026-12-02');
        $this->assignTraining($coachId, $athleteId, '2026-12-04');
        $this->pdo->prepare("INSERT INTO completions (training_id, athlete_id, status, submitted_at) VALUES (?, ?, 'gedaan', NOW())")
            ->execute([$doneId, $athleteId]);

        $this->loginAs($athleteId);
        $_GET['week'] = '2026-W49';
        $result = $this->capture(static fn () => AthleteTrainingController::index());

        self::assertSame(200, $result['status']);
        self::assertSame(2, $result['body']['plannedCount']);
        self::assertSame(1, $result['body']['doneCount']);
        self::assertSame(50, $result['body']['percentage']);
    }

    public function testHistoryExcludesTodayAndRespectsBeforeCursor(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $trainingId = $this->assignTraining($coachId, $athleteId, '2020-01-05');
        $this->assignTraining($coachId, $athleteId, '2020-01-06');

        $chat = $this->pdo->prepare("INSERT INTO chats (type) VALUES ('direct')");
        $chat->execute();
        $chatId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare('INSERT INTO messages (chat_id, sender_id, training_id, body) VALUES (?, ?, ?, ?)')
            ->execute([$chatId, $coachId, $trainingId, 'Hoe ging het?']);

        $this->loginAs($athleteId);
        $_GET['before'] = '2020-01-06';
        $result = $this->capture(static fn () => AthleteTrainingController::history());

        self::assertCount(1, $result['body']['trainings']);
        self::assertSame('2020-01-05', $result['body']['trainings'][0]['date']);
        self::assertSame(1, $result['body']['trainings'][0]['messageCount']);
    }

    public function testFeedIncludesPastAndFutureTrainingsNewestFirst(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $this->assignTraining($coachId, $athleteId, '2020-01-05');
        $this->assignTraining($coachId, $athleteId, '2030-06-15');

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => AthleteTrainingController::feed());

        self::assertCount(2, $result['body']['trainings']);
        self::assertSame('2030-06-15', $result['body']['trainings'][0]['date']);
    }

    public function testPendingCompletionsListsPastPublishedTrainingsWithoutCompletion(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $this->assignTraining($coachId, $athleteId, '2020-01-06');
        $doneId = $this->assignTraining($coachId, $athleteId, '2020-01-07');
        $this->pdo->prepare("INSERT INTO completions (training_id, athlete_id, status, submitted_at) VALUES (?, ?, 'gedaan', NOW())")
            ->execute([$doneId, $athleteId]);

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => AthleteTrainingController::pendingCompletions());

        self::assertCount(1, $result['body']['trainings']);
        self::assertSame('2020-01-06', $result['body']['trainings'][0]['date']);
    }
}
