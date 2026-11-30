<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\TrainingController;
use CoachAtleet\Json;

final class CopyWeekTest extends DatabaseTestCase
{
    public function testCopiesTrainingToSameWeekdayInTargetWeeksAsConcept(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $this->loginAs($coachId);

        // Woensdag van ISO-week 2026-W49 is 2026-12-02.
        Json::setTestBody(['title' => 'Tempo 300m', 'date' => '2026-12-02', 'time' => '17:30', 'location' => 'Baan']);
        $trainingId = $this->capture(static fn () => TrainingController::create())['body']['id'];
        Json::setTestBody(['title' => 'Tempo']);
        $blockId = $this->capture(static fn () => TrainingController::createBlock((string) $trainingId))['body']['id'];
        Json::setTestBody(['name' => '300m', 'series_mode' => 'gelijk', 'sets' => 4, 'reps' => '1', 'intensity_type' => 'time', 'intensity_value' => '42-43s', 'rest' => '5:00']);
        $this->capture(static fn () => TrainingController::createExercise((string) $blockId));
        // Publiceren zodat status niet toevallig al 'concept' is (de kopie moet ÓÓK concept zijn).
        Json::setTestBody([]);
        $this->capture(static fn () => TrainingController::publish((string) $trainingId));

        Json::setTestBody([
            'from_week' => '2026-W49',
            'to_weeks' => ['2026-W50', '2026-W51'],
            'copy_times_location' => true,
            'copy_notes' => false,
        ]);
        $result = $this->capture(static fn () => TrainingController::copyWeek());

        self::assertSame(200, $result['status']);
        self::assertSame(2, $result['body']['trainingsCopied']);

        $copies = $this->pdo->query(
            "SELECT training_date, training_time, location, status FROM trainings WHERE title = 'Tempo 300m' AND id != {$trainingId} ORDER BY training_date"
        )->fetchAll();

        self::assertCount(2, $copies);
        // Zelfde weekdag (woensdag) een week later: 2026-12-09, en nog een week later: 2026-12-16.
        self::assertSame('2026-12-09', $copies[0]['training_date']);
        self::assertSame('2026-12-16', $copies[1]['training_date']);
        self::assertSame('17:30:00', $copies[0]['training_time']);
        self::assertSame('Baan', $copies[0]['location']);
        self::assertSame('concept', $copies[0]['status']);

        // Blok en oefening zijn meegekopieerd.
        $blockCount = $this->pdo->query(
            "SELECT COUNT(*) FROM blocks b JOIN trainings t ON t.id = b.training_id WHERE t.training_date = '2026-12-09'"
        )->fetchColumn();
        self::assertSame('1', (string) $blockCount);
    }

    public function testSkipsTimesLocationAndNotesWhenNotRequested(): void
    {
        $coachId = $this->createUser('mark2@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $this->loginAs($coachId);

        Json::setTestBody(['title' => 'Kracht', 'date' => '2026-12-02', 'time' => '18:00', 'location' => 'Gym', 'note_for_athletes' => 'Let op je rug']);
        $this->capture(static fn () => TrainingController::create());

        Json::setTestBody(['from_week' => '2026-W49', 'to_weeks' => ['2026-W50'], 'copy_times_location' => false, 'copy_notes' => false]);
        $this->capture(static fn () => TrainingController::copyWeek());

        $copy = $this->pdo->query("SELECT training_time, location, note_for_athletes FROM trainings WHERE training_date = '2026-12-09'")->fetch();
        self::assertNull($copy['training_time']);
        self::assertNull($copy['location']);
        self::assertNull($copy['note_for_athletes']);
    }

    public function testRejectsInvalidWeekFormat(): void
    {
        $coachId = $this->createUser('mark3@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $this->loginAs($coachId);

        Json::setTestBody(['from_week' => 'onzin', 'to_weeks' => ['2026-W50']]);
        $result = $this->capture(static fn () => TrainingController::copyWeek());

        self::assertSame(422, $result['status']);
    }
}
