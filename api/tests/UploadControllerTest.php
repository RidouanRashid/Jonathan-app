<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\UploadController;
use CoachAtleet\Json;

final class UploadControllerTest extends DatabaseTestCase
{
    private function makeCoach(): int
    {
        return $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
    }

    public function testCreateFromPastedTextParsesLinesAndCountsTrainings(): void
    {
        $this->loginAs($this->makeCoach());

        Json::setTestBody(['source_type' => 'tekst', 'text' => "300m 4x 42-43s 5:00\nBack squat 4x3 85% 1RM 2:00"]);
        $result = $this->capture(static fn () => UploadController::create());

        self::assertSame(201, $result['status']);
        self::assertSame(2, $result['body']['rowCount']);
    }

    public function testCreateFromExcelRowsFlagsIncompleteRowsForReview(): void
    {
        $this->loginAs($this->makeCoach());

        Json::setTestBody(['source_type' => 'excel', 'filename' => 'week49.xlsx', 'rows' => [
            ['exercise' => '300m', 'volume' => '4x', 'intensity' => '42-43s', 'rest' => '5:00', 'date' => '2026-12-02', 'time' => '17:30'],
            ['exercise' => 'Onbekende oefening', 'volume' => null, 'intensity' => null, 'rest' => null, 'date' => '2026-12-02', 'time' => '17:30'],
        ]]);
        $create = $this->capture(static fn () => UploadController::create());
        self::assertSame(201, $create['status']);

        $show = $this->capture(static fn () => UploadController::show((string) $create['body']['id']));
        $rows = $show['body']['trainings'][0]['rows'];
        self::assertFalse($rows[0]['needsReview']);
        self::assertTrue($rows[1]['needsReview']);
    }

    public function testRejectsUnknownSource(): void
    {
        $this->loginAs($this->makeCoach());

        Json::setTestBody(['source_type' => 'onbekend']);
        $result = $this->capture(static fn () => UploadController::create());

        self::assertSame(422, $result['status']);
    }

    public function testUpdateRowClearsNeedsReviewAndIsForbiddenForOtherCoach(): void
    {
        $coachId = $this->makeCoach();
        $otherCoachId = $this->createUser('esther@voorbeeld.nl', 'wachtwoord123', 'Esther', isAthlete: false, isCoach: true);
        $this->loginAs($coachId);

        Json::setTestBody(['source_type' => 'tekst', 'text' => 'Onduidelijke regel zonder cijfers']);
        $uploadId = $this->capture(static fn () => UploadController::create())['body']['id'];
        $rowId = $this->pdo->query('SELECT id FROM upload_rows ORDER BY id DESC LIMIT 1')->fetchColumn();

        Json::setTestBody(['volume' => '4x', 'intensity' => '80%', 'rest' => '2:00']);
        $update = $this->capture(static fn () => UploadController::updateRow((string) $rowId));
        self::assertSame(200, $update['status']);

        $show = $this->capture(static fn () => UploadController::show((string) $uploadId));
        self::assertFalse($show['body']['trainings'][0]['rows'][0]['needsReview']);

        $this->loginAs($otherCoachId);
        Json::setTestBody(['volume' => 'x']);
        $forbidden = $this->capture(static fn () => UploadController::updateRow((string) $rowId));
        self::assertSame(404, $forbidden['status']);
    }

    public function testAssignCreatesTrainingsAndPublishesWhenDirect(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->pdo->prepare('INSERT INTO `groups` (owner_coach_id, name) VALUES (?, ?)')->execute([$coachId, 'Sprintgroep']);
        $groupId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare('INSERT INTO group_members (group_id, athlete_id) VALUES (?, ?)')->execute([$groupId, $athleteId]);

        $this->loginAs($coachId);
        Json::setTestBody(['source_type' => 'excel', 'rows' => [
            ['exercise' => '300m', 'volume' => '4x', 'intensity' => '42-43s', 'rest' => '5:00', 'date' => '2026-12-02', 'time' => '17:30'],
        ]]);
        $uploadId = $this->capture(static fn () => UploadController::create())['body']['id'];

        Json::setTestBody(['group_id' => $groupId, 'timing' => 'direct']);
        $assign = $this->capture(static fn () => UploadController::assign((string) $uploadId));

        self::assertSame(200, $assign['status']);
        self::assertSame(1, $assign['body']['trainingsCreated']);

        $training = $this->pdo->query('SELECT status, source_upload_id FROM trainings ORDER BY id DESC LIMIT 1')->fetch();
        self::assertSame('gepubliceerd', $training['status']);
        self::assertSame($uploadId, (int) $training['source_upload_id']);

        $assignment = $this->pdo->prepare('SELECT 1 FROM training_assignments WHERE athlete_id = ?');
        $assignment->execute([$athleteId]);
        self::assertNotFalse($assignment->fetch());
    }

    public function testIndexIncludesAssignedGroupAndCompletedCount(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->pdo->prepare('INSERT INTO `groups` (owner_coach_id, name) VALUES (?, ?)')->execute([$coachId, 'Sprintgroep']);
        $groupId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare('INSERT INTO group_members (group_id, athlete_id) VALUES (?, ?)')->execute([$groupId, $athleteId]);

        $this->loginAs($coachId);
        Json::setTestBody(['source_type' => 'excel', 'rows' => [
            ['exercise' => '300m', 'volume' => '4x', 'intensity' => '42-43s', 'rest' => '5:00', 'date' => '2026-12-02', 'time' => '17:30'],
        ]]);
        $uploadId = $this->capture(static fn () => UploadController::create())['body']['id'];
        Json::setTestBody(['group_id' => $groupId, 'timing' => 'direct']);
        $this->capture(static fn () => UploadController::assign((string) $uploadId));

        $trainingId = $this->pdo->query('SELECT id FROM trainings ORDER BY id DESC LIMIT 1')->fetchColumn();
        $this->pdo->prepare("INSERT INTO completions (training_id, athlete_id, status, submitted_at) VALUES (?, ?, 'gedaan', NOW())")
            ->execute([$trainingId, $athleteId]);

        $index = $this->capture(static fn () => UploadController::index());
        $upload = $index['body']['uploads'][0];

        self::assertSame('Sprintgroep', $upload['groupName']);
        self::assertSame(1, $upload['groupMemberCount']);
        self::assertSame(1, $upload['completedCount']);
    }

    public function testDeleteOnlyRemovesConceptTrainingsNeverPublished(): void
    {
        $coachId = $this->makeCoach();
        $this->loginAs($coachId);

        Json::setTestBody(['source_type' => 'excel', 'rows' => [
            ['exercise' => '300m', 'volume' => '4x', 'intensity' => '42-43s', 'rest' => '5:00', 'date' => '2026-12-02', 'time' => '17:30'],
        ]]);
        $uploadId = $this->capture(static fn () => UploadController::create())['body']['id'];
        Json::setTestBody(['timing' => 'concept']);
        $this->capture(static fn () => UploadController::assign((string) $uploadId));

        $this->capture(static fn () => UploadController::delete((string) $uploadId));

        $count = $this->pdo->query('SELECT COUNT(*) FROM trainings')->fetchColumn();
        self::assertSame('0', (string) $count);
    }
}
