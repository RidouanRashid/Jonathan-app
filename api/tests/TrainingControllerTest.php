<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\TrainingController;
use CoachAtleet\Json;

final class TrainingControllerTest extends DatabaseTestCase
{
    private function makeCoach(): int
    {
        return $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
    }

    public function testCreateTrainingWithBlockAndExerciseComposesSchemaRow(): void
    {
        $coachId = $this->makeCoach();
        $this->loginAs($coachId);

        Json::setTestBody(['title' => 'Tempo 300m + kracht', 'date' => '2026-12-02', 'time' => '17:30']);
        $training = $this->capture(static fn () => TrainingController::create());
        self::assertSame(201, $training['status']);
        $trainingId = $training['body']['id'];

        Json::setTestBody(['title' => 'Kracht', 'block_type' => 'kracht', 'strength_goal' => 'maximale_kracht']);
        $block = $this->capture(static fn () => TrainingController::createBlock((string) $trainingId));
        self::assertSame(201, $block['status']);
        $blockId = $block['body']['id'];

        Json::setTestBody([
            'name' => 'Back squat',
            'series_mode' => 'gelijk',
            'sets' => 4,
            'reps' => '3',
            'intensity_type' => 'percentage_1rm',
            'intensity_value' => '85',
            'rest' => '2:00',
        ]);
        $exercise = $this->capture(static fn () => TrainingController::createExercise((string) $blockId));
        self::assertSame(201, $exercise['status']);

        $show = $this->capture(static fn () => TrainingController::show((string) $trainingId));
        $row = $show['body']['blocks'][0]['exercises'][0]['rows'][0];
        self::assertSame('4×3', $row['volume']);
        self::assertSame('85% 1RM', $row['intensity']);
        self::assertSame('2:00', $row['rest']);
    }

    public function testSetSeriesReplacesRowsForPerSerieMode(): void
    {
        $coachId = $this->makeCoach();
        $this->loginAs($coachId);

        Json::setTestBody(['title' => 'Kracht', 'date' => '2026-12-03']);
        $trainingId = $this->capture(static fn () => TrainingController::create())['body']['id'];
        Json::setTestBody(['title' => 'Kracht']);
        $blockId = $this->capture(static fn () => TrainingController::createBlock((string) $trainingId))['body']['id'];
        Json::setTestBody(['name' => 'Back squat', 'series_mode' => 'gelijk', 'intensity_type' => 'percentage_1rm']);
        $exerciseId = $this->capture(static fn () => TrainingController::createExercise((string) $blockId))['body']['id'];

        Json::setTestBody(['series' => [
            ['reps' => '5', 'intensity_value' => '70', 'rest' => '2:00'],
            ['reps' => '3', 'intensity_value' => '80', 'rest' => '2:30'],
            ['reps' => '2', 'intensity_value' => '85', 'rest' => null],
        ]]);
        $result = $this->capture(static fn () => TrainingController::setSeries((string) $exerciseId));
        self::assertSame(200, $result['status']);

        $rows = $this->pdo->prepare('SELECT series_label, volume, intensity, rest FROM schema_rows WHERE exercise_id = ? ORDER BY sort_order');
        $rows->execute([$exerciseId]);
        $all = $rows->fetchAll();

        self::assertCount(3, $all);
        self::assertSame('S1', $all[0]['series_label']);
        self::assertSame('5', $all[0]['volume']);
        self::assertSame('70% 1RM', $all[0]['intensity']);
        self::assertNull($all[2]['rest']);
    }

    public function testPublishAssignsGroupMembersAndSetsStatus(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->pdo->prepare('INSERT INTO `groups` (owner_coach_id, name) VALUES (?, ?)')->execute([$coachId, 'Sprintgroep']);
        $groupId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare('INSERT INTO group_members (group_id, athlete_id) VALUES (?, ?)')->execute([$groupId, $athleteId]);

        $this->loginAs($coachId);
        Json::setTestBody(['title' => 'Tempo', 'date' => '2026-12-02', 'group_id' => $groupId]);
        $trainingId = $this->capture(static fn () => TrainingController::create())['body']['id'];

        Json::setTestBody(['group_id' => $groupId, 'notify_athletes' => true]);
        $result = $this->capture(static fn () => TrainingController::publish((string) $trainingId));

        self::assertSame(200, $result['status']);
        self::assertSame(1, $result['body']['athleteCount']);

        $status = $this->pdo->prepare('SELECT status FROM trainings WHERE id = ?');
        $status->execute([$trainingId]);
        self::assertSame('gepubliceerd', $status->fetchColumn());
    }

    public function testCancelSetsReasonAndStatus(): void
    {
        $coachId = $this->makeCoach();
        $this->loginAs($coachId);

        Json::setTestBody(['title' => 'Tempo', 'date' => '2026-12-02']);
        $trainingId = $this->capture(static fn () => TrainingController::create())['body']['id'];

        Json::setTestBody(['reason' => 'Onweer', 'message' => 'Training vervalt vanwege onweer.']);
        $result = $this->capture(static fn () => TrainingController::cancel((string) $trainingId));

        self::assertSame(200, $result['status']);
        $row = $this->pdo->prepare('SELECT status, cancel_reason FROM trainings WHERE id = ?');
        $row->execute([$trainingId]);
        $data = $row->fetch();
        self::assertSame('afgelast', $data['status']);
        self::assertSame('Onweer', $data['cancel_reason']);
    }

    public function testUpdateOtherCoachesTrainingIsForbidden(): void
    {
        $coachId = $this->makeCoach();
        $otherCoachId = $this->createUser('esther@voorbeeld.nl', 'wachtwoord123', 'Esther', isAthlete: false, isCoach: true);

        $this->loginAs($coachId);
        Json::setTestBody(['title' => 'Tempo', 'date' => '2026-12-02']);
        $trainingId = $this->capture(static fn () => TrainingController::create())['body']['id'];

        $this->loginAs($otherCoachId);
        Json::setTestBody(['title' => 'Aangepast']);
        $result = $this->capture(static fn () => TrainingController::update((string) $trainingId));

        self::assertSame(403, $result['status']);
    }

    public function testIndexFiltersByWeekAndGroup(): void
    {
        $coachId = $this->makeCoach();
        $this->loginAs($coachId);

        Json::setTestBody(['title' => 'In week 49', 'date' => '2026-12-02']);
        $this->capture(static fn () => TrainingController::create());
        Json::setTestBody(['title' => 'Andere week', 'date' => '2027-01-15']);
        $this->capture(static fn () => TrainingController::create());

        $_GET['week'] = '2026-W49';
        $result = $this->capture(static fn () => TrainingController::index());

        self::assertCount(1, $result['body']['trainings']);
        self::assertSame('In week 49', $result['body']['trainings'][0]['title']);
    }

    public function testExpectedEffortRoundTripsThroughCreateUpdateAndShow(): void
    {
        $coachId = $this->makeCoach();
        $this->loginAs($coachId);

        Json::setTestBody(['title' => 'Tempo 300m', 'date' => '2026-12-02', 'expected_effort' => 7]);
        $created = $this->capture(static fn () => TrainingController::create());
        $trainingId = $created['body']['id'];

        $show = $this->capture(static fn () => TrainingController::show((string) $trainingId));
        self::assertSame(7, $show['body']['expectedEffort']);

        Json::setTestBody(['expected_effort' => null]);
        $this->capture(static fn () => TrainingController::update((string) $trainingId));
        $showAfter = $this->capture(static fn () => TrainingController::show((string) $trainingId));
        self::assertNull($showAfter['body']['expectedEffort']);
    }
}
