<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\TrainingController;
use CoachAtleet\Json;

final class TrainingAthleteOverrideTest extends DatabaseTestCase
{
    public function testSetOverrideThenShowMergesItIntoAthleteView(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->loginAs($coachId);

        Json::setTestBody(['title' => 'Kracht · explosief', 'date' => '2026-12-03']);
        $trainingId = $this->capture(static fn () => TrainingController::create())['body']['id'];
        Json::setTestBody(['title' => 'Kracht', 'block_type' => 'kracht']);
        $blockId = $this->capture(static fn () => TrainingController::createBlock((string) $trainingId))['body']['id'];
        Json::setTestBody(['name' => 'Box jumps', 'series_mode' => 'gelijk', 'sets' => 3, 'reps' => '5', 'intensity_type' => 'time', 'intensity_value' => 'Explosief']);
        $this->capture(static fn () => TrainingController::createExercise((string) $blockId));

        $show = $this->capture(static fn () => TrainingController::show((string) $trainingId));
        $schemaRowId = $show['body']['blocks'][0]['exercises'][0]['rows'][0]['id'];

        Json::setTestBody(['schema_row_id' => $schemaRowId, 'action' => 'overgeslagen', 'notify' => true]);
        $setResult = $this->capture(static fn () => TrainingController::setAthleteOverride((string) $trainingId, (string) $athleteId));
        self::assertSame(200, $setResult['status']);
        self::assertTrue($setResult['body']['notified']);

        $view = $this->capture(static fn () => TrainingController::showForAthlete((string) $trainingId, (string) $athleteId));
        self::assertSame(200, $view['status']);
        self::assertSame('overgeslagen', $view['body']['rows'][0]['action']);

        // Groepsschema zelf blijft onveranderd (geen override voor de groep, alleen voor Sanne).
        $groupView = $this->capture(static fn () => TrainingController::show((string) $trainingId));
        self::assertSame('3×5', $groupView['body']['blocks'][0]['exercises'][0]['rows'][0]['volume']);
    }

    public function testSetOverrideRejectsUnknownAction(): void
    {
        $coachId = $this->createUser('mark2@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne2@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($coachId);

        Json::setTestBody(['title' => 'Kracht', 'date' => '2026-12-03']);
        $trainingId = $this->capture(static fn () => TrainingController::create())['body']['id'];

        Json::setTestBody(['schema_row_id' => 1, 'action' => 'onbekend']);
        $result = $this->capture(static fn () => TrainingController::setAthleteOverride((string) $trainingId, (string) $athleteId));

        self::assertSame(422, $result['status']);
    }

    public function testShowForAthleteForbiddenForOtherCoach(): void
    {
        $coachId = $this->createUser('mark3@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $otherCoachId = $this->createUser('esther@voorbeeld.nl', 'wachtwoord123', 'Esther', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne3@voorbeeld.nl', 'wachtwoord123', 'Sanne');

        $this->loginAs($coachId);
        Json::setTestBody(['title' => 'Kracht', 'date' => '2026-12-03']);
        $trainingId = $this->capture(static fn () => TrainingController::create())['body']['id'];

        $this->loginAs($otherCoachId);
        $result = $this->capture(static fn () => TrainingController::showForAthlete((string) $trainingId, (string) $athleteId));

        self::assertSame(403, $result['status']);
    }
}
