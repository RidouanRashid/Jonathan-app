<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\ExerciseLibraryController;
use CoachAtleet\Json;

final class ExerciseLibraryControllerTest extends DatabaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $_GET = [];
    }

    public function testIndexRequiresLogin(): void
    {
        $result = $this->capture(static fn () => ExerciseLibraryController::index());

        self::assertSame(401, $result['status']);
    }

    public function testIndexSearchesStandardLibraryByNameAndAlias(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $this->loginAs($coachId);

        $_GET['q'] = 'BS';
        $result = $this->capture(static fn () => ExerciseLibraryController::index());

        self::assertSame(200, $result['status']);
        $names = array_column($result['body']['exercises'], 'name');
        self::assertContains('Back squat', $names);
        self::assertSame('standaard', $result['body']['exercises'][0]['scope']);
    }

    public function testIndexFiltersStandardLibraryByCategory(): void
    {
        $coachId = $this->createUser('mark2@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $this->loginAs($coachId);

        $_GET['category'] = 'plyo';
        $result = $this->capture(static fn () => ExerciseLibraryController::index());

        self::assertSame(200, $result['status']);
        foreach ($result['body']['exercises'] as $exercise) {
            self::assertSame('plyo', $exercise['category']);
        }
        self::assertContains('Box jumps', array_column($result['body']['exercises'], 'name'));
    }

    public function testCreateAddsClubExerciseVisibleToCoachesInSameClub(): void
    {
        $coachId = $this->createUser('esther@voorbeeld.nl', 'wachtwoord123', 'Esther Visser', isAthlete: false, isCoach: true);
        $teammateId = $this->createUser('jan@voorbeeld.nl', 'wachtwoord123', 'Jan Bakker', isAthlete: false, isCoach: true);
        $this->pdo->prepare('UPDATE coach_profiles SET club_name = ? WHERE user_id IN (?, ?)')
            ->execute(['AV Sprint', $coachId, $teammateId]);

        $this->loginAs($coachId);
        Json::setTestBody(['name' => 'Bulgaarse split squat', 'category' => 'kracht']);
        $createResult = $this->capture(static fn () => ExerciseLibraryController::create());

        self::assertSame(201, $createResult['status']);
        self::assertSame('club', $createResult['body']['scope']);
        self::assertSame('Esther Visser', $createResult['body']['addedByName']);

        $this->loginAs($teammateId);
        $result = $this->capture(static fn () => ExerciseLibraryController::index());
        $clubExercises = array_filter($result['body']['exercises'], static fn (array $e) => $e['scope'] === 'club');
        self::assertCount(1, $clubExercises);
        self::assertSame('Bulgaarse split squat', array_values($clubExercises)[0]['name']);
        self::assertSame('Esther Visser', array_values($clubExercises)[0]['addedByName']);
    }

    public function testIndexScopesClubExercisesToOwnWhenNoClubName(): void
    {
        $coachId = $this->createUser('zelfstandig@voorbeeld.nl', 'wachtwoord123', 'Zelfstandig Coach', isAthlete: false, isCoach: true);
        $otherId = $this->createUser('ander@voorbeeld.nl', 'wachtwoord123', 'Andere Coach', isAthlete: false, isCoach: true);
        $this->pdo->prepare('INSERT INTO exercise_library (name, category, added_by_coach_id) VALUES (?, ?, ?)')
            ->execute(['Geheime oefening', 'kracht', $otherId]);

        $this->loginAs($coachId);
        $result = $this->capture(static fn () => ExerciseLibraryController::index());

        $clubExercises = array_filter($result['body']['exercises'], static fn (array $e) => $e['scope'] === 'club');
        self::assertCount(0, $clubExercises);
    }
}
