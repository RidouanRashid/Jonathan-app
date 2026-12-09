<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\AthleteTodayController;
use CoachAtleet\Json;

final class AthleteTodayControllerTest extends DatabaseTestCase
{
    private function makeCoach(): int
    {
        return $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
    }

    private function makeAthlete(string $email = 'sanne@voorbeeld.nl'): int
    {
        return $this->createUser($email, 'wachtwoord123', 'Sanne de Vries');
    }

    private function link(int $coachId, int $athleteId, string $status): void
    {
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at)
             VALUES (?, ?, ?, 'athlete', ?)"
        )->execute([$coachId, $athleteId, $status, $status === 'accepted' ? date('Y-m-d H:i:s') : null]);
    }

    private function assignTraining(int $coachId, int $athleteId, string $date, array $overrides = []): int
    {
        $row = array_merge([
            'title' => 'Tempo 300m', 'training_time' => '17:30', 'status' => 'gepubliceerd',
            'cancel_reason' => null, 'cancel_message' => null,
        ], $overrides);

        $this->pdo->prepare(
            "INSERT INTO trainings (created_by_coach_id, title, training_date, training_time, status, cancel_reason, cancel_message)
             VALUES (?, ?, ?, ?, ?, ?, ?)"
        )->execute([$coachId, $row['title'], $date, $row['training_time'], $row['status'], $row['cancel_reason'], $row['cancel_message']]);
        $trainingId = (int) $this->pdo->lastInsertId();

        $this->pdo->prepare("INSERT INTO training_assignments (training_id, athlete_id, source) VALUES (?, ?, 'individual')")
            ->execute([$trainingId, $athleteId]);

        return $trainingId;
    }

    public function testTodayShowsWachtenOpCoachWithoutAcceptedLink(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $this->link($coachId, $athleteId, 'pending');

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => AthleteTodayController::today());

        self::assertSame(200, $result['status']);
        self::assertSame('wachten_op_coach', $result['body']['state']);
        self::assertSame('Mark Koster', $result['body']['coachName']);
    }

    public function testTodayShowsRustWithNextTrainingWhenNothingPlannedToday(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $this->link($coachId, $athleteId, 'accepted');
        $this->assignTraining($coachId, $athleteId, date('Y-m-d', strtotime('+3 days')));

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => AthleteTodayController::today());

        self::assertSame('rust', $result['body']['state']);
        self::assertNotNull($result['body']['nextTraining']);
        self::assertFalse($result['body']['awaitingParentConsent']);
    }

    // 4.19/9.31 "Vandaag – wachten op ouder".
    public function testTodayFlagsAwaitingParentConsentForMinorWithoutConsent(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete('minderjarig@voorbeeld.nl');
        $this->link($coachId, $athleteId, 'accepted');
        $this->pdo->prepare('UPDATE users SET birth_date = ?, parent_email = ? WHERE id = ?')
            ->execute([date('Y-m-d', strtotime('-14 years')), 'ouder@voorbeeld.nl', $athleteId]);

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => AthleteTodayController::today());

        self::assertTrue($result['body']['awaitingParentConsent']);
    }

    public function testTodayDoesNotFlagAwaitingParentConsentOnceGranted(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete('minderjarig2@voorbeeld.nl');
        $this->link($coachId, $athleteId, 'accepted');
        $this->pdo->prepare('UPDATE users SET birth_date = ?, parent_email = ?, parent_consent_at = NOW() WHERE id = ?')
            ->execute([date('Y-m-d', strtotime('-14 years')), 'ouder2@voorbeeld.nl', $athleteId]);

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => AthleteTodayController::today());

        self::assertFalse($result['body']['awaitingParentConsent']);
    }

    public function testTodayShowsAfgelastWithCancelMessage(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $this->link($coachId, $athleteId, 'accepted');
        $this->assignTraining($coachId, $athleteId, date('Y-m-d'), [
            'status' => 'afgelast', 'cancel_reason' => 'onweer', 'cancel_message' => 'Tot woensdag!',
        ]);

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => AthleteTodayController::today());

        self::assertSame('afgelast', $result['body']['state']);
        self::assertSame('onweer', $result['body']['training']['cancelReason']);
        self::assertSame('Tot woensdag!', $result['body']['training']['cancelMessage']);
        self::assertSame('Mark Koster', $result['body']['training']['coachName']);
    }

    public function testTodayShowsAfgemeldAfterSignoff(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $this->link($coachId, $athleteId, 'accepted');
        $trainingId = $this->assignTraining($coachId, $athleteId, date('Y-m-d'));
        $this->pdo->prepare(
            "INSERT INTO completions (training_id, athlete_id, status, signoff_reason, submitted_at) VALUES (?, ?, 'afgemeld', 'ziek', NOW())"
        )->execute([$trainingId, $athleteId]);

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => AthleteTodayController::today());

        self::assertSame('afgemeld', $result['body']['state']);
        self::assertSame('ziek', $result['body']['signoffReason']);
    }

    public function testTodayShowsVoorDeTrainingWithBlocksAndPrReconciliation(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $this->link($coachId, $athleteId, 'accepted');
        $trainingId = $this->assignTraining($coachId, $athleteId, date('Y-m-d'), ['training_time' => '23:59']);

        $this->pdo->prepare("INSERT INTO blocks (training_id, title, block_type, sort_order) VALUES (?, 'Kracht', 'kracht', 0)")->execute([$trainingId]);
        $blockId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO exercises (block_id, name, intensity_type, sort_order) VALUES (?, 'Back squat', 'percentage_1rm', 0)")->execute([$blockId]);
        $this->pdo->prepare("INSERT INTO prs (athlete_id, exercise_name, value, achieved_at) VALUES (?, 'Back squat', '100 kg', CURDATE())")->execute([$athleteId]);

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => AthleteTodayController::today());

        self::assertSame('voor_de_training', $result['body']['state']);
        self::assertStringContainsString('100 kg', $result['body']['training']['blocks'][0]['reconciledNote']);
    }

    public function testTodayIncludesSchemaRowIdForResultSubmission(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $this->link($coachId, $athleteId, 'accepted');
        $trainingId = $this->assignTraining($coachId, $athleteId, date('Y-m-d'), ['training_time' => '23:59']);

        $this->pdo->prepare("INSERT INTO blocks (training_id, title, block_type, sort_order) VALUES (?, 'Baan', 'baan', 0)")->execute([$trainingId]);
        $blockId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO exercises (block_id, name, intensity_type, sort_order) VALUES (?, '300m', 'time', 0)")->execute([$blockId]);
        $exerciseId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO schema_rows (exercise_id, sort_order) VALUES (?, 0)")->execute([$exerciseId]);
        $schemaRowId = (int) $this->pdo->lastInsertId();

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => AthleteTodayController::today());

        self::assertSame($schemaRowId, $result['body']['training']['blocks'][0]['exercises'][0]['rows'][0]['schemaRowId']);
    }

    public function testSignoffRequiresAssignmentAndValidReason(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $otherAthleteId = $this->makeAthlete('esther@voorbeeld.nl');
        $trainingId = $this->assignTraining($coachId, $athleteId, date('Y-m-d'));

        $this->loginAs($otherAthleteId);
        Json::setTestBody(['reason' => 'ziek']);
        $forbidden = $this->capture(static fn () => AthleteTodayController::signoff((string) $trainingId));
        self::assertSame(403, $forbidden['status']);

        $this->loginAs($athleteId);
        Json::setTestBody(['reason' => 'onzin']);
        $invalid = $this->capture(static fn () => AthleteTodayController::signoff((string) $trainingId));
        self::assertSame(422, $invalid['status']);

        Json::setTestBody(['reason' => 'later', 'late_minutes' => 30]);
        $ok = $this->capture(static fn () => AthleteTodayController::signoff((string) $trainingId));
        self::assertSame(201, $ok['status']);

        $row = $this->pdo->prepare('SELECT status, signoff_reason, late_minutes FROM completions WHERE training_id = ? AND athlete_id = ?');
        $row->execute([$trainingId, $athleteId]);
        $completion = $row->fetch();
        self::assertSame('afgemeld', $completion['status']);
        self::assertSame('later', $completion['signoff_reason']);
        self::assertSame(30, (int) $completion['late_minutes']);
    }

    public function testUndoSignoffRemovesTheCompletion(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $trainingId = $this->assignTraining($coachId, $athleteId, date('Y-m-d'));

        $this->loginAs($athleteId);
        Json::setTestBody(['reason' => 'ziek']);
        $this->capture(static fn () => AthleteTodayController::signoff((string) $trainingId));

        $missing = $this->capture(static fn () => AthleteTodayController::undoSignoff('999999'));
        self::assertSame(404, $missing['status']);

        $result = $this->capture(static fn () => AthleteTodayController::undoSignoff((string) $trainingId));
        self::assertSame(200, $result['status']);

        $row = $this->pdo->prepare('SELECT COUNT(*) FROM completions WHERE training_id = ? AND athlete_id = ?');
        $row->execute([$trainingId, $athleteId]);
        self::assertSame(0, (int) $row->fetchColumn());
    }

    public function testCompletionReviewIncludesResultsComplaintAndCoachReply(): void
    {
        $coachId = $this->makeCoach();
        $athleteId = $this->makeAthlete();
        $trainingId = $this->assignTraining($coachId, $athleteId, '2026-11-20');

        $this->pdo->prepare("INSERT INTO blocks (training_id, title, sort_order) VALUES (?, 'Baanwerk', 0)")->execute([$trainingId]);
        $blockId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO exercises (block_id, name, sort_order) VALUES (?, 'Tempo 4x300m', 0)")->execute([$blockId]);
        $exerciseId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO schema_rows (exercise_id, series_label, volume, intensity, rest, sort_order) VALUES (?, 'rep 1', '300m', '42-43 s', '5:00', 0)")
            ->execute([$exerciseId]);
        $schemaRowId = (int) $this->pdo->lastInsertId();

        $this->pdo->prepare("INSERT INTO completions (training_id, athlete_id, status, submitted_at) VALUES (?, ?, 'deels', NOW())")
            ->execute([$trainingId, $athleteId]);
        $completionId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare('INSERT INTO completion_results (completion_id, schema_row_id, result_value) VALUES (?, ?, ?)')
            ->execute([$completionId, $schemaRowId, '43,1 s']);
        $this->pdo->prepare(
            "INSERT INTO complaints (athlete_id, training_id, context, body_location, side, pain_level, kind)
             VALUES (?, ?, 'na_afloop', 'Kuit', 'rechts', 4, 'stijfheid')"
        )->execute([$athleteId, $trainingId]);

        $chat = $this->pdo->prepare("INSERT INTO chats (type) VALUES ('direct')");
        $chat->execute();
        $chatId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare('INSERT INTO chat_participants (chat_id, user_id) VALUES (?, ?), (?, ?)')
            ->execute([$chatId, $athleteId, $chatId, $coachId]);
        $this->pdo->prepare('INSERT INTO messages (chat_id, sender_id, body) VALUES (?, ?, ?)')
            ->execute([$chatId, $coachId, 'Goed gedaan, rust de kuit even uit.']);

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => AthleteTodayController::completion((string) $trainingId));

        self::assertSame(200, $result['status']);
        self::assertSame('43,1 s', $result['body']['results'][0]['resultValue']);
        self::assertSame('Baanwerk', $result['body']['results'][0]['blockTitle']);
        self::assertSame('Kuit', $result['body']['complaint']['bodyLocation']);
        self::assertSame(4, $result['body']['complaint']['painLevel']);
        self::assertSame('Mark Koster', $result['body']['coachReply']['coachName']);
    }
}
