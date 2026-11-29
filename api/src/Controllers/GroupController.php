<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Response;

final class GroupController
{
    public static function index(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            "SELECT g.id, g.name, g.discipline,
                    (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) AS member_count
             FROM `groups` g
             WHERE g.owner_coach_id = ? OR g.id IN (SELECT group_id FROM group_coaches WHERE coach_id = ?)
             ORDER BY g.name"
        );
        $stmt->execute([$coachId, $coachId]);

        Response::json(['groups' => array_map(static fn (array $g) => [
            'id' => (int) $g['id'],
            'name' => $g['name'],
            'discipline' => $g['discipline'],
            'memberCount' => (int) $g['member_count'],
        ], $stmt->fetchAll())]);
    }

    public static function create(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $input = Json::body();
        $name = trim((string) ($input['name'] ?? ''));
        if ($name === '') {
            Response::error('name_required', 422);
            return;
        }

        $pdo = Database::connection();
        $pdo->prepare('INSERT INTO `groups` (owner_coach_id, name, discipline) VALUES (?, ?, ?)')
            ->execute([$coachId, $name, self::nullable($input['discipline'] ?? null)]);

        Response::json(['id' => (int) $pdo->lastInsertId()], 201);
    }

    public static function show(string $id): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        if (!self::coachCanAccessGroup($pdo, $coachId, (int) $id)) {
            Response::error('forbidden', 403);
            return;
        }

        $group = $pdo->prepare('SELECT id, name, discipline, reminder_enabled, complaint_notify_enabled FROM `groups` WHERE id = ?');
        $group->execute([$id]);
        $groupRow = $group->fetch();

        $members = $pdo->prepare(
            'SELECT u.id, u.name, ap.discipline
             FROM group_members gm JOIN users u ON u.id = gm.athlete_id
             LEFT JOIN athlete_profiles ap ON ap.user_id = u.id
             WHERE gm.group_id = ? ORDER BY u.name'
        );
        $members->execute([$id]);

        Response::json([
            'id' => (int) $groupRow['id'],
            'name' => $groupRow['name'],
            'discipline' => $groupRow['discipline'],
            'reminderEnabled' => (bool) $groupRow['reminder_enabled'],
            'complaintNotifyEnabled' => (bool) $groupRow['complaint_notify_enabled'],
            'members' => array_map(static fn (array $m) => [
                'id' => (int) $m['id'],
                'name' => $m['name'],
                'discipline' => $m['discipline'],
            ], $members->fetchAll()),
        ]);
    }

    public static function update(string $id): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        if (!self::coachCanAccessGroup($pdo, $coachId, (int) $id)) {
            Response::error('forbidden', 403);
            return;
        }

        $input = Json::body();
        $name = trim((string) ($input['name'] ?? ''));
        if ($name === '') {
            Response::error('name_required', 422);
            return;
        }

        // 3.10 "Standaard voor deze groep": herinnering afronden + melding bij klacht.
        // COALESCE behoudt de huidige waarde als het veld niet is meegestuurd.
        $pdo->prepare(
            'UPDATE `groups` SET name = :name,
                reminder_enabled = COALESCE(:reminder_enabled, reminder_enabled),
                complaint_notify_enabled = COALESCE(:complaint_notify_enabled, complaint_notify_enabled)
             WHERE id = :id'
        )->execute([
            'name' => $name,
            'reminder_enabled' => array_key_exists('reminder_enabled', $input) ? (int) (bool) $input['reminder_enabled'] : null,
            'complaint_notify_enabled' => array_key_exists('complaint_notify_enabled', $input) ? (int) (bool) $input['complaint_notify_enabled'] : null,
            'id' => $id,
        ]);
        Response::json(['status' => 'ok']);
    }

    public static function removeMember(string $id, string $athleteId): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        if (!self::coachCanAccessGroup($pdo, $coachId, (int) $id)) {
            Response::error('forbidden', 403);
            return;
        }

        $pdo->prepare('DELETE FROM group_members WHERE group_id = ? AND athlete_id = ?')->execute([$id, $athleteId]);
        Response::json(['status' => 'ok']);
    }

    // 3.12 "Atleten uitnodigen": blijvende join-link/QR per groep — instant toegevoegd, geen verzoek.
    public static function joinLink(string $id): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        if (!self::coachCanAccessGroup($pdo, $coachId, (int) $id)) {
            Response::error('forbidden', 403);
            return;
        }

        $stmt = $pdo->prepare('SELECT code FROM group_join_links WHERE group_id = ?');
        $stmt->execute([$id]);
        $code = $stmt->fetchColumn();

        if ($code === false) {
            $coachCode = $pdo->prepare('SELECT code FROM coach_profiles WHERE user_id = ?');
            $coachCode->execute([$coachId]);
            $prefix = (string) $coachCode->fetchColumn();

            $exists = $pdo->prepare('SELECT 1 FROM group_join_links WHERE code = ?');
            do {
                $code = $prefix . '-' . str_pad((string) random_int(0, 9999), 4, '0', STR_PAD_LEFT);
                $exists->execute([$code]);
            } while ($exists->fetch() !== false);

            $pdo->prepare('INSERT INTO group_join_links (group_id, code) VALUES (?, ?)')->execute([$id, $code]);
        }

        Response::json(['code' => $code, 'url' => '/j/' . $code]);
    }

    public static function joinByCode(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }

        $input = Json::body();
        $code = trim((string) ($input['code'] ?? ''));

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT gjl.group_id, g.owner_coach_id FROM group_join_links gjl
             JOIN `groups` g ON g.id = gjl.group_id WHERE gjl.code = ?'
        );
        $stmt->execute([$code]);
        $row = $stmt->fetch();

        if ($row === false) {
            Response::error('group_not_found', 404);
            return;
        }

        $pdo->prepare('INSERT IGNORE INTO group_members (group_id, athlete_id) VALUES (?, ?)')
            ->execute([$row['group_id'], $athleteId]);

        // Instant-accept: ook direct een geaccepteerde coach-atleet-koppeling (3.12-Uitleg).
        $pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at)
             VALUES (?, ?, 'accepted', 'coach', NOW())
             ON DUPLICATE KEY UPDATE status = 'accepted', accepted_at = NOW()"
        )->execute([$row['owner_coach_id'], $athleteId]);

        Response::json(['groupId' => (int) $row['group_id']], 201);
    }

    public static function coachCanAccessGroup(\PDO $pdo, int $coachId, int $groupId): bool
    {
        $stmt = $pdo->prepare(
            'SELECT 1 FROM `groups` WHERE id = ? AND (owner_coach_id = ? OR id IN
                (SELECT group_id FROM group_coaches WHERE coach_id = ?))'
        );
        $stmt->execute([$groupId, $coachId, $coachId]);

        return $stmt->fetch() !== false;
    }

    private static function nullable(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }
        $value = trim((string) $value);

        return $value === '' ? null : $value;
    }
}
