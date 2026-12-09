<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Response;
use CoachAtleet\Services\OcrTextExtractor;
use CoachAtleet\Services\PdfTextExtractor;
use CoachAtleet\Services\ScheduleRowParser;
use PDO;
use Throwable;

// Sectie 2: 2.10 Uploaden – bron kiezen, 2.11 verwerken (synchroon, zie Uitleg in code),
// 2.12 controleren, 2.13 toewijzen & publiceren, 2.14 upload beheren.
final class UploadController
{
    private const VALID_SOURCES = ['excel', 'csv', 'pdf', 'foto', 'tekst'];

    public static function create(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();

        try {
            if (!empty($_FILES['file'])) {
                [$sourceType, $filename, $rows] = self::handleFileUpload($_FILES['file'], (string) ($_POST['source_type'] ?? ''));
                // 2.19 "Uploaden – niet herkend": PDF/foto gebruiken ScheduleRowParser's
                // heuristiek op ruwe geëxtraheerde tekst — als die niets herkent (lege tekst,
                // onleesbare foto) heeft een lege "controleren"-pagina geen zin. Geldt bewust
                // niet voor tekst/excel/csv: die hebben altijd minstens de ingevoerde/
                // gestructureerde rijen, of de coach ziet direct zelf dat het veld leeg is.
                if (in_array($sourceType, ['pdf', 'foto'], true) && $rows === []) {
                    Response::error('not_recognized', 422);
                    return;
                }
            } else {
                $input = Json::body();
                $sourceType = (string) ($input['source_type'] ?? '');
                if ($sourceType === 'tekst') {
                    $filename = 'Geplakte tekst';
                    $rows = ScheduleRowParser::parse((string) ($input['text'] ?? ''));
                } elseif (in_array($sourceType, ['excel', 'csv'], true) && isset($input['rows']) && is_array($input['rows'])) {
                    // SheetJS parseert Excel/CSV al client-side (zie opdracht) — hier komen
                    // al gestructureerde rijen binnen, geen tekstherkenning nodig.
                    $filename = (string) ($input['filename'] ?? 'upload.xlsx');
                    $rows = array_map(static fn (array $r) => [
                        'raw' => (string) ($r['raw'] ?? ''),
                        'exercise' => self::str($r['exercise'] ?? null),
                        'volume' => self::str($r['volume'] ?? null),
                        'intensity' => self::str($r['intensity'] ?? null),
                        'rest' => self::str($r['rest'] ?? null),
                        'date' => self::str($r['date'] ?? null),
                        'time' => self::str($r['time'] ?? null),
                        'needsReview' => empty($r['exercise']) || empty($r['volume']) || empty($r['intensity']),
                    ], $input['rows']);
                } else {
                    Response::error('invalid_source', 422);
                    return;
                }
            }
        } catch (Throwable $e) {
            Response::error($e->getMessage() === 'ocr_not_available' ? 'ocr_not_available' : 'processing_failed', 422);
            return;
        }

        if (!in_array($sourceType, self::VALID_SOURCES, true)) {
            Response::error('invalid_source', 422);
            return;
        }

        $pdo->prepare(
            'INSERT INTO uploads (coach_id, source_type, original_filename, storage_path, status, total_trainings)
             VALUES (?, ?, ?, ?, ?, ?)'
        )->execute([$coachId, $sourceType, $filename, '', 'controleren', 0]);
        $uploadId = (int) $pdo->lastInsertId();

        $insertRow = $pdo->prepare(
            'INSERT INTO upload_rows (upload_id, raw_data, parsed_date, parsed_time, parsed_exercise, parsed_volume, parsed_intensity, parsed_rest, needs_review)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        foreach ($rows as $row) {
            $insertRow->execute([
                $uploadId,
                json_encode(['raw' => $row['raw'] ?? ''], JSON_UNESCAPED_UNICODE),
                $row['date'] ?? null,
                $row['time'] ?? null,
                $row['exercise'] ?? null,
                $row['volume'] ?? null,
                $row['intensity'] ?? null,
                $row['rest'] ?? null,
                !empty($row['needsReview']) ? 1 : 0,
            ]);
        }

        $trainingCount = self::countDistinctTrainings($pdo, $uploadId);
        $pdo->prepare('UPDATE uploads SET total_trainings = ? WHERE id = ?')->execute([$trainingCount, $uploadId]);

        Response::json(['id' => $uploadId, 'rowCount' => count($rows)], 201);
    }

    public static function show(string $id): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $upload = $pdo->prepare('SELECT * FROM uploads WHERE id = ? AND coach_id = ?');
        $upload->execute([$id, $coachId]);
        $uploadRow = $upload->fetch();
        if ($uploadRow === false) {
            Response::error('not_found', 404);
            return;
        }

        $rows = $pdo->prepare('SELECT * FROM upload_rows WHERE upload_id = ? ORDER BY parsed_date, parsed_time, id');
        $rows->execute([$id]);

        $grouped = [];
        foreach ($rows->fetchAll() as $r) {
            $key = ($r['parsed_date'] ?? 'onbekend') . '|' . ($r['parsed_time'] ?? '');
            $grouped[$key]['date'] ??= $r['parsed_date'];
            $grouped[$key]['time'] ??= $r['parsed_time'];
            $raw = json_decode((string) $r['raw_data'], true);
            $grouped[$key]['rows'][] = [
                'id' => (int) $r['id'],
                'exercise' => $r['parsed_exercise'],
                'volume' => $r['parsed_volume'],
                'intensity' => $r['parsed_intensity'],
                'rest' => $r['parsed_rest'],
                'needsReview' => (bool) $r['needs_review'],
                'rawText' => $raw['raw'] ?? null,
            ];
        }

        Response::json([
            'id' => (int) $uploadRow['id'],
            'sourceType' => $uploadRow['source_type'],
            'filename' => $uploadRow['original_filename'],
            'status' => $uploadRow['status'],
            'trainings' => array_values($grouped),
        ]);
    }

    public static function updateRow(string $rowId): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $check = $pdo->prepare(
            'SELECT ur.id FROM upload_rows ur JOIN uploads u ON u.id = ur.upload_id WHERE ur.id = ? AND u.coach_id = ?'
        );
        $check->execute([$rowId, $coachId]);
        if ($check->fetch() === false) {
            Response::error('not_found', 404);
            return;
        }

        $input = Json::body();
        $pdo->prepare(
            'UPDATE upload_rows SET parsed_date = COALESCE(:date, parsed_date), parsed_time = COALESCE(:time, parsed_time),
                parsed_exercise = COALESCE(:exercise, parsed_exercise), parsed_volume = COALESCE(:volume, parsed_volume),
                parsed_intensity = COALESCE(:intensity, parsed_intensity), parsed_rest = COALESCE(:rest, parsed_rest),
                needs_review = 0, reviewed = 1
             WHERE id = :id'
        )->execute([
            'date' => self::str($input['date'] ?? null),
            'time' => self::str($input['time'] ?? null),
            'exercise' => self::str($input['exercise'] ?? null),
            'volume' => self::str($input['volume'] ?? null),
            'intensity' => self::str($input['intensity'] ?? null),
            'rest' => self::str($input['rest'] ?? null),
            'id' => $rowId,
        ]);

        Response::json(['status' => 'ok']);
    }

    // 2.13 "Toewijzen & publiceren": zet de (eventueel gecorrigeerde) rijen om in echte
    // trainingen — één training per datum+tijd-groep, één blok, één oefening per rij.
    public static function assign(string $id): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $upload = $pdo->prepare('SELECT id FROM uploads WHERE id = ? AND coach_id = ?');
        $upload->execute([$id, $coachId]);
        if ($upload->fetch() === false) {
            Response::error('not_found', 404);
            return;
        }

        $input = Json::body();
        $groupId = self::str($input['group_id'] ?? null);
        $athleteIds = array_map('intval', (array) ($input['athlete_ids'] ?? []));
        $publishNow = (string) ($input['timing'] ?? 'direct') === 'direct';
        $fromDate = self::str($input['from_date'] ?? null);
        $toDate = self::str($input['to_date'] ?? null);

        $sql = 'SELECT DISTINCT parsed_date, parsed_time FROM upload_rows WHERE upload_id = ? AND parsed_date IS NOT NULL';
        $params = [$id];
        if ($fromDate !== null) {
            $sql .= ' AND parsed_date >= ?';
            $params[] = $fromDate;
        }
        if ($toDate !== null) {
            $sql .= ' AND parsed_date <= ?';
            $params[] = $toDate;
        }
        $groups = $pdo->prepare($sql);
        $groups->execute($params);

        $rowStmt = $pdo->prepare('SELECT * FROM upload_rows WHERE upload_id = ? AND parsed_date = ? AND (parsed_time <=> ?)');
        $created = 0;

        foreach ($groups->fetchAll() as $g) {
            $rowStmt->execute([$id, $g['parsed_date'], $g['parsed_time']]);
            $rows = $rowStmt->fetchAll();
            if ($rows === []) {
                continue;
            }

            $pdo->prepare(
                "INSERT INTO trainings (created_by_coach_id, group_id, title, training_date, training_time, status, source_upload_id)
                 VALUES (?, ?, 'Geüpload schema', ?, ?, 'concept', ?)"
            )->execute([$coachId, $groupId, $g['parsed_date'], $g['parsed_time'], $id]);
            $trainingId = (int) $pdo->lastInsertId();

            $pdo->prepare("INSERT INTO blocks (training_id, title, block_type, sort_order) VALUES (?, 'Geüpload', 'baan', 0)")
                ->execute([$trainingId]);
            $blockId = (int) $pdo->lastInsertId();

            foreach ($rows as $i => $r) {
                $pdo->prepare(
                    "INSERT INTO exercises (block_id, name, series_mode, sort_order) VALUES (?, ?, 'gelijk', ?)"
                )->execute([$blockId, $r['parsed_exercise'] ?: '(onbekende oefening)', $i]);
                $exerciseId = (int) $pdo->lastInsertId();

                $pdo->prepare(
                    'INSERT INTO schema_rows (exercise_id, volume, intensity, rest, sort_order) VALUES (?, ?, ?, ?, ?)'
                )->execute([$exerciseId, $r['parsed_volume'], $r['parsed_intensity'], $r['parsed_rest'], $i]);

                $pdo->prepare('UPDATE upload_rows SET assigned_training_id = ? WHERE id = ?')->execute([$trainingId, $r['id']]);
            }

            if ($publishNow) {
                $assignees = $athleteIds;
                if ($groupId !== null) {
                    $members = $pdo->prepare('SELECT athlete_id FROM group_members WHERE group_id = ?');
                    $members->execute([$groupId]);
                    $assignees = array_unique(array_merge($assignees, array_map('intval', $members->fetchAll(PDO::FETCH_COLUMN))));
                }
                $assign = $pdo->prepare('INSERT IGNORE INTO training_assignments (training_id, athlete_id, source) VALUES (?, ?, ?)');
                foreach ($assignees as $athleteId) {
                    $assign->execute([$trainingId, $athleteId, $groupId !== null ? 'group' : 'individual']);
                }
                $pdo->prepare("UPDATE trainings SET status = 'gepubliceerd' WHERE id = ?")->execute([$trainingId]);
            }

            $created++;
        }

        $pdo->prepare("UPDATE uploads SET status = 'toegewezen' WHERE id = ?")->execute([$id]);

        Response::json(['trainingsCreated' => $created]);
    }

    public static function index(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT id, source_type, original_filename, status, total_trainings, created_at FROM uploads WHERE coach_id = ? ORDER BY created_at DESC'
        );
        $stmt->execute([$coachId]);
        $uploads = $stmt->fetchAll();

        // 8.17 "Upload beheren" (web) toont per upload de toegewezen groep en hoeveel
        // atleten al hebben afgerond — hergebruikt trainings.source_upload_id, dat al
        // bestond voor assign(), puur als extra leesvelden (geen nieuwe mutatie).
        $groupStmt = $pdo->prepare(
            'SELECT t.group_id, g.name, (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = t.group_id) AS member_count
             FROM trainings t LEFT JOIN `groups` g ON g.id = t.group_id
             WHERE t.source_upload_id = ? AND t.group_id IS NOT NULL LIMIT 1'
        );
        $completedStmt = $pdo->prepare(
            'SELECT COUNT(*) FROM completions c JOIN trainings t ON t.id = c.training_id WHERE t.source_upload_id = ?'
        );

        Response::json(['uploads' => array_map(static function (array $u) use ($groupStmt, $completedStmt): array {
            $groupStmt->execute([$u['id']]);
            $group = $groupStmt->fetch();
            $completedStmt->execute([$u['id']]);

            return [
                'id' => (int) $u['id'],
                'sourceType' => $u['source_type'],
                'filename' => $u['original_filename'],
                'status' => $u['status'],
                'totalTrainings' => (int) $u['total_trainings'],
                'createdAt' => $u['created_at'],
                'groupName' => $group['name'] ?? null,
                'groupMemberCount' => $group ? (int) $group['member_count'] : null,
                'completedCount' => (int) $completedStmt->fetchColumn(),
            ];
        }, $uploads)]);
    }

    public static function delete(string $id): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        // Alleen concepten mogen weg; gepubliceerde trainingen trek je in via de gewone
        // training-acties (al ingevulde resultaten van atleten blijven dan bewaard).
        $stmt = $pdo->prepare(
            "DELETE t FROM trainings t JOIN uploads u ON u.id = t.source_upload_id
             WHERE u.id = ? AND u.coach_id = ? AND t.status = 'concept'"
        );
        $stmt->execute([$id, $coachId]);

        Response::json(['status' => 'ok']);
    }

    // --- Helpers -------------------------------------------------------------

    /** @return array{0: string, 1: string, 2: list<array<string, mixed>>} */
    private static function handleFileUpload(array $file, string $sourceType): array
    {
        if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            throw new \RuntimeException('upload_failed');
        }

        $storageDir = dirname(__DIR__, 2) . '/storage/uploads';
        if (!is_dir($storageDir)) {
            mkdir($storageDir, 0777, true);
        }
        $destination = $storageDir . '/' . uniqid('upload_', true) . '_' . basename((string) $file['name']);
        move_uploaded_file((string) $file['tmp_name'], $destination);

        $text = match ($sourceType) {
            'pdf' => PdfTextExtractor::extract($destination),
            'foto' => OcrTextExtractor::extract($destination),
            default => throw new \RuntimeException('invalid_source'),
        };

        return [$sourceType, (string) $file['name'], ScheduleRowParser::parse($text)];
    }

    private static function countDistinctTrainings(PDO $pdo, int $uploadId): int
    {
        $stmt = $pdo->prepare('SELECT COUNT(DISTINCT CONCAT(COALESCE(parsed_date, ""), "|", COALESCE(parsed_time, ""))) FROM upload_rows WHERE upload_id = ?');
        $stmt->execute([$uploadId]);

        return (int) $stmt->fetchColumn();
    }

    private static function str(mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        return (string) $value;
    }
}
