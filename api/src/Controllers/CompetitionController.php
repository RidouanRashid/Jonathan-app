<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Response;
use PDO;

// 5.14 "Wedstrijd afronden", 5.15 "Nieuw PR". Een wedstrijd is een `trainings`-rij met
// `is_competition=1` (zie migratie 019 — geen Figma-scherm maakt een losse `competitions`-
// rij aan); dit endpoint maakt/werkt die rij bij zodra de atleet het resultaat invult.
final class CompetitionController
{
    public static function complete(string $trainingId): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $pdo = Database::connection();

        $training = $pdo->prepare(
            "SELECT t.*, u.name AS coach_name FROM trainings t
             JOIN training_assignments ta ON ta.training_id = t.id
             JOIN users u ON u.id = t.created_by_coach_id
             WHERE t.id = ? AND ta.athlete_id = ?"
        );
        $training->execute([$trainingId, $athleteId]);
        $trainingRow = $training->fetch();
        if ($trainingRow === false) {
            Response::error('not_found', 404);
            return;
        }
        if (!$trainingRow['is_competition']) {
            Response::error('not_a_competition', 422);
            return;
        }

        $input = Json::body();
        $resultValue = trim((string) ($input['result_value'] ?? ''));
        if ($resultValue === '') {
            Response::error('result_value_required', 422);
            return;
        }
        $round = $input['round'] ?? null;
        if ($round !== null && !in_array($round, ['serie', 'halve_finale', 'finale'], true)) {
            $round = null;
        }
        $placing = self::nullable($input['placing'] ?? null);
        $electronicTiming = !isset($input['electronic_timing']) || !empty($input['electronic_timing']);

        $pdo->prepare(
            'INSERT INTO competitions (athlete_id, training_id, name, competition_date, location)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE name = VALUES(name), competition_date = VALUES(competition_date), location = VALUES(location)'
        )->execute([$athleteId, $trainingId, $trainingRow['title'], $trainingRow['training_date'], $trainingRow['location']]);

        $competitionIdStmt = $pdo->prepare('SELECT id FROM competitions WHERE training_id = ?');
        $competitionIdStmt->execute([$trainingId]);
        $competitionId = (int) $competitionIdStmt->fetchColumn();

        $pdo->prepare(
            'INSERT INTO competition_results (competition_id, round, placing, electronic_timing, result_value)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE round = VALUES(round), placing = VALUES(placing),
                 electronic_timing = VALUES(electronic_timing), result_value = VALUES(result_value)'
        )->execute([$competitionId, $round, $placing, $electronicTiming ? 1 : 0, $resultValue]);

        $prInfo = ['isNewPr' => false, 'previousValue' => null];

        if ($electronicTiming && preg_match('/-?\d+(?:[.,]\d+)?/', $resultValue, $m) === 1) {
            $newNumeric = (float) str_replace(',', '.', $m[0]);

            $existing = $pdo->prepare(
                "SELECT value FROM prs WHERE athlete_id = ? AND exercise_name = ?
                 ORDER BY achieved_at DESC, id DESC LIMIT 1"
            );
            $existing->execute([$athleteId, $trainingRow['title']]);
            $previousValue = $existing->fetchColumn();

            $previousNumeric = $previousValue !== false && preg_match('/-?\d+(?:[.,]\d+)?/', (string) $previousValue, $pm) === 1
                ? (float) str_replace(',', '.', $pm[0])
                : null;

            // Looptijden: lager is sneller is beter.
            $isNewPr = $previousNumeric === null || $newNumeric < $previousNumeric;

            if ($isNewPr) {
                $pdo->prepare(
                    'INSERT INTO prs (athlete_id, exercise_name, category, value, is_estimated, achieved_at, competition_id)
                     VALUES (?, ?, \'lopen\', ?, 0, ?, ?)'
                )->execute([$athleteId, $trainingRow['title'], $resultValue, $trainingRow['training_date'], $competitionId]);
            }

            $prInfo = ['isNewPr' => $isNewPr, 'previousValue' => $previousValue !== false ? $previousValue : null];
        }

        Response::json([
            'competitionId' => $competitionId,
            'isNewPr' => $prInfo['isNewPr'],
            'previousValue' => $prInfo['previousValue'],
            'exerciseName' => $trainingRow['title'],
            'newValue' => $resultValue,
            'coachName' => $trainingRow['coach_name'],
        ], 201);
    }

    public static function show(string $trainingId): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $pdo = Database::connection();

        $stmt = $pdo->prepare(
            "SELECT c.id, c.name, c.competition_date, c.location, cr.round, cr.placing, cr.electronic_timing, cr.result_value
             FROM competitions c
             LEFT JOIN competition_results cr ON cr.competition_id = c.id
             WHERE c.training_id = ? AND c.athlete_id = ?"
        );
        $stmt->execute([$trainingId, $athleteId]);
        $row = $stmt->fetch();

        if ($row === false) {
            Response::json(['competition' => null]);
            return;
        }

        Response::json(['competition' => [
            'id' => (int) $row['id'],
            'name' => $row['name'],
            'date' => $row['competition_date'],
            'location' => $row['location'],
            'round' => $row['round'],
            'placing' => $row['placing'],
            'electronicTiming' => $row['electronic_timing'] !== null ? (bool) $row['electronic_timing'] : null,
            'resultValue' => $row['result_value'],
        ]]);
    }

    private static function nullable(mixed $value): ?string
    {
        return $value === null || $value === '' ? null : (string) $value;
    }
}
