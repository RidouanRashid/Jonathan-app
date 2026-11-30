<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Response;
use PDO;

// 3.1 Afrondingen, 3.2 Afgeronde training. 5.1-5.6 Afronden (atleet-kant), 5.16 Afronding
// wijzigen.
final class CompletionController
{
    private const STATUSES = ['gedaan', 'deels', 'gestopt', 'niet_gedaan', 'afgemeld', 'niet_ingevuld'];

    // 5.1-5.6 "Afronden": één keer opslaan/overschrijven per training+atleet (UNIQUE-key),
    // zodat opnieuw indienen (of 5.16 wijzigen) gewoon hetzelfde endpoint hergebruikt.
    public static function create(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }

        $input = Json::body();
        $trainingId = (int) ($input['training_id'] ?? 0);
        $status = (string) ($input['status'] ?? '');

        if (!in_array($status, self::STATUSES, true)) {
            Response::error('invalid_status', 422);
            return;
        }

        $pdo = Database::connection();
        $owns = $pdo->prepare('SELECT 1 FROM training_assignments WHERE training_id = ? AND athlete_id = ?');
        $owns->execute([$trainingId, $athleteId]);
        if ($owns->fetch() === false) {
            Response::error('not_found', 404);
            return;
        }

        $perceivedEffort = self::nullableInt($input['perceived_effort'] ?? null);
        $note = self::nullableString($input['note'] ?? null);

        $pdo->prepare(
            "INSERT INTO completions (training_id, athlete_id, status, note, perceived_effort, source, submitted_at)
             VALUES (?, ?, ?, ?, ?, 'app', NOW())
             ON DUPLICATE KEY UPDATE status = VALUES(status), note = VALUES(note),
                 perceived_effort = VALUES(perceived_effort), submitted_at = NOW(), acknowledged_at = NULL"
        )->execute([$trainingId, $athleteId, $status, $note, $perceivedEffort]);

        $idStmt = $pdo->prepare('SELECT id FROM completions WHERE training_id = ? AND athlete_id = ?');
        $idStmt->execute([$trainingId, $athleteId]);
        $completionId = (int) $idStmt->fetchColumn();

        $results = (array) ($input['results'] ?? []);
        if ($results !== []) {
            $pdo->prepare('DELETE FROM completion_results WHERE completion_id = ?')->execute([$completionId]);
            $insert = $pdo->prepare('INSERT INTO completion_results (completion_id, schema_row_id, result_value) VALUES (?, ?, ?)');
            foreach ($results as $r) {
                $schemaRowId = (int) ($r['schema_row_id'] ?? 0);
                if ($schemaRowId === 0) {
                    continue;
                }
                $insert->execute([$completionId, $schemaRowId, self::nullableString($r['result_value'] ?? null)]);
            }
        }

        Response::json(['id' => $completionId, 'status' => $status], 201);
    }

    // 5.16 Afronding wijzigen: zelfde als create() maar expliciet op een bestaande completion-id.
    public static function update(string $id): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }

        $pdo = Database::connection();
        $existing = $pdo->prepare(
            'SELECT c.training_id, t.training_date, t.training_time FROM completions c
             JOIN trainings t ON t.id = c.training_id
             WHERE c.id = ? AND c.athlete_id = ?'
        );
        $existing->execute([$id, $athleteId]);
        $row = $existing->fetch();
        if ($row === false) {
            Response::error('not_found', 404);
            return;
        }

        // 5.16 "Kan tot 24 uur na de training": wijzigen mag niet meer na dat venster.
        $reference = new \DateTimeImmutable($row['training_date'] . ' ' . ($row['training_time'] ?? '00:00:00'));
        if (new \DateTimeImmutable() > $reference->modify('+24 hours')) {
            Response::error('edit_window_closed', 409);
            return;
        }

        $input = Json::body();
        $set = [];
        $params = [];
        if (array_key_exists('status', $input)) {
            if (!in_array($input['status'], self::STATUSES, true)) {
                Response::error('invalid_status', 422);
                return;
            }
            $set[] = 'status = ?';
            $params[] = $input['status'];
        }
        if (array_key_exists('perceived_effort', $input)) {
            $set[] = 'perceived_effort = ?';
            $params[] = self::nullableInt($input['perceived_effort']);
        }
        if (array_key_exists('note', $input)) {
            $set[] = 'note = ?';
            $params[] = self::nullableString($input['note']);
        }
        if ($set === []) {
            Response::json(['status' => 'ok']);
            return;
        }
        $params[] = $id;
        $pdo->prepare('UPDATE completions SET ' . implode(', ', $set) . ' WHERE id = ?')->execute($params);

        Response::json(['status' => 'ok']);
    }

    public static function index(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $filter = (string) ($_GET['filter'] ?? 'alles');
        $pdo = Database::connection();

        $sql = "SELECT c.id, c.status, c.perceived_effort, c.note, c.acknowledged_at, c.submitted_at,
                       u.id AS athlete_id, u.name AS athlete_name, t.title AS training_title, t.training_date,
                       (SELECT COUNT(*) FROM complaints cp WHERE cp.athlete_id = c.athlete_id
                        AND cp.training_id = c.training_id) AS complaint_count
                FROM completions c
                JOIN trainings t ON t.id = c.training_id
                JOIN users u ON u.id = c.athlete_id
                WHERE t.created_by_coach_id = ?";
        $params = [$coachId];

        $sql = match ($filter) {
            'klachten' => $sql . ' AND EXISTS (SELECT 1 FROM complaints cp WHERE cp.athlete_id = c.athlete_id AND cp.training_id = c.training_id)',
            'ongelezen' => $sql . ' AND c.acknowledged_at IS NULL',
            'niet_ingevuld' => $sql . " AND c.status = 'niet_ingevuld'",
            default => $sql,
        };
        $sql .= ' ORDER BY c.submitted_at DESC, t.training_date DESC';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        Response::json(['completions' => array_map(static fn (array $c) => [
            'id' => (int) $c['id'],
            'status' => $c['status'],
            'perceivedEffort' => $c['perceived_effort'] !== null ? (int) $c['perceived_effort'] : null,
            'note' => $c['note'],
            'acknowledgedAt' => $c['acknowledged_at'],
            'athleteId' => (int) $c['athlete_id'],
            'athleteName' => $c['athlete_name'],
            'trainingTitle' => $c['training_title'],
            'trainingDate' => $c['training_date'],
            'hasComplaint' => ((int) $c['complaint_count']) > 0,
        ], $stmt->fetchAll())]);
    }

    public static function show(string $id): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            "SELECT c.*, u.name AS athlete_name, t.title AS training_title, t.training_date, t.id AS training_id
             FROM completions c
             JOIN trainings t ON t.id = c.training_id
             JOIN users u ON u.id = c.athlete_id
             WHERE c.id = ? AND t.created_by_coach_id = ?"
        );
        $stmt->execute([$id, $coachId]);
        $completion = $stmt->fetch();

        if ($completion === false) {
            Response::error('not_found', 404);
            return;
        }

        $pdo->prepare('UPDATE completions SET acknowledged_at = COALESCE(acknowledged_at, NOW()) WHERE id = ?')
            ->execute([$id]);

        $results = $pdo->prepare(
            'SELECT cr.result_value, sr.volume, sr.intensity, sr.rest, e.name AS exercise_name, b.title AS block_title
             FROM completion_results cr
             JOIN schema_rows sr ON sr.id = cr.schema_row_id
             JOIN exercises e ON e.id = sr.exercise_id
             JOIN blocks b ON b.id = e.block_id
             WHERE cr.completion_id = ?
             ORDER BY b.sort_order, e.sort_order, sr.sort_order'
        );
        $results->execute([$id]);

        Response::json([
            'id' => (int) $completion['id'],
            'status' => $completion['status'],
            'perceivedEffort' => $completion['perceived_effort'] !== null ? (int) $completion['perceived_effort'] : null,
            'note' => $completion['note'],
            'athleteId' => (int) $completion['athlete_id'],
            'athleteName' => $completion['athlete_name'],
            'trainingId' => (int) $completion['training_id'],
            'trainingTitle' => $completion['training_title'],
            'trainingDate' => $completion['training_date'],
            'results' => array_map(static fn (array $r) => [
                'blockTitle' => $r['block_title'],
                'exerciseName' => $r['exercise_name'],
                'volume' => $r['volume'],
                'intensity' => $r['intensity'],
                'rest' => $r['rest'],
                'resultValue' => $r['result_value'],
            ], $results->fetchAll()),
        ]);
    }

    // Stub voor fase 2 (echte pushmeldingen) — bevestigt nu alleen wie een herinnering zou krijgen.
    public static function sendReminders(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            "SELECT DISTINCT u.id FROM completions c
             JOIN trainings t ON t.id = c.training_id
             JOIN users u ON u.id = c.athlete_id
             WHERE t.created_by_coach_id = ? AND c.status = 'niet_ingevuld'"
        );
        $stmt->execute([$coachId]);

        Response::json(['remindedCount' => count($stmt->fetchAll(PDO::FETCH_COLUMN))]);
    }

    private static function nullableInt(mixed $value): ?int
    {
        return $value === null || $value === '' ? null : (int) $value;
    }

    private static function nullableString(mixed $value): ?string
    {
        return $value === null || $value === '' ? null : (string) $value;
    }
}
