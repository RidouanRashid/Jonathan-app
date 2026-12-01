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
        ]);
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
