<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Response;
use PDO;

// 4.12 PR invullen.
final class PrController
{
    public static function index(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $pdo = Database::connection();

        // Per oefening alleen de meest recente PR (hoogste achieved_at, dan hoogste id).
        $stmt = $pdo->prepare(
            'SELECT exercise_name, category, value, is_estimated, achieved_at FROM prs p1
             WHERE athlete_id = ? AND id = (
                 SELECT id FROM prs p2 WHERE p2.athlete_id = p1.athlete_id AND p2.exercise_name = p1.exercise_name
                 ORDER BY achieved_at DESC, id DESC LIMIT 1
             ) ORDER BY exercise_name'
        );
        $stmt->execute([$athleteId]);

        Response::json(['prs' => array_map(static fn (array $r) => [
            'exerciseName' => $r['exercise_name'],
            'category' => $r['category'],
            'value' => $r['value'],
            'isEstimated' => (bool) $r['is_estimated'],
            'achievedAt' => $r['achieved_at'],
        ], $stmt->fetchAll())]);
    }

    // Oefeningen in de schema's van deze atleet die met %1RM werken maar nog geen PR hebben.
    public static function missing(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $pdo = Database::connection();

        $stmt = $pdo->prepare(
            "SELECT DISTINCT e.name FROM exercises e
             JOIN blocks b ON b.id = e.block_id
             JOIN trainings t ON t.id = b.training_id
             JOIN training_assignments ta ON ta.training_id = t.id
             WHERE ta.athlete_id = ? AND e.intensity_type = 'percentage_1rm'
               AND e.name NOT IN (SELECT exercise_name FROM prs WHERE athlete_id = ?)
             ORDER BY e.name"
        );
        $stmt->execute([$athleteId, $athleteId]);

        Response::json(['exerciseNames' => $stmt->fetchAll(PDO::FETCH_COLUMN)]);
    }

    public static function create(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $pdo = Database::connection();

        $input = Json::body();
        $exerciseName = trim((string) ($input['exercise_name'] ?? ''));
        $value = trim((string) ($input['value'] ?? ''));
        if ($exerciseName === '' || $value === '') {
            Response::error('invalid_pr', 422);
            return;
        }
        $isEstimated = !empty($input['is_estimated']);
        $category = $input['category'] ?? null;
        if ($category !== null && !in_array($category, ['lopen', 'kracht'], true)) {
            $category = null;
        }

        $pdo->prepare(
            'INSERT INTO prs (athlete_id, exercise_name, category, value, is_estimated, achieved_at) VALUES (?, ?, ?, ?, ?, CURDATE())'
        )->execute([$athleteId, $exerciseName, $category, $value, $isEstimated ? 1 : 0]);

        Response::json(['id' => (int) $pdo->lastInsertId()], 201);
    }
}
