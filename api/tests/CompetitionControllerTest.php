<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\CompetitionController;
use CoachAtleet\Json;

final class CompetitionControllerTest extends DatabaseTestCase
{
    private function makeCoach(): int
    {
        return $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
    }

    private function makeAthlete(string $email = 'sanne@voorbeeld.nl'): int
    {
        return $this->createUser($email, 'wachtwoord123', 'Sanne de Vries');
    }

    private function makeCompetitionTraining(int $coachId, int $athleteId, string $title = '400m'): int
    {
        $this->pdo->prepare(
            "INSERT INTO trainings (created_by_coach_id, title, training_date, location, status, is_competition)
             VALUES (?, ?, '2026-11-29', 'Indoor Apeldoorn', 'gepubliceerd', 1)"
        )->execute([$coachId, $title]);
        $trainingId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO training_assignments (training_id, athlete_id, source) VALUES (?, ?, 'individual')")
            ->execute([$trainingId, $athleteId]);

        return $trainingId;
    }

    public function testCompleteRejectsNonCompetitionTraining(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $this->pdo->prepare("INSERT INTO trainings (created_by_coach_id, title, training_date, status) VALUES (?, 'Tempo', '2026-11-29', 'gepubliceerd')")
            ->execute([$coachId]);
        $trainingId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO training_assignments (training_id, athlete_id, source) VALUES (?, ?, 'individual')")->execute([$trainingId, $athleteId]);

        $this->loginAs($athleteId);
        Json::setTestBody(['result_value' => '55,10']);
        $result = $this->capture(static fn () => CompetitionController::complete((string) $trainingId));

        self::assertSame(422, $result['status']);
    }

    public function testCompleteFirstResultIsAlwaysANewPr(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $trainingId = $this->makeCompetitionTraining($coachId, $athleteId);

        $this->loginAs($athleteId);
        Json::setTestBody(['result_value' => '55,40', 'round' => 'finale', 'placing' => '2e', 'electronic_timing' => true]);
        $result = $this->capture(static fn () => CompetitionController::complete((string) $trainingId));

        self::assertSame(201, $result['status']);
        self::assertTrue($result['body']['isNewPr']);
        self::assertNull($result['body']['previousValue']);

        $pr = $this->pdo->prepare("SELECT value, category FROM prs WHERE athlete_id = ? AND exercise_name = '400m'");
        $pr->execute([$athleteId]);
        $row = $pr->fetch();
        self::assertSame('55,40', $row['value']);
        self::assertSame('lopen', $row['category']);
    }

    public function testCompleteFasterTimeIsNewPrSlowerIsNot(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $this->pdo->prepare("INSERT INTO prs (athlete_id, exercise_name, category, value, achieved_at) VALUES (?, '400m', 'lopen', '55,40', '2026-01-01')")
            ->execute([$athleteId]);

        $slowerTrainingId = $this->makeCompetitionTraining($coachId, $athleteId);
        $this->loginAs($athleteId);
        Json::setTestBody(['result_value' => '56,10']);
        $slower = $this->capture(static fn () => CompetitionController::complete((string) $slowerTrainingId));
        self::assertFalse($slower['body']['isNewPr']);

        $fasterTrainingId = $this->makeCompetitionTraining($coachId, $athleteId);
        Json::setTestBody(['result_value' => '54,90']);
        $faster = $this->capture(static fn () => CompetitionController::complete((string) $fasterTrainingId));
        self::assertTrue($faster['body']['isNewPr']);
        self::assertSame('55,40', $faster['body']['previousValue']);
    }

    public function testCompleteWithHandTimingNeverCountsAsPr(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $trainingId = $this->makeCompetitionTraining($coachId, $athleteId);

        $this->loginAs($athleteId);
        Json::setTestBody(['result_value' => '54,00', 'electronic_timing' => false]);
        $result = $this->capture(static fn () => CompetitionController::complete((string) $trainingId));

        self::assertFalse($result['body']['isNewPr']);
        $count = $this->pdo->query('SELECT COUNT(*) FROM prs')->fetchColumn();
        self::assertSame(0, (int) $count);
    }

    public function testCompleteIsIdempotentOnResubmit(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $trainingId = $this->makeCompetitionTraining($coachId, $athleteId);

        $this->loginAs($athleteId);
        Json::setTestBody(['result_value' => '55,40']);
        $this->capture(static fn () => CompetitionController::complete((string) $trainingId));

        Json::setTestBody(['result_value' => '55,40', 'round' => 'finale']);
        $this->capture(static fn () => CompetitionController::complete((string) $trainingId));

        $count = $this->pdo->query('SELECT COUNT(*) FROM competitions')->fetchColumn();
        self::assertSame(1, (int) $count);
    }

    public function testShowReturnsStoredResult(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $trainingId = $this->makeCompetitionTraining($coachId, $athleteId);

        $this->loginAs($athleteId);
        Json::setTestBody(['result_value' => '55,40', 'round' => 'finale', 'placing' => '2e']);
        $this->capture(static fn () => CompetitionController::complete((string) $trainingId));

        $result = $this->capture(static fn () => CompetitionController::show((string) $trainingId));

        self::assertSame(200, $result['status']);
        self::assertSame('55,40', $result['body']['competition']['resultValue']);
        self::assertSame('finale', $result['body']['competition']['round']);
    }
}
