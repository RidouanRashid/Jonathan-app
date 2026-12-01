<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Response;
use DateInterval;
use DateTimeImmutable;
use PDO;

// Sectie 2: 2.2 Weekplanning, 2.6 Training maken, 2.7 Blok toevoegen, 2.8/2.9 Oefening
// (gelijk/per serie), 2.13 Toewijzen & publiceren, 2.16 Afgelasten of verplaatsen.
final class TrainingController
{
    public static function index(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $week = (string) ($_GET['week'] ?? '');
        $groupId = $_GET['group_id'] ?? null;
        $pdo = Database::connection();

        $sql = 'SELECT t.id, t.title, t.training_date, t.training_time, t.status, t.group_id, g.name AS group_name,
                       (SELECT COUNT(*) FROM training_assignments ta WHERE ta.training_id = t.id) AS athlete_count
                FROM trainings t
                LEFT JOIN `groups` g ON g.id = t.group_id
                WHERE t.created_by_coach_id = ? AND t.is_template = 0';
        $params = [$coachId];

        if ($week !== '' && preg_match('/^(\d{4})-W(\d{2})$/', $week, $m) === 1) {
            $sql .= ' AND YEARWEEK(t.training_date, 3) = ?';
            $params[] = $m[1] . $m[2];
        }
        if ($groupId) {
            $sql .= ' AND t.group_id = ?';
            $params[] = $groupId;
        }
        $sql .= ' ORDER BY t.training_date, t.training_time';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        Response::json(['trainings' => array_map(static fn (array $t) => [
            'id' => (int) $t['id'],
            'title' => $t['title'],
            'date' => $t['training_date'],
            'time' => $t['training_time'],
            'status' => $t['status'],
            'groupId' => $t['group_id'] !== null ? (int) $t['group_id'] : null,
            'groupName' => $t['group_name'],
            'athleteCount' => (int) $t['athlete_count'],
        ], $stmt->fetchAll())]);
    }

    public static function templates(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT t.id, t.template_name, t.updated_at,
                    (SELECT COUNT(*) FROM blocks b WHERE b.training_id = t.id) AS block_count
             FROM trainings t WHERE t.created_by_coach_id = ? AND t.is_template = 1
             ORDER BY t.updated_at DESC'
        );
        $stmt->execute([$coachId]);

        Response::json(['templates' => array_map(static fn (array $t) => [
            'id' => (int) $t['id'],
            'name' => $t['template_name'],
            'blockCount' => (int) $t['block_count'],
            'updatedAt' => $t['updated_at'],
        ], $stmt->fetchAll())]);
    }

    // 2.4 "Week kopiëren": kopieert elke training uit de bronweek naar dezelfde weekdag
    // in elke gekozen doelweek, altijd als Concept (atleten zien niets tot publiceren).
    public static function copyWeek(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $input = Json::body();
        $groupId = self::nullable($input['group_id'] ?? null);
        $fromWeek = (string) ($input['from_week'] ?? '');
        $toWeeks = (array) ($input['to_weeks'] ?? []);
        $copyTimesLocation = (bool) ($input['copy_times_location'] ?? true);
        $copyNotes = (bool) ($input['copy_notes'] ?? false);

        if (preg_match('/^(\d{4})-W(\d{2})$/', $fromWeek, $m) !== 1) {
            Response::error('invalid_week', 422);
            return;
        }
        // setTime(0,0,0) is nodig: new DateTimeImmutable() pakt het huidige tijdstip, en
        // setISODate() verandert alleen de datum — zonder dit kan diff()->days per ongeluk
        // naar beneden afronden (bv. 1 dag i.p.v. 2) als het testmoment laat op de dag valt.
        $fromMonday = (new DateTimeImmutable())->setISODate((int) $m[1], (int) $m[2], 1)->setTime(0, 0, 0);

        $pdo = Database::connection();
        $sql = 'SELECT * FROM trainings WHERE created_by_coach_id = ? AND is_template = 0 AND training_date BETWEEN ? AND ?';
        $params = [$coachId, $fromMonday->format('Y-m-d'), $fromMonday->add(new DateInterval('P6D'))->format('Y-m-d')];
        if ($groupId !== null) {
            $sql .= ' AND group_id = ?';
            $params[] = $groupId;
        }
        $sourceStmt = $pdo->prepare($sql);
        $sourceStmt->execute($params);
        $sourceRows = $sourceStmt->fetchAll();

        $copiedCount = 0;
        foreach ($toWeeks as $toWeek) {
            if (preg_match('/^(\d{4})-W(\d{2})$/', (string) $toWeek, $m2) !== 1) {
                continue;
            }
            $toMonday = (new DateTimeImmutable())->setISODate((int) $m2[1], (int) $m2[2], 1)->setTime(0, 0, 0);

            foreach ($sourceRows as $source) {
                $sourceDate = new DateTimeImmutable($source['training_date']);
                $dayOffset = (int) $fromMonday->diff($sourceDate)->days;
                $targetDate = $toMonday->add(new DateInterval("P{$dayOffset}D"));

                $pdo->prepare(
                    "INSERT INTO trainings (created_by_coach_id, group_id, title, training_date, training_time, location, note_for_athletes, status)
                     VALUES (?, ?, ?, ?, ?, ?, ?, 'concept')"
                )->execute([
                    $coachId,
                    $source['group_id'],
                    $source['title'],
                    $targetDate->format('Y-m-d'),
                    $copyTimesLocation ? $source['training_time'] : null,
                    $copyTimesLocation ? $source['location'] : null,
                    $copyNotes ? $source['note_for_athletes'] : null,
                ]);
                $newId = (int) $pdo->lastInsertId();
                self::copyTrainingContent($pdo, (int) $source['id'], $newId);
                $copiedCount++;
            }
        }

        Response::json(['trainingsCopied' => $copiedCount]);
    }

    public static function create(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $input = Json::body();
        $title = trim((string) ($input['title'] ?? ''));
        if ($title === '') {
            Response::error('title_required', 422);
            return;
        }

        $pdo = Database::connection();
        $pdo->prepare(
            'INSERT INTO trainings
                (created_by_coach_id, group_id, title, training_date, training_time, end_time_estimate, location,
                 is_template, template_name, note_for_athletes, source_template_id, is_competition, expected_effort)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $coachId,
            self::nullable($input['group_id'] ?? null),
            $title,
            self::nullable($input['date'] ?? null),
            self::nullable($input['time'] ?? null),
            self::nullable($input['end_time_estimate'] ?? null),
            self::nullable($input['location'] ?? null),
            !empty($input['is_template']) ? 1 : 0,
            self::nullable($input['template_name'] ?? null),
            self::nullable($input['note_for_athletes'] ?? null),
            self::nullable($input['source_template_id'] ?? null),
            !empty($input['is_competition']) ? 1 : 0,
            self::nullable($input['expected_effort'] ?? null),
        ]);
        $trainingId = (int) $pdo->lastInsertId();

        // Sjabloon of eerdere training als basis: blokken/oefeningen/regels kopiëren.
        $sourceId = self::nullable($input['source_template_id'] ?? null) ?? self::nullable($input['copy_from_training_id'] ?? null);
        if ($sourceId !== null) {
            self::copyTrainingContent($pdo, (int) $sourceId, $trainingId);
        }

        Response::json(['id' => $trainingId], 201);
    }

    public static function show(string $id): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $training = self::fetchTraining($pdo, (int) $id, $coachId);
        if ($training === null) {
            Response::error('not_found', 404);
            return;
        }

        Response::json($training);
    }

    public static function update(string $id): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        if (!self::coachOwnsTraining($pdo, $coachId, (int) $id)) {
            Response::error('forbidden', 403);
            return;
        }

        $input = Json::body();
        $set = [];
        $params = [];
        foreach (['title' => 'title', 'training_date' => 'date', 'training_time' => 'time', 'end_time_estimate' => 'end_time_estimate', 'location' => 'location', 'note_for_athletes' => 'note_for_athletes'] as $column => $key) {
            if (array_key_exists($key, $input)) {
                $set[] = "`{$column}` = ?";
                $params[] = self::nullable($input[$key]);
            }
        }
        if (array_key_exists('is_competition', $input)) {
            $set[] = '`is_competition` = ?';
            $params[] = !empty($input['is_competition']) ? 1 : 0;
        }
        if (array_key_exists('expected_effort', $input)) {
            $set[] = '`expected_effort` = ?';
            $params[] = self::nullable($input['expected_effort']);
        }
        if ($set === []) {
            Response::json(['status' => 'ok']);
            return;
        }
        $params[] = $id;
        $pdo->prepare('UPDATE trainings SET ' . implode(', ', $set) . ' WHERE id = ?')->execute($params);

        Response::json(['status' => 'ok']);
    }

    // 2.13 Toewijzen & publiceren.
    public static function publish(string $id): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        if (!self::coachOwnsTraining($pdo, $coachId, (int) $id)) {
            Response::error('forbidden', 403);
            return;
        }

        $input = Json::body();
        $athleteIds = array_map('intval', (array) ($input['athlete_ids'] ?? []));
        $groupId = self::nullable($input['group_id'] ?? null);

        if ($groupId !== null) {
            $members = $pdo->prepare('SELECT athlete_id FROM group_members WHERE group_id = ?');
            $members->execute([$groupId]);
            $athleteIds = array_unique(array_merge($athleteIds, array_map('intval', $members->fetchAll(PDO::FETCH_COLUMN))));
        }

        $assign = $pdo->prepare(
            'INSERT IGNORE INTO training_assignments (training_id, athlete_id, source) VALUES (?, ?, ?)'
        );
        foreach ($athleteIds as $athleteId) {
            $assign->execute([$id, $athleteId, $groupId !== null ? 'group' : 'individual']);
        }

        $publishAt = self::nullable($input['publish_at'] ?? null);
        $pdo->prepare(
            "UPDATE trainings SET status = 'gepubliceerd', publish_at = ?, notify_athletes = ? WHERE id = ?"
        )->execute([$publishAt, !empty($input['notify_athletes']) ? 1 : 0, $id]);

        Response::json(['status' => 'gepubliceerd', 'athleteCount' => count($athleteIds)]);
    }

    // 2.16 Afgelasten of verplaatsen.
    public static function cancel(string $id): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }
        $pdo = Database::connection();
        if (!self::coachOwnsTraining($pdo, $coachId, (int) $id)) {
            Response::error('forbidden', 403);
            return;
        }

        $input = Json::body();
        $pdo->prepare(
            "UPDATE trainings SET status = 'afgelast', cancel_reason = ?, cancel_message = ? WHERE id = ?"
        )->execute([self::nullable($input['reason'] ?? null), self::nullable($input['message'] ?? null), $id]);

        Response::json(['status' => 'afgelast']);
    }

    public static function move(string $id): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }
        $pdo = Database::connection();
        if (!self::coachOwnsTraining($pdo, $coachId, (int) $id)) {
            Response::error('forbidden', 403);
            return;
        }

        $input = Json::body();
        $date = self::nullable($input['date'] ?? null);
        $time = self::nullable($input['time'] ?? null);
        if ($date === null) {
            Response::error('date_required', 422);
            return;
        }

        $pdo->prepare('UPDATE trainings SET training_date = ?, training_time = ? WHERE id = ?')
            ->execute([$date, $time, $id]);

        Response::json(['status' => 'ok']);
    }

    // 2.17 "Aanpassen voor één atleet": het groepsschema + eventuele aanpassingen van
    // deze ene atleet ernaast, zodat de groep het gewone schema houdt.
    public static function showForAthlete(string $id, string $athleteId): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }
        $pdo = Database::connection();
        if (!self::coachOwnsTraining($pdo, $coachId, (int) $id)) {
            Response::error('forbidden', 403);
            return;
        }

        $assignment = $pdo->prepare('SELECT id FROM training_assignments WHERE training_id = ? AND athlete_id = ?');
        $assignment->execute([$id, $athleteId]);
        $assignmentId = $assignment->fetchColumn();

        $rows = $pdo->prepare(
            'SELECT sr.id AS schema_row_id, e.name AS exercise_name, sr.volume, sr.intensity, sr.rest,
                    ao.id AS override_id, ao.action, ao.volume AS override_volume, ao.intensity AS override_intensity,
                    ao.rest AS override_rest, ao.note
             FROM schema_rows sr
             JOIN exercises e ON e.id = sr.exercise_id
             JOIN blocks b ON b.id = e.block_id
             LEFT JOIN assignment_overrides ao ON ao.schema_row_id = sr.id AND ao.training_assignment_id = ?
             WHERE b.training_id = ?
             ORDER BY b.sort_order, e.sort_order, sr.sort_order'
        );
        $rows->execute([$assignmentId ?: 0, $id]);

        Response::json(['assignmentId' => $assignmentId !== false ? (int) $assignmentId : null, 'rows' => array_map(static fn (array $r) => [
            'schemaRowId' => (int) $r['schema_row_id'],
            'exerciseName' => $r['exercise_name'],
            'volume' => $r['override_volume'] ?? $r['volume'],
            'intensity' => $r['override_intensity'] ?? $r['intensity'],
            'rest' => $r['override_rest'] ?? $r['rest'],
            'action' => $r['action'],
            'note' => $r['note'],
        ], $rows->fetchAll())]);
    }

    public static function setAthleteOverride(string $id, string $athleteId): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }
        $pdo = Database::connection();
        if (!self::coachOwnsTraining($pdo, $coachId, (int) $id)) {
            Response::error('forbidden', 403);
            return;
        }

        $input = Json::body();
        $schemaRowId = (int) ($input['schema_row_id'] ?? 0);
        $action = (string) ($input['action'] ?? '');
        if (!in_array($action, ['overgeslagen', 'vervangen', 'minder_volume', 'opmerking', 'nieuw'], true)) {
            Response::error('invalid_action', 422);
            return;
        }

        $pdo->prepare(
            "INSERT INTO training_assignments (training_id, athlete_id, source) VALUES (?, ?, 'override')
             ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)"
        )->execute([$id, $athleteId]);
        $assignmentId = (int) $pdo->lastInsertId();

        $existing = $pdo->prepare('SELECT id FROM assignment_overrides WHERE training_assignment_id = ? AND schema_row_id = ?');
        $existing->execute([$assignmentId, $schemaRowId]);
        $overrideId = $existing->fetchColumn();

        $params = [
            $action,
            self::nullable($input['volume'] ?? null),
            self::nullable($input['intensity'] ?? null),
            self::nullable($input['rest'] ?? null),
            self::nullable($input['note'] ?? null),
        ];

        if ($overrideId !== false) {
            $pdo->prepare('UPDATE assignment_overrides SET action = ?, volume = ?, intensity = ?, rest = ?, note = ? WHERE id = ?')
                ->execute([...$params, $overrideId]);
        } else {
            $pdo->prepare(
                'INSERT INTO assignment_overrides (training_assignment_id, schema_row_id, action, volume, intensity, rest, note)
                 VALUES (?, ?, ?, ?, ?, ?, ?)'
            )->execute([$assignmentId, $schemaRowId, ...$params]);
        }

        // Atleet krijgt een melding (toggle in 2.17) — echte verzending is fase 2 (web-push).
        Response::json(['status' => 'ok', 'notified' => !empty($input['notify'])]);
    }

    // --- Blokken -------------------------------------------------------------

    public static function createBlock(string $trainingId): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }
        $pdo = Database::connection();
        if (!self::coachOwnsTraining($pdo, $coachId, (int) $trainingId)) {
            Response::error('forbidden', 403);
            return;
        }

        $input = Json::body();
        $title = trim((string) ($input['title'] ?? ''));
        if ($title === '') {
            Response::error('title_required', 422);
            return;
        }

        $order = $pdo->prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 FROM blocks WHERE training_id = ?');
        $order->execute([$trainingId]);

        $pdo->prepare(
            'INSERT INTO blocks (training_id, title, block_type, strength_goal, subtitle, icon, sort_order)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $trainingId,
            $title,
            (string) ($input['block_type'] ?? 'baan'),
            self::nullable($input['strength_goal'] ?? null),
            self::nullable($input['subtitle'] ?? null),
            self::nullable($input['icon'] ?? null),
            $order->fetchColumn(),
        ]);

        Response::json(['id' => (int) $pdo->lastInsertId()], 201);
    }

    public static function deleteBlock(string $blockId): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }
        $pdo = Database::connection();
        if (!self::coachOwnsBlock($pdo, $coachId, (int) $blockId)) {
            Response::error('forbidden', 403);
            return;
        }

        $pdo->prepare('DELETE FROM blocks WHERE id = ?')->execute([$blockId]);
        Response::json(['status' => 'ok']);
    }

    // --- Oefeningen ------------------------------------------------------------

    // 2.8 "Alle series gelijk": één exercise + één schema_row, samengesteld uit sets/reps/doel.
    public static function createExercise(string $blockId): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }
        $pdo = Database::connection();
        if (!self::coachOwnsBlock($pdo, $coachId, (int) $blockId)) {
            Response::error('forbidden', 403);
            return;
        }

        $input = Json::body();
        $name = trim((string) ($input['name'] ?? ''));
        if ($name === '') {
            Response::error('name_required', 422);
            return;
        }
        $seriesMode = (string) ($input['series_mode'] ?? 'gelijk');

        $order = $pdo->prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 FROM exercises WHERE block_id = ?');
        $order->execute([$blockId]);

        $sets = self::nullable($input['sets'] ?? null);
        $reps = self::nullable($input['reps'] ?? null);
        $intensityType = self::nullable($input['intensity_type'] ?? null);
        $intensityValue = self::nullable($input['intensity_value'] ?? null);
        $contractionTypes = isset($input['contraction_types']) && is_array($input['contraction_types'])
            ? implode(',', $input['contraction_types'])
            : null;
        $rest = self::nullable($input['rest'] ?? null);

        $pdo->prepare(
            'INSERT INTO exercises (block_id, name, series_mode, sets, reps, intensity_type, intensity_value, contraction_types, sort_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([$blockId, $name, $seriesMode, $sets, $reps, $intensityType, $intensityValue, $contractionTypes, $order->fetchColumn()]);
        $exerciseId = (int) $pdo->lastInsertId();

        if ($seriesMode === 'gelijk') {
            $pdo->prepare(
                'INSERT INTO schema_rows (exercise_id, volume, intensity, rest, reps, intensity_value, sort_order)
                 VALUES (?, ?, ?, ?, ?, ?, 0)'
            )->execute([
                $exerciseId,
                self::composeVolume($sets, $reps),
                self::composeIntensity($intensityType, $intensityValue),
                $rest,
                $reps,
                $intensityValue,
            ]);
        }

        Response::json(['id' => $exerciseId], 201);
    }

    // 2.9 "Per serie": vervangt alle schema_rows van deze oefening door de opgegeven reeks.
    public static function setSeries(string $exerciseId): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }
        $pdo = Database::connection();
        if (!self::coachOwnsExercise($pdo, $coachId, (int) $exerciseId)) {
            Response::error('forbidden', 403);
            return;
        }

        $input = Json::body();
        $series = (array) ($input['series'] ?? []);
        if ($series === []) {
            Response::error('series_required', 422);
            return;
        }

        $exercise = $pdo->prepare('SELECT intensity_type FROM exercises WHERE id = ?');
        $exercise->execute([$exerciseId]);
        $intensityType = $exercise->fetchColumn() ?: null;

        $pdo->prepare("UPDATE exercises SET series_mode = 'per_serie' WHERE id = ?")->execute([$exerciseId]);
        $pdo->prepare('DELETE FROM schema_rows WHERE exercise_id = ?')->execute([$exerciseId]);

        $insert = $pdo->prepare(
            'INSERT INTO schema_rows (exercise_id, series_label, volume, intensity, rest, reps, intensity_value, sort_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        foreach (array_values($series) as $i => $row) {
            $reps = self::nullable($row['reps'] ?? null);
            $intensityValue = self::nullable($row['intensity_value'] ?? null);
            $rest = self::nullable($row['rest'] ?? null);
            $insert->execute([
                $exerciseId,
                'S' . ($i + 1),
                $reps,
                self::composeIntensity($intensityType, $intensityValue),
                $rest,
                $reps,
                $intensityValue,
                $i,
            ]);
        }

        Response::json(['status' => 'ok']);
    }

    public static function deleteExercise(string $exerciseId): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }
        $pdo = Database::connection();
        if (!self::coachOwnsExercise($pdo, $coachId, (int) $exerciseId)) {
            Response::error('forbidden', 403);
            return;
        }

        $pdo->prepare('DELETE FROM exercises WHERE id = ?')->execute([$exerciseId]);
        Response::json(['status' => 'ok']);
    }

    // --- Helpers -----------------------------------------------------------

    private static function composeVolume(?string $sets, ?string $reps): ?string
    {
        if ($sets === null && $reps === null) {
            return null;
        }
        return $sets !== null && $reps !== null ? "{$sets}×{$reps}" : ($reps ?? $sets);
    }

    private static function composeIntensity(?string $type, ?string $value): ?string
    {
        if ($value === null) {
            return null;
        }
        return match ($type) {
            'percentage_1rm' => "{$value}% 1RM",
            'kg' => "{$value} kg",
            'rpe' => "RPE {$value}",
            default => $value, // 'time' staat al geformatteerd (bv. "42-43 s")
        };
    }

    private static function copyTrainingContent(PDO $pdo, int $sourceTrainingId, int $targetTrainingId): void
    {
        $blocks = $pdo->prepare('SELECT * FROM blocks WHERE training_id = ? ORDER BY sort_order');
        $blocks->execute([$sourceTrainingId]);

        foreach ($blocks->fetchAll() as $block) {
            $pdo->prepare(
                'INSERT INTO blocks (training_id, title, block_type, strength_goal, subtitle, icon, sort_order)
                 VALUES (?, ?, ?, ?, ?, ?, ?)'
            )->execute([$targetTrainingId, $block['title'], $block['block_type'], $block['strength_goal'], $block['subtitle'], $block['icon'], $block['sort_order']]);
            $newBlockId = (int) $pdo->lastInsertId();

            $exercises = $pdo->prepare('SELECT * FROM exercises WHERE block_id = ? ORDER BY sort_order');
            $exercises->execute([$block['id']]);

            foreach ($exercises->fetchAll() as $exercise) {
                $pdo->prepare(
                    'INSERT INTO exercises (block_id, name, series_mode, sets, reps, intensity_type, intensity_value, contraction_types, sort_order)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
                )->execute([
                    $newBlockId, $exercise['name'], $exercise['series_mode'], $exercise['sets'], $exercise['reps'],
                    $exercise['intensity_type'], $exercise['intensity_value'], $exercise['contraction_types'], $exercise['sort_order'],
                ]);
                $newExerciseId = (int) $pdo->lastInsertId();

                $rows = $pdo->prepare('SELECT * FROM schema_rows WHERE exercise_id = ? ORDER BY sort_order');
                $rows->execute([$exercise['id']]);
                foreach ($rows->fetchAll() as $row) {
                    $pdo->prepare(
                        'INSERT INTO schema_rows (exercise_id, series_label, volume, intensity, rest, reps, intensity_value, sort_order)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
                    )->execute([
                        $newExerciseId, $row['series_label'], $row['volume'], $row['intensity'], $row['rest'],
                        $row['reps'], $row['intensity_value'], $row['sort_order'],
                    ]);
                }
            }
        }
    }

    /** @return array<string, mixed>|null */
    private static function fetchTraining(PDO $pdo, int $id, int $coachId): ?array
    {
        $stmt = $pdo->prepare('SELECT * FROM trainings WHERE id = ? AND created_by_coach_id = ?');
        $stmt->execute([$id, $coachId]);
        $training = $stmt->fetch();
        if ($training === false) {
            return null;
        }

        $blocks = $pdo->prepare('SELECT * FROM blocks WHERE training_id = ? ORDER BY sort_order');
        $blocks->execute([$id]);

        $result = [
            'id' => (int) $training['id'],
            'title' => $training['title'],
            'date' => $training['training_date'],
            'time' => $training['training_time'],
            'endTimeEstimate' => $training['end_time_estimate'],
            'location' => $training['location'],
            'status' => $training['status'],
            'noteForAthletes' => $training['note_for_athletes'],
            'isTemplate' => (bool) $training['is_template'],
            'templateName' => $training['template_name'],
            'isCompetition' => (bool) $training['is_competition'],
            'expectedEffort' => $training['expected_effort'] !== null ? (int) $training['expected_effort'] : null,
            'blocks' => [],
        ];

        foreach ($blocks->fetchAll() as $block) {
            $exercises = $pdo->prepare('SELECT * FROM exercises WHERE block_id = ? ORDER BY sort_order');
            $exercises->execute([$block['id']]);

            $blockOut = [
                'id' => (int) $block['id'],
                'title' => $block['title'],
                'blockType' => $block['block_type'],
                'strengthGoal' => $block['strength_goal'],
                'subtitle' => $block['subtitle'],
                'icon' => $block['icon'],
                'exercises' => [],
            ];

            foreach ($exercises->fetchAll() as $exercise) {
                $rows = $pdo->prepare('SELECT * FROM schema_rows WHERE exercise_id = ? ORDER BY sort_order');
                $rows->execute([$exercise['id']]);

                $blockOut['exercises'][] = [
                    'id' => (int) $exercise['id'],
                    'name' => $exercise['name'],
                    'seriesMode' => $exercise['series_mode'],
                    'sets' => $exercise['sets'],
                    'reps' => $exercise['reps'],
                    'intensityType' => $exercise['intensity_type'],
                    'intensityValue' => $exercise['intensity_value'],
                    'contractionTypes' => $exercise['contraction_types'] ? explode(',', $exercise['contraction_types']) : [],
                    'rows' => array_map(static fn (array $r) => [
                        'id' => (int) $r['id'],
                        'seriesLabel' => $r['series_label'],
                        'volume' => $r['volume'],
                        'intensity' => $r['intensity'],
                        'rest' => $r['rest'],
                    ], $rows->fetchAll()),
                ];
            }

            $result['blocks'][] = $blockOut;
        }

        return $result;
    }

    private static function coachOwnsTraining(PDO $pdo, int $coachId, int $trainingId): bool
    {
        $stmt = $pdo->prepare('SELECT 1 FROM trainings WHERE id = ? AND created_by_coach_id = ?');
        $stmt->execute([$trainingId, $coachId]);

        return $stmt->fetch() !== false;
    }

    private static function coachOwnsBlock(PDO $pdo, int $coachId, int $blockId): bool
    {
        $stmt = $pdo->prepare(
            'SELECT 1 FROM blocks b JOIN trainings t ON t.id = b.training_id WHERE b.id = ? AND t.created_by_coach_id = ?'
        );
        $stmt->execute([$blockId, $coachId]);

        return $stmt->fetch() !== false;
    }

    private static function coachOwnsExercise(PDO $pdo, int $coachId, int $exerciseId): bool
    {
        $stmt = $pdo->prepare(
            'SELECT 1 FROM exercises e JOIN blocks b ON b.id = e.block_id JOIN trainings t ON t.id = b.training_id
             WHERE e.id = ? AND t.created_by_coach_id = ?'
        );
        $stmt->execute([$exerciseId, $coachId]);

        return $stmt->fetch() !== false;
    }

    private static function nullable(mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        return (string) $value;
    }
}
