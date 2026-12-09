<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Response;
use PDO;

// Sectie 4 (atleet — vóór de training): 4.2 t/m 4.11, 4.13, 4.14, 4.16.
// 4.12 (PR invullen) zit in PrController; 4.1/4.15 (coach koppelen/uitnodigen) al in sectie 1 gebouwd.
final class AthleteTodayController
{
    // 4.2 Wachten op coach / 4.3 vóór / 4.4 ná / 4.5 Rustdag / 4.11 Afgemeld / 4.14 Afgelast.
    // 4.13 (zonder internet) en 4.16 (donkere modus) zijn client-side varianten van dit antwoord.
    public static function today(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $pdo = Database::connection();

        // 4.19/9.31 "Vandaag – wachten op ouder": een minderjarige (<16) wiens ouder nog geen
        // toestemming gaf (zie 1.11/OnboardingController) kan het schema wél zien en afronden,
        // maar krijgt dit als extra banner op elke staat hieronder — additief, verandert
        // `state` zelf niet.
        $consentUser = $pdo->prepare('SELECT birth_date, parent_email, parent_consent_at FROM users WHERE id = ?');
        $consentUser->execute([$athleteId]);
        $consentRow = $consentUser->fetch();
        $awaitingParentConsent = $consentRow !== false
            && $consentRow['birth_date'] !== null
            && $consentRow['parent_email'] !== null
            && $consentRow['parent_consent_at'] === null
            && (new \DateTimeImmutable($consentRow['birth_date']))->diff(new \DateTimeImmutable())->y < 16;

        $accepted = $pdo->prepare("SELECT 1 FROM coach_athlete_links WHERE athlete_id = ? AND status = 'accepted' LIMIT 1");
        $accepted->execute([$athleteId]);
        if ($accepted->fetch() === false) {
            $pending = $pdo->prepare(
                "SELECT l.id, u.name FROM coach_athlete_links l JOIN users u ON u.id = l.coach_id
                 WHERE l.athlete_id = ? AND l.status = 'pending' ORDER BY l.created_at DESC LIMIT 1"
            );
            $pending->execute([$athleteId]);
            $row = $pending->fetch();

            Response::json([
                'state' => 'wachten_op_coach',
                'pendingLinkId' => $row !== false ? (int) $row['id'] : null,
                'coachName' => $row !== false ? $row['name'] : null,
                'awaitingParentConsent' => $awaitingParentConsent,
            ]);
            return;
        }

        $today = (new \DateTimeImmutable())->format('Y-m-d');
        $training = $pdo->prepare(
            "SELECT t.*, u.name AS coach_name FROM trainings t
             JOIN training_assignments ta ON ta.training_id = t.id
             JOIN users u ON u.id = t.created_by_coach_id
             WHERE ta.athlete_id = ? AND t.training_date = ? AND t.status IN ('gepubliceerd', 'afgelast')
             LIMIT 1"
        );
        $training->execute([$athleteId, $today]);
        $trainingRow = $training->fetch();

        if ($trainingRow === false) {
            Response::json([
                'state' => 'rust',
                'nextTraining' => self::nextTraining($pdo, $athleteId),
                'openstaand' => self::openstaand($pdo, $athleteId),
                'awaitingParentConsent' => $awaitingParentConsent,
            ]);
            return;
        }

        if ($trainingRow['status'] === 'afgelast') {
            Response::json([
                'state' => 'afgelast',
                'training' => [
                    'id' => (int) $trainingRow['id'],
                    'title' => $trainingRow['title'],
                    'time' => $trainingRow['training_time'],
                    'cancelReason' => $trainingRow['cancel_reason'],
                    'cancelMessage' => $trainingRow['cancel_message'],
                    'coachId' => (int) $trainingRow['created_by_coach_id'],
                    'coachName' => $trainingRow['coach_name'],
                ],
                'nextTraining' => self::nextTraining($pdo, $athleteId),
                'awaitingParentConsent' => $awaitingParentConsent,
            ]);
            return;
        }

        $completion = $pdo->prepare('SELECT * FROM completions WHERE training_id = ? AND athlete_id = ?');
        $completion->execute([$trainingRow['id'], $athleteId]);
        $completionRow = $completion->fetch();

        if ($completionRow !== false && $completionRow['status'] === 'afgemeld') {
            Response::json([
                'state' => 'afgemeld',
                'signoffReason' => $completionRow['signoff_reason'],
                'lateMinutes' => $completionRow['late_minutes'] !== null ? (int) $completionRow['late_minutes'] : null,
                'trainingId' => (int) $trainingRow['id'],
                'trainingTitle' => $trainingRow['title'],
                'coachId' => (int) $trainingRow['created_by_coach_id'],
                'coachName' => $trainingRow['coach_name'],
                'submittedAt' => $completionRow['submitted_at'],
                'nextTraining' => self::nextTraining($pdo, $athleteId),
                'awaitingParentConsent' => $awaitingParentConsent,
            ]);
            return;
        }

        $now = new \DateTimeImmutable();
        $start = $trainingRow['training_time'] !== null
            ? \DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $trainingRow['training_date'] . ' ' . $trainingRow['training_time'])
            : null;
        $end = $trainingRow['end_time_estimate'] !== null
            ? \DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $trainingRow['training_date'] . ' ' . $trainingRow['end_time_estimate'])
            : ($start !== null ? $start->modify('+2 hours') : null);
        $isAfter = $end !== null && $now >= $end;

        Response::json([
            'state' => $isAfter ? 'na_de_training' : 'voor_de_training',
            'training' => self::trainingDetail($pdo, $trainingRow, $athleteId),
            'openstaand' => $isAfter ? null : self::openstaand($pdo, $athleteId),
            'awaitingParentConsent' => $awaitingParentConsent,
        ]);
    }

    // 4.8 Training terugkijken — eigen afronding, nooit die van een ander (geen coachId-check nodig:
    // de WHERE op athlete_id = ingelogde gebruiker is zelf al de toegangscontrole).
    public static function completion(string $trainingId): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $pdo = Database::connection();

        $stmt = $pdo->prepare(
            "SELECT c.*, t.title AS training_title, t.training_date, t.training_time, t.location, t.created_by_coach_id
             FROM completions c
             JOIN trainings t ON t.id = c.training_id
             WHERE c.training_id = ? AND c.athlete_id = ?"
        );
        $stmt->execute([$trainingId, $athleteId]);
        $completion = $stmt->fetch();
        if ($completion === false) {
            Response::error('not_found', 404);
            return;
        }

        // blockTitle is alleen voor de laptop/web-weergave (9.15), die de resultaten per
        // blok groepeert i.p.v. als 1 platte lijst zoals mobiel — puur een leesveld erbij,
        // geen nieuwe mutatie.
        $results = $pdo->prepare(
            'SELECT cr.result_value, sr.series_label, sr.volume, sr.intensity, sr.rest, e.name AS exercise_name, b.title AS block_title
             FROM completion_results cr
             JOIN schema_rows sr ON sr.id = cr.schema_row_id
             JOIN exercises e ON e.id = sr.exercise_id
             JOIN blocks b ON b.id = e.block_id
             WHERE cr.completion_id = ? ORDER BY b.sort_order, sr.sort_order'
        );
        $results->execute([$completion['id']]);

        $complaint = $pdo->prepare(
            'SELECT id, body_location, side, pain_level FROM complaints
             WHERE athlete_id = ? AND training_id = ? ORDER BY created_at DESC LIMIT 1'
        );
        $complaint->execute([$athleteId, $trainingId]);
        $complaintRow = $complaint->fetch();

        $coachReply = $pdo->prepare(
            "SELECT m.body, u.name AS coach_name, (SELECT COUNT(*) FROM messages m2 WHERE m2.chat_id = ch.id) AS message_count
             FROM chats ch
             JOIN chat_participants cp1 ON cp1.chat_id = ch.id AND cp1.user_id = ?
             JOIN chat_participants cp2 ON cp2.chat_id = ch.id AND cp2.user_id = ?
             JOIN messages m ON m.chat_id = ch.id AND m.sender_id = ?
             JOIN users u ON u.id = m.sender_id
             WHERE ch.type = 'direct'
             ORDER BY m.created_at DESC LIMIT 1"
        );
        $coachReply->execute([$athleteId, $completion['created_by_coach_id'], $completion['created_by_coach_id']]);
        $coachReplyRow = $coachReply->fetch();

        Response::json([
            'id' => (int) $completion['id'],
            'status' => $completion['status'],
            'perceivedEffort' => $completion['perceived_effort'] !== null ? (int) $completion['perceived_effort'] : null,
            'note' => $completion['note'],
            'trainingId' => (int) $completion['training_id'],
            'trainingTitle' => $completion['training_title'],
            'trainingDate' => $completion['training_date'],
            'trainingTime' => $completion['training_time'],
            'location' => $completion['location'],
            'coachId' => (int) $completion['created_by_coach_id'],
            'results' => array_map(static fn (array $r) => [
                'exerciseName' => $r['exercise_name'],
                'seriesLabel' => $r['series_label'],
                'volume' => $r['volume'],
                'intensity' => $r['intensity'],
                'rest' => $r['rest'],
                'resultValue' => $r['result_value'],
                'blockTitle' => $r['block_title'],
            ], $results->fetchAll()),
            'complaint' => $complaintRow !== false ? [
                'id' => (int) $complaintRow['id'],
                'bodyLocation' => $complaintRow['body_location'],
                'side' => $complaintRow['side'],
                'painLevel' => (int) $complaintRow['pain_level'],
            ] : null,
            'coachReply' => $coachReplyRow !== false ? [
                'coachName' => $coachReplyRow['coach_name'],
                'body' => $coachReplyRow['body'],
                'messageCount' => (int) $coachReplyRow['message_count'],
            ] : null,
        ]);
    }

    // 4.9 Afmelden -> 4.11 Afgemeld.
    public static function signoff(string $trainingId): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $pdo = Database::connection();

        if (!self::isAssigned($pdo, $athleteId, (int) $trainingId)) {
            Response::error('forbidden', 403);
            return;
        }

        $input = Json::body();
        $reason = (string) ($input['reason'] ?? '');
        if (!in_array($reason, ['ziek', 'kan_niet', 'later'], true)) {
            Response::error('invalid_reason', 422);
            return;
        }
        $lateMinutes = $reason === 'later' ? (int) ($input['late_minutes'] ?? 0) : null;

        $pdo->prepare(
            "INSERT INTO completions (training_id, athlete_id, status, signoff_reason, late_minutes, source, submitted_at)
             VALUES (?, ?, 'afgemeld', ?, ?, 'app', NOW())
             ON DUPLICATE KEY UPDATE status = 'afgemeld', signoff_reason = VALUES(signoff_reason),
                 late_minutes = VALUES(late_minutes), submitted_at = NOW()"
        )->execute([$trainingId, $athleteId, $reason, $lateMinutes]);

        Response::json(['status' => 'afgemeld'], 201);
    }

    // 4.11 "Ongedaan maken".
    public static function undoSignoff(string $trainingId): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $pdo = Database::connection();

        $stmt = $pdo->prepare("DELETE FROM completions WHERE training_id = ? AND athlete_id = ? AND status = 'afgemeld'");
        $stmt->execute([$trainingId, $athleteId]);

        if ($stmt->rowCount() === 0) {
            Response::error('not_found', 404);
            return;
        }

        Response::json(['status' => 'ok']);
    }

    private static function isAssigned(PDO $pdo, int $athleteId, int $trainingId): bool
    {
        $stmt = $pdo->prepare('SELECT 1 FROM training_assignments WHERE training_id = ? AND athlete_id = ?');
        $stmt->execute([$trainingId, $athleteId]);
        return $stmt->fetch() !== false;
    }

    private static function nextTraining(PDO $pdo, int $athleteId): ?array
    {
        $stmt = $pdo->prepare(
            "SELECT t.id, t.title, t.training_date, t.training_time, t.location FROM trainings t
             JOIN training_assignments ta ON ta.training_id = t.id
             WHERE ta.athlete_id = ? AND t.training_date > CURDATE() AND t.status = 'gepubliceerd'
             ORDER BY t.training_date LIMIT 1"
        );
        $stmt->execute([$athleteId]);
        $row = $stmt->fetch();
        if ($row === false) {
            return null;
        }

        return [
            'id' => (int) $row['id'],
            'title' => $row['title'],
            'date' => $row['training_date'],
            'time' => $row['training_time'],
            'location' => $row['location'],
        ];
    }

    private static function openstaand(PDO $pdo, int $athleteId): ?array
    {
        $stmt = $pdo->prepare(
            "SELECT t.id, t.title, t.training_date FROM trainings t
             JOIN training_assignments ta ON ta.training_id = t.id
             LEFT JOIN completions c ON c.training_id = t.id AND c.athlete_id = ta.athlete_id
             WHERE ta.athlete_id = ? AND t.training_date < CURDATE() AND t.status = 'gepubliceerd' AND c.id IS NULL
             ORDER BY t.training_date DESC LIMIT 1"
        );
        $stmt->execute([$athleteId]);
        $row = $stmt->fetch();
        if ($row === false) {
            return null;
        }

        return ['trainingId' => (int) $row['id'], 'title' => $row['title'], 'date' => $row['training_date']];
    }

    private static function trainingDetail(PDO $pdo, array $trainingRow, int $athleteId): array
    {
        $assignment = $pdo->prepare('SELECT id FROM training_assignments WHERE training_id = ? AND athlete_id = ?');
        $assignment->execute([$trainingRow['id'], $athleteId]);
        $assignmentId = $assignment->fetchColumn();

        $prs = $pdo->prepare('SELECT exercise_name, value FROM prs WHERE athlete_id = ? ORDER BY achieved_at DESC, id DESC');
        $prs->execute([$athleteId]);
        $prByExercise = [];
        foreach ($prs->fetchAll() as $pr) {
            $prByExercise[$pr['exercise_name']] ??= $pr['value'];
        }

        $blocks = $pdo->prepare('SELECT * FROM blocks WHERE training_id = ? ORDER BY sort_order');
        $blocks->execute([$trainingRow['id']]);

        $blockList = [];
        foreach ($blocks->fetchAll() as $block) {
            $exercises = $pdo->prepare('SELECT * FROM exercises WHERE block_id = ? ORDER BY sort_order');
            $exercises->execute([$block['id']]);

            $exerciseList = [];
            $reconciledNote = null;
            foreach ($exercises->fetchAll() as $exercise) {
                if ($exercise['intensity_type'] === 'percentage_1rm' && isset($prByExercise[$exercise['name']])) {
                    $reconciledNote = "Omgerekend met jouw PR: {$exercise['name']} 1RM {$prByExercise[$exercise['name']]}";
                }

                $rows = $pdo->prepare(
                    'SELECT sr.*, ao.volume AS override_volume, ao.intensity AS override_intensity,
                            ao.rest AS override_rest, ao.action, ao.note
                     FROM schema_rows sr
                     LEFT JOIN assignment_overrides ao ON ao.schema_row_id = sr.id AND ao.training_assignment_id = ?
                     WHERE sr.exercise_id = ? ORDER BY sr.sort_order'
                );
                $rows->execute([$assignmentId ?: 0, $exercise['id']]);

                $exerciseList[] = [
                    'name' => $exercise['name'],
                    'rows' => array_map(static fn (array $r) => [
                        'schemaRowId' => (int) $r['id'],
                        'seriesLabel' => $r['series_label'],
                        'volume' => $r['override_volume'] ?? $r['volume'],
                        'intensity' => $r['override_intensity'] ?? $r['intensity'],
                        'rest' => $r['override_rest'] ?? $r['rest'],
                        'action' => $r['action'],
                        'note' => $r['note'],
                    ], $rows->fetchAll()),
                ];
            }

            $blockList[] = [
                'title' => $block['title'],
                'blockType' => $block['block_type'],
                'subtitle' => $block['subtitle'],
                'exercises' => $exerciseList,
                'reconciledNote' => $reconciledNote,
            ];
        }

        return [
            'id' => (int) $trainingRow['id'],
            'title' => $trainingRow['title'],
            'date' => $trainingRow['training_date'],
            'time' => $trainingRow['training_time'],
            'endTimeEstimate' => $trainingRow['end_time_estimate'],
            'location' => $trainingRow['location'],
            'isCompetition' => (bool) $trainingRow['is_competition'],
            'coachId' => (int) $trainingRow['created_by_coach_id'],
            'coachName' => $trainingRow['coach_name'],
            'expectedEffort' => $trainingRow['expected_effort'] !== null ? (int) $trainingRow['expected_effort'] : null,
            'blocks' => $blockList,
        ];
    }
}
