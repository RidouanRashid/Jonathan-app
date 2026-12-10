<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Response;

final class CoachController
{
    // 4.1 Coach zoeken: zoekt op naam/club, filtert optioneel op discipline, en geeft per
    // coach de koppelstatus voor DEZE atleet mee (none/pending/accepted) voor de juiste knop.
    public static function search(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $query = trim((string) ($_GET['q'] ?? ''));
        $discipline = trim((string) ($_GET['discipline'] ?? ''));

        $pdo = Database::connection();

        $sql = "SELECT u.id, u.name, cp.club_name, cp.disciplines,
                       (SELECT COUNT(*) FROM coach_athlete_links l2
                        WHERE l2.coach_id = u.id AND l2.status = 'accepted') AS athlete_count,
                       l.id AS link_id, l.status AS link_status
                FROM users u
                JOIN coach_profiles cp ON cp.user_id = u.id
                LEFT JOIN coach_athlete_links l ON l.coach_id = u.id AND l.athlete_id = ?
                WHERE u.is_coach = 1 AND cp.approval_status = 'approved'";
        $params = [$athleteId];

        if ($query !== '') {
            $sql .= ' AND (u.name LIKE ? OR cp.club_name LIKE ?)';
            $params[] = "%{$query}%";
            $params[] = "%{$query}%";
        }
        if ($discipline !== '') {
            $sql .= ' AND cp.disciplines LIKE ?';
            $params[] = "%{$discipline}%";
        }

        $sql .= ' ORDER BY u.name';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);

        $coaches = array_map(static fn (array $row): array => self::format($row), $stmt->fetchAll());

        Response::json(['coaches' => $coaches]);
    }

    // 4.1 "Heb je een coachcode?": zoekt één coach op zijn persoonlijke code.
    public static function byCode(string $code): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $pdo = Database::connection();

        $stmt = $pdo->prepare(
            "SELECT u.id, u.name, cp.club_name, cp.disciplines,
                    (SELECT COUNT(*) FROM coach_athlete_links l2
                     WHERE l2.coach_id = u.id AND l2.status = 'accepted') AS athlete_count,
                    l.id AS link_id, l.status AS link_status
             FROM users u
             JOIN coach_profiles cp ON cp.user_id = u.id
             LEFT JOIN coach_athlete_links l ON l.coach_id = u.id AND l.athlete_id = :athleteId
             WHERE cp.code = :code AND cp.approval_status = 'approved'"
        );
        $stmt->execute(['athleteId' => $athleteId, 'code' => $code]);
        $coach = $stmt->fetch();

        if ($coach === false) {
            Response::error('coach_not_found', 404);
            return;
        }

        Response::json(self::format($coach));
    }

    /** @param array<string, mixed> $row */
    private static function format(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'name' => $row['name'],
            'clubName' => $row['club_name'],
            'disciplines' => $row['disciplines'] !== null && $row['disciplines'] !== ''
                ? explode(',', $row['disciplines'])
                : [],
            'athleteCount' => (int) $row['athlete_count'],
            'linkStatus' => $row['link_status'] ?? 'none',
            'linkId' => $row['link_id'] !== null ? (int) $row['link_id'] : null,
        ];
    }
}
