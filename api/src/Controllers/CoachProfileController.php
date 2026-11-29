<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Response;

// 3.11 Profiel coach.
final class CoachProfileController
{
    // Vaste lijst zoals getoond op 3.11 (geen vrije tekst meer).
    private const DISCIPLINES = ['Sprint', 'Horden', 'Kracht & conditie', 'Midden/lang', 'Springen', 'Werpen'];

    public static function show(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT u.name, u.email, cp.club_name, cp.code, cp.visibility, cp.disciplines,
                    ns.complaint_alerts, ns.daily_summary
             FROM users u
             JOIN coach_profiles cp ON cp.user_id = u.id
             LEFT JOIN notification_settings ns ON ns.user_id = u.id
             WHERE u.id = ?'
        );
        $stmt->execute([$coachId]);
        $row = $stmt->fetch();

        Response::json([
            'name' => $row['name'],
            'email' => $row['email'],
            'clubName' => $row['club_name'],
            'code' => $row['code'],
            'visibility' => $row['visibility'],
            'disciplines' => $row['disciplines'] ? explode(',', $row['disciplines']) : [],
            'availableDisciplines' => self::DISCIPLINES,
            'notifications' => [
                'complaintAlerts' => (bool) ($row['complaint_alerts'] ?? true),
                'dailySummary' => (bool) ($row['daily_summary'] ?? true),
            ],
        ]);
    }

    public static function update(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $input = Json::body();
        $pdo = Database::connection();

        if (array_key_exists('club_name', $input) || array_key_exists('visibility', $input) || array_key_exists('disciplines', $input)) {
            $disciplines = null;
            if (array_key_exists('disciplines', $input) && is_array($input['disciplines'])) {
                $disciplines = implode(',', array_values(array_intersect($input['disciplines'], self::DISCIPLINES)));
            }

            $pdo->prepare(
                'UPDATE coach_profiles SET
                    club_name = COALESCE(:club_name, club_name),
                    visibility = COALESCE(:visibility, visibility),
                    disciplines = COALESCE(:disciplines, disciplines)
                 WHERE user_id = :user_id'
            )->execute([
                'club_name' => $input['club_name'] ?? null,
                'visibility' => $input['visibility'] ?? null,
                'disciplines' => $disciplines,
                'user_id' => $coachId,
            ]);
        }

        if (array_key_exists('complaint_alerts', $input) || array_key_exists('daily_summary', $input)) {
            // Eerst zorgen dat de rij bestaat (met de kolom-defaults), dan alleen de
            // meegestuurde velden bijwerken — zo blijft een weggelaten veld ongewijzigd.
            $pdo->prepare('INSERT IGNORE INTO notification_settings (user_id) VALUES (?)')->execute([$coachId]);

            $sets = [];
            $params = [];
            if (array_key_exists('complaint_alerts', $input)) {
                $sets[] = 'complaint_alerts = ?';
                $params[] = (int) (bool) $input['complaint_alerts'];
            }
            if (array_key_exists('daily_summary', $input)) {
                $sets[] = 'daily_summary = ?';
                $params[] = (int) (bool) $input['daily_summary'];
            }
            $params[] = $coachId;
            $pdo->prepare('UPDATE notification_settings SET ' . implode(', ', $sets) . ' WHERE user_id = ?')->execute($params);
        }

        Response::json(['status' => 'ok']);
    }

    // 3.11 "Wissel naar atleet": toont of dit account ook atleet is (voor de knop).
    public static function switchRole(): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }

        $input = Json::body();
        $role = (string) ($input['role'] ?? '');
        if (!in_array($role, ['coach', 'athlete'], true)) {
            Response::error('invalid_role', 422);
            return;
        }

        $pdo = Database::connection();
        $check = $pdo->prepare('SELECT is_coach, is_athlete FROM users WHERE id = ?');
        $check->execute([$userId]);
        $user = $check->fetch();

        if (($role === 'coach' && !$user['is_coach']) || ($role === 'athlete' && !$user['is_athlete'])) {
            Response::error('role_not_available', 422);
            return;
        }

        $pdo->prepare('UPDATE users SET active_role = ? WHERE id = ?')->execute([$role, $userId]);
        Response::json(['status' => 'ok']);
    }
}
