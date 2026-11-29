<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Response;
use PDO;

// 3.1 Afrondingen, 3.2 Afgeronde training.
final class CompletionController
{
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
}
