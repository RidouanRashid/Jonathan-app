<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Response;

// 5.13 Profiel, 5.20 Privacy & account (atleet-specifiek deel), 5.22 Instellingen.
final class AthleteProfileController
{
    public static function show(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $pdo = Database::connection();

        $user = $pdo->prepare('SELECT name, discipline FROM users u JOIN athlete_profiles ap ON ap.user_id = u.id WHERE u.id = ?');
        $user->execute([$athleteId]);
        $row = $user->fetch();

        $coaches = $pdo->prepare(
            "SELECT u.id, u.name, cp.disciplines, l.accepted_at
             FROM coach_athlete_links l
             JOIN users u ON u.id = l.coach_id
             JOIN coach_profiles cp ON cp.user_id = u.id
             WHERE l.athlete_id = ? AND l.status = 'accepted' ORDER BY l.accepted_at"
        );
        $coaches->execute([$athleteId]);

        Response::json([
            'name' => $row['name'],
            'discipline' => $row['discipline'],
            'coaches' => array_map(static fn (array $c) => [
                'id' => (int) $c['id'],
                'name' => $c['name'],
                'disciplines' => $c['disciplines'] ? explode(',', $c['disciplines']) : [],
                'since' => $c['accepted_at'],
            ], $coaches->fetchAll()),
            'kmPerWeek' => self::kmPerWeek($pdo, $athleteId),
        ]);
    }

    // 5.10 "Kilometers per week" — telt alleen afgeronde `intensity_type = 'time'`-oefeningen
    // (track/duurlopen, nooit kracht) mee, en alleen reps van 800m of langer ("voor 800m+" in
    // Figma): korte tempo-herhalingen (bv. 4×300m) horen niet bij het km-opbouw-cijfer. Geen
    // nieuw schema-veld nodig — `exercises.reps`/`schema_rows.reps` is voor dit oefeningtype
    // altijd al een platte afstand ("300m", "1000m"), nooit iets anders.
    private static function kmPerWeek(\PDO $pdo, int $athleteId): array
    {
        $stmt = $pdo->prepare(
            "SELECT t.training_date, e.sets, sr.reps
             FROM completions c
             JOIN trainings t ON t.id = c.training_id
             JOIN blocks b ON b.training_id = t.id
             JOIN exercises e ON e.block_id = b.id
             JOIN schema_rows sr ON sr.exercise_id = e.id
             WHERE c.athlete_id = ? AND c.status IN ('gedaan', 'deels')
                   AND e.intensity_type = 'time'
                   AND t.training_date >= DATE_SUB(CURDATE(), INTERVAL 6 WEEK)"
        );
        $stmt->execute([$athleteId]);

        $metersPerWeek = [];
        foreach ($stmt->fetchAll() as $row) {
            if ($row['reps'] === null || preg_match('/^(\d+(?:[.,]\d+)?)\s*m?$/i', trim($row['reps']), $m) !== 1) {
                continue;
            }
            $distance = (float) str_replace(',', '.', $m[1]);
            if ($distance < 800) {
                continue;
            }
            $sets = $row['sets'] !== null ? (int) $row['sets'] : 1;
            $weekKey = (new \DateTimeImmutable($row['training_date']))->format('o-W');
            $metersPerWeek[$weekKey] = ($metersPerWeek[$weekKey] ?? 0) + $distance * $sets;
        }

        $weeks = [];
        for ($i = 5; $i >= 0; $i--) {
            $d = (new \DateTimeImmutable())->modify("-{$i} week");
            $weeks[] = [
                'week' => 'w' . $d->format('W'),
                'km' => round(($metersPerWeek[$d->format('o-W')] ?? 0) / 1000, 1),
            ];
        }
        return $weeks;
    }

    public static function getSettings(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        Response::json(self::settingsPayload(Database::connection(), $athleteId));
    }

    public static function updateSettings(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $pdo = Database::connection();
        $input = Json::body();

        $fields = ['after_training', 'reminder_21h', 'new_schedule', 'calendar_sync_enabled', 'face_id_enabled'];
        $set = [];
        $params = [];
        foreach ($fields as $field) {
            if (array_key_exists($field, $input)) {
                $set[] = "`{$field}` = ?";
                $params[] = !empty($input[$field]) ? 1 : 0;
            }
        }
        if ($set !== []) {
            $pdo->prepare('INSERT IGNORE INTO notification_settings (user_id) VALUES (?)')->execute([$athleteId]);
            $params[] = $athleteId;
            $pdo->prepare('UPDATE notification_settings SET ' . implode(', ', $set) . ' WHERE user_id = ?')->execute($params);
        }
        if (array_key_exists('theme_preference', $input) && in_array($input['theme_preference'], ['licht', 'donker', 'systeem'], true)) {
            $pdo->prepare('UPDATE users SET theme_preference = ? WHERE id = ?')->execute([$input['theme_preference'], $athleteId]);
        }

        Response::json(self::settingsPayload($pdo, $athleteId));
    }

    private static function settingsPayload(\PDO $pdo, int $athleteId): array
    {
        $row = $pdo->prepare(
            'SELECT ns.after_training, ns.reminder_21h, ns.new_schedule, ns.calendar_sync_enabled, ns.face_id_enabled, u.theme_preference
             FROM users u LEFT JOIN notification_settings ns ON ns.user_id = u.id WHERE u.id = ?'
        );
        $row->execute([$athleteId]);
        $data = $row->fetch();

        return [
            'afterTraining' => (bool) ($data['after_training'] ?? true),
            'eveningReminder' => (bool) ($data['reminder_21h'] ?? true),
            'newSchedule' => (bool) ($data['new_schedule'] ?? true),
            'calendarSyncEnabled' => (bool) ($data['calendar_sync_enabled'] ?? true),
            'faceIdEnabled' => (bool) ($data['face_id_enabled'] ?? true),
            'themePreference' => $data['theme_preference'],
        ];
    }

    public static function getPrivacySettings(): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }
        Response::json(self::privacyPayload(Database::connection(), $userId));
    }

    public static function updatePrivacySettings(): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }
        $pdo = Database::connection();
        $input = Json::body();
        if (array_key_exists('store_complaints', $input)) {
            $pdo->prepare('UPDATE athlete_profiles SET store_complaints = ? WHERE user_id = ?')
                ->execute([!empty($input['store_complaints']) ? 1 : 0, $userId]);
        }

        Response::json(self::privacyPayload($pdo, $userId));
    }

    private static function privacyPayload(\PDO $pdo, int $userId): array
    {
        $row = $pdo->prepare(
            'SELECT ap.store_complaints, u.parent_email, u.parent_consent_at
             FROM users u LEFT JOIN athlete_profiles ap ON ap.user_id = u.id WHERE u.id = ?'
        );
        $row->execute([$userId]);
        $data = $row->fetch();

        return [
            'storeComplaints' => (bool) ($data['store_complaints'] ?? true),
            'parentEmail' => $data['parent_email'],
            'parentConsentAt' => $data['parent_consent_at'],
        ];
    }
}
