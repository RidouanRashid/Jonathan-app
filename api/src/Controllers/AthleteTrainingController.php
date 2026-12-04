<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Response;
use PDO;

// Sectie 4: 4.6 Week, 4.7 Eerdere trainingen, 4.8 Training terugkijken (planning/schema-kant).
// Sectie 5: 5.7 Nog invullen. Alle methodes zijn hier gescopet op "ben ik toegewezen aan
// deze training" (training_assignments), nooit op coach-eigenaarschap zoals TrainingController.
final class AthleteTrainingController
{
    // 4.6 Week — lijst trainingen in een week, met eigen completion-status erbij, plus de
    // presentie-ring ("x van y gedaan"): (gedaan+deels) / (gepland-afgemeld), zelfde formule
    // als de coach-kant Presentie-scherm.
    public static function index(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }

        $week = (string) ($_GET['week'] ?? '');
        $pdo = Database::connection();

        $sql = 'SELECT t.id, t.title, t.training_date, t.training_time, t.location, t.status,
                       c.status AS completion_status, c.id AS completion_id
                FROM training_assignments ta
                JOIN trainings t ON t.id = ta.training_id
                LEFT JOIN completions c ON c.training_id = t.id AND c.athlete_id = ta.athlete_id
                WHERE ta.athlete_id = ? AND t.status != \'concept\'';
        $params = [$athleteId];

        if ($week !== '' && preg_match('/^(\d{4})-W(\d{2})$/', $week, $m) === 1) {
            $sql .= ' AND YEARWEEK(t.training_date, 3) = ?';
            $params[] = $m[1] . $m[2];
        }
        $sql .= ' ORDER BY t.training_date, t.training_time';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        $planned = 0;
        $done = 0;
        $signedOff = 0;
        foreach ($rows as $r) {
            if ($r['status'] === 'gepubliceerd') {
                $planned++;
                if (in_array($r['completion_status'], ['gedaan', 'deels'], true)) {
                    $done++;
                }
                if ($r['completion_status'] === 'afgemeld') {
                    $signedOff++;
                }
            }
        }
        $denominator = $planned - $signedOff;
        $percentage = $denominator > 0 ? (int) round(($done / $denominator) * 100) : ($planned > 0 ? 0 : null);

        Response::json([
            'trainings' => array_map(static fn (array $t) => self::formatRow($t), $rows),
            'plannedCount' => $planned,
            'doneCount' => $done,
            'percentage' => $percentage,
        ]);
    }

    // 4.7 Eerdere trainingen — net als index(), maar zonder weekfilter, aflopend, met
    // "before"-cursor zodat de client bij het scrollen oudere pagina's kan opvragen.
    public static function history(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }

        $before = (string) ($_GET['before'] ?? (new \DateTimeImmutable())->format('Y-m-d'));

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT t.id, t.title, t.training_date, t.training_time, t.location, t.status,
                    c.status AS completion_status, c.id AS completion_id,
                    (SELECT COUNT(*) FROM messages m WHERE m.training_id = t.id) AS message_count
             FROM training_assignments ta
             JOIN trainings t ON t.id = ta.training_id
             LEFT JOIN completions c ON c.training_id = t.id AND c.athlete_id = ta.athlete_id
             WHERE ta.athlete_id = ? AND t.status != \'concept\' AND t.training_date < ?
             ORDER BY t.training_date DESC, t.training_time DESC
             LIMIT 50'
        );
        $stmt->execute([$athleteId, $before]);

        Response::json(['trainings' => array_map(static fn (array $t) => self::formatRow($t), $stmt->fetchAll())]);
    }

    // 4.8 Training terugkijken — alleen-lezen detail, zelfde vorm als coach-kant maar
    // gescopet op eigen toewijzing (incl. eventuele per-atleet override uit 2.17).
    public static function show(string $id): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }

        $pdo = Database::connection();
        $assignment = $pdo->prepare('SELECT id FROM training_assignments WHERE training_id = ? AND athlete_id = ?');
        $assignment->execute([$id, $athleteId]);
        $assignmentId = $assignment->fetchColumn();
        if ($assignmentId === false) {
            Response::error('not_found', 404);
            return;
        }

        $training = $pdo->prepare(
            'SELECT t.*, u.name AS coach_name FROM trainings t JOIN users u ON u.id = t.created_by_coach_id WHERE t.id = ?'
        );
        $training->execute([$id]);
        $trainingRow = $training->fetch();
        if ($trainingRow === false) {
            Response::error('not_found', 404);
            return;
        }

        $rows = $pdo->prepare(
            'SELECT sr.id AS schema_row_id, b.id AS block_id, b.title AS block_title, b.block_type,
                    e.id AS exercise_id, e.name AS exercise_name, sr.series_label,
                    sr.volume, sr.intensity, sr.rest,
                    ao.action, ao.volume AS override_volume, ao.intensity AS override_intensity,
                    ao.rest AS override_rest, ao.note AS override_note
             FROM schema_rows sr
             JOIN exercises e ON e.id = sr.exercise_id
             JOIN blocks b ON b.id = e.block_id
             LEFT JOIN assignment_overrides ao ON ao.schema_row_id = sr.id AND ao.training_assignment_id = ?
             WHERE b.training_id = ?
             ORDER BY b.sort_order, e.sort_order, sr.sort_order'
        );
        $rows->execute([$assignmentId, $id]);

        $blocks = [];
        foreach ($rows->fetchAll() as $r) {
            $blockId = (int) $r['block_id'];
            if (!isset($blocks[$blockId])) {
                $blocks[$blockId] = [
                    'id' => $blockId,
                    'title' => $r['block_title'],
                    'blockType' => $r['block_type'],
                    'exercises' => [],
                ];
            }
            $exerciseId = (int) $r['exercise_id'];
            if (!isset($blocks[$blockId]['exercises'][$exerciseId])) {
                $blocks[$blockId]['exercises'][$exerciseId] = [
                    'id' => $exerciseId,
                    'name' => $r['exercise_name'],
                    'action' => $r['action'],
                    'note' => $r['override_note'],
                    'rows' => [],
                ];
            }
            $blocks[$blockId]['exercises'][$exerciseId]['rows'][] = [
                'schemaRowId' => (int) $r['schema_row_id'],
                'seriesLabel' => $r['series_label'],
                'volume' => $r['override_volume'] ?? $r['volume'],
                'intensity' => $r['override_intensity'] ?? $r['intensity'],
                'rest' => $r['override_rest'] ?? $r['rest'],
            ];
        }

        $completion = $pdo->prepare('SELECT id, status, perceived_effort, note FROM completions WHERE training_id = ? AND athlete_id = ?');
        $completion->execute([$id, $athleteId]);
        $completionRow = $completion->fetch();

        Response::json([
            'id' => (int) $trainingRow['id'],
            'title' => $trainingRow['title'],
            'date' => $trainingRow['training_date'],
            'time' => $trainingRow['training_time'],
            'location' => $trainingRow['location'],
            'status' => $trainingRow['status'],
            'noteForAthletes' => $trainingRow['note_for_athletes'],
            'expectedEffort' => $trainingRow['expected_effort'] !== null ? (int) $trainingRow['expected_effort'] : null,
            'coachName' => $trainingRow['coach_name'],
            'blocks' => array_map(static function (array $block): array {
                $block['exercises'] = array_values($block['exercises']);
                return $block;
            }, array_values($blocks)),
            'completion' => $completionRow !== false ? [
                'id' => (int) $completionRow['id'],
                'status' => $completionRow['status'],
                'perceivedEffort' => $completionRow['perceived_effort'] !== null ? (int) $completionRow['perceived_effort'] : null,
                'note' => $completionRow['note'],
            ] : null,
        ]);
    }

    // 4.9/4.11 Afmelden zit in AthleteTodayController::signoff()/undoSignoff() (reden-enum
    // + late_minutes, matcht het gemigreerde schema en de Figma-kaarten Ziek/Kan niet/Later).

    // 5.9 Training koppelen: alle trainingen (verleden én toekomst), nieuwste eerst —
    // de chat-composer koppelt een training aan een bericht, ongeacht de status.
    // Wedstrijden horen functioneel in dezelfde feed (zie Figma-onderzoek) maar
    // ontbreken hier: er bestaat nog geen scherm dat een `competitions`-rij aanmaakt,
    // zie docs/screens.md 5.14/5.15.
    public static function feed(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT t.id, t.title, t.training_date, t.training_time, t.location, t.status,
                    c.status AS completion_status, c.id AS completion_id
             FROM training_assignments ta
             JOIN trainings t ON t.id = ta.training_id
             LEFT JOIN completions c ON c.training_id = t.id AND c.athlete_id = ta.athlete_id
             WHERE ta.athlete_id = ? AND t.status != \'concept\'
             ORDER BY t.training_date DESC, t.training_time DESC
             LIMIT 30'
        );
        $stmt->execute([$athleteId]);

        Response::json(['trainings' => array_map(static fn (array $t) => self::formatRow($t), $stmt->fetchAll())]);
    }

    // 5.7 Nog invullen: gepubliceerde trainingen van vandaag of eerder, zonder eigen
    // completion-rij — de "zo lui mogelijk" lijst van wat nog open staat.
    public static function pendingCompletions(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            "SELECT t.id, t.title, t.training_date, t.training_time
             FROM training_assignments ta
             JOIN trainings t ON t.id = ta.training_id
             WHERE ta.athlete_id = ? AND t.status = 'gepubliceerd' AND t.training_date <= CURDATE()
             AND NOT EXISTS (SELECT 1 FROM completions c WHERE c.training_id = t.id AND c.athlete_id = ta.athlete_id)
             ORDER BY t.training_date DESC, t.training_time DESC"
        );
        $stmt->execute([$athleteId]);

        Response::json(['trainings' => array_map(static fn (array $t) => [
            'id' => (int) $t['id'],
            'title' => $t['title'],
            'date' => $t['training_date'],
            'time' => $t['training_time'],
        ], $stmt->fetchAll(PDO::FETCH_ASSOC))]);
    }

    /** @param array<string, mixed> $t @return array<string, mixed> */
    private static function formatRow(array $t): array
    {
        return [
            'id' => (int) $t['id'],
            'title' => $t['title'],
            'date' => $t['training_date'],
            'time' => $t['training_time'],
            'location' => $t['location'],
            'status' => $t['status'],
            'completionId' => $t['completion_id'] !== null ? (int) $t['completion_id'] : null,
            'completionStatus' => $t['completion_status'],
            'messageCount' => array_key_exists('message_count', $t) ? (int) $t['message_count'] : null,
        ];
    }
}
