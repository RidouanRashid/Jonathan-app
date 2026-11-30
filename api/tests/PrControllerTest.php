<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\PrController;
use CoachAtleet\Json;

final class PrControllerTest extends DatabaseTestCase
{
    public function testIndexReturnsOnlyTheMostRecentPrPerExercise(): void
    {
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->pdo->prepare("INSERT INTO prs (athlete_id, exercise_name, value, achieved_at) VALUES (?, 'Back squat', '95 kg', '2026-10-01')")
            ->execute([$athleteId]);
        $this->pdo->prepare("INSERT INTO prs (athlete_id, exercise_name, value, is_estimated, achieved_at) VALUES (?, 'Back squat', '100 kg', 1, '2026-11-01')")
            ->execute([$athleteId]);

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => PrController::index());

        self::assertSame(200, $result['status']);
        self::assertCount(1, $result['body']['prs']);
        self::assertSame('100 kg', $result['body']['prs'][0]['value']);
        self::assertTrue($result['body']['prs'][0]['isEstimated']);
    }

    public function testMissingListsPercentage1rmExercisesWithoutAPr(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne2@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->pdo->prepare("INSERT INTO trainings (created_by_coach_id, title, training_date, status) VALUES (?, 'Kracht', '2026-12-02', 'gepubliceerd')")
            ->execute([$coachId]);
        $trainingId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO training_assignments (training_id, athlete_id, source) VALUES (?, ?, 'individual')")
            ->execute([$trainingId, $athleteId]);
        $this->pdo->prepare("INSERT INTO blocks (training_id, title, block_type, sort_order) VALUES (?, 'Kracht', 'kracht', 0)")->execute([$trainingId]);
        $blockId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO exercises (block_id, name, intensity_type, sort_order) VALUES (?, 'Back squat', 'percentage_1rm', 0)")->execute([$blockId]);

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => PrController::missing());

        self::assertSame(['Back squat'], $result['body']['exerciseNames']);
    }

    public function testCreateStoresANewPr(): void
    {
        $athleteId = $this->createUser('sanne3@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($athleteId);

        Json::setTestBody(['exercise_name' => 'Back squat', 'value' => '100 kg', 'is_estimated' => true]);
        $result = $this->capture(static fn () => PrController::create());

        self::assertSame(201, $result['status']);
        $row = $this->pdo->prepare('SELECT exercise_name, value, is_estimated FROM prs WHERE id = ?');
        $row->execute([$result['body']['id']]);
        $pr = $row->fetch();
        self::assertSame('Back squat', $pr['exercise_name']);
        self::assertSame(1, (int) $pr['is_estimated']);
    }

    public function testCreateRejectsEmptyValue(): void
    {
        $athleteId = $this->createUser('sanne4@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($athleteId);

        Json::setTestBody(['exercise_name' => 'Back squat', 'value' => '']);
        $result = $this->capture(static fn () => PrController::create());

        self::assertSame(422, $result['status']);
    }
}
