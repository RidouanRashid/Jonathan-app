<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Response;

// 3.4 Presentie. Formule exact uit Figma sectie 0.3: (gedaan + deels) ÷ (gepland − afgemeld).
final class PresenceController
{
    // 8.20 groepchips: group_id=0 is "Individueel" (atleten in geen enkele groep), anders
    // één van de coach's groups (zie group_members). Zonder group_id: alle atleten (bestaand
    // gedrag op mobiel, ongewijzigd).
    private static function athletesFor(\PDO $pdo, int $coachId, ?int $groupId): array
    {
        if ($groupId === null) {
            $stmt = $pdo->prepare(
                "SELECT u.id, u.name FROM coach_athlete_links l JOIN users u ON u.id = l.athlete_id
                 WHERE l.coach_id = ? AND l.status = 'accepted' ORDER BY u.name"
            );
            $stmt->execute([$coachId]);
            return $stmt->fetchAll();
        }
        if ($groupId === 0) {
            $stmt = $pdo->prepare(
                "SELECT u.id, u.name FROM coach_athlete_links l JOIN users u ON u.id = l.athlete_id
                 WHERE l.coach_id = ? AND l.status = 'accepted'
                 AND u.id NOT IN (SELECT athlete_id FROM group_members) ORDER BY u.name"
            );
            $stmt->execute([$coachId]);
            return $stmt->fetchAll();
        }
        $stmt = $pdo->prepare(
            "SELECT u.id, u.name FROM coach_athlete_links l JOIN users u ON u.id = l.athlete_id
             JOIN group_members gm ON gm.athlete_id = u.id AND gm.group_id = ?
             WHERE l.coach_id = ? AND l.status = 'accepted' ORDER BY u.name"
        );
        $stmt->execute([$groupId, $coachId]);
        return $stmt->fetchAll();
    }

    public static function show(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $period = (string) ($_GET['period'] ?? 'maand'); // 'week' of 'maand'
        $groupId = isset($_GET['group_id']) && $_GET['group_id'] !== '' ? (int) $_GET['group_id'] : null;
        $pdo = Database::connection();

        $dateFilter = $period === 'week'
            ? 't.training_date >= DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)'
            : "t.training_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')";

        $athletes = self::athletesFor($pdo, $coachId, $groupId);

        $countsStmt = $pdo->prepare(
            "SELECT c.status, COUNT(*) AS n
             FROM completions c
             JOIN trainings t ON t.id = c.training_id
             WHERE t.created_by_coach_id = ? AND c.athlete_id = ? AND {$dateFilter}
             GROUP BY c.status"
        );

        $rows = [];
        foreach ($athletes as $athlete) {
            $countsStmt->execute([$coachId, $athlete['id']]);
            $counts = array_fill_keys(['gedaan', 'deels', 'gestopt', 'niet_gedaan', 'afgemeld', 'niet_ingevuld'], 0);
            foreach ($countsStmt->fetchAll() as $row) {
                $counts[$row['status']] = (int) $row['n'];
            }

            $planned = array_sum($counts);
            $denominator = $planned - $counts['afgemeld'];
            $percentage = $denominator > 0 ? (int) round((($counts['gedaan'] + $counts['deels']) / $denominator) * 100) : null;

            $rows[] = [
                'athleteId' => (int) $athlete['id'],
                'athleteName' => $athlete['name'],
                'counts' => $counts,
                'percentage' => $percentage,
            ];
        }

        $withPercentage = array_filter($rows, static fn (array $r) => $r['percentage'] !== null);
        $average = $withPercentage !== []
            ? (int) round(array_sum(array_column($withPercentage, 'percentage')) / count($withPercentage))
            : null;

        Response::json([
            'period' => $period,
            'averagePercentage' => $average,
            'totalAfgemeld' => array_sum(array_map(static fn (array $r) => $r['counts']['afgemeld'], $rows)),
            'totalNietIngevuld' => array_sum(array_map(static fn (array $r) => $r['counts']['niet_ingevuld'], $rows)),
            'athletes' => $rows,
        ]);
    }

    // 3.4 "Exporteren (CSV)" — zelfde data als show(), als downloadbaar bestand.
    public static function exportCsv(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $period = (string) ($_GET['period'] ?? 'maand');
        $groupId = isset($_GET['group_id']) && $_GET['group_id'] !== '' ? (int) $_GET['group_id'] : null;
        $pdo = Database::connection();

        $dateFilter = $period === 'week'
            ? 't.training_date >= DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)'
            : "t.training_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')";

        $athletes = self::athletesFor($pdo, $coachId, $groupId);

        $countsStmt = $pdo->prepare(
            "SELECT c.status, COUNT(*) AS n
             FROM completions c
             JOIN trainings t ON t.id = c.training_id
             WHERE t.created_by_coach_id = ? AND c.athlete_id = ? AND {$dateFilter}
             GROUP BY c.status"
        );

        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="presentie-' . $period . '.csv"');
        $out = fopen('php://output', 'w');
        fputcsv($out, ['Naam', 'Gedaan', 'Deels', 'Gestopt', 'Niet gedaan', 'Afgemeld', 'Niet ingevuld', 'Presentie %'], ';');

        foreach ($athletes as $athlete) {
            $countsStmt->execute([$coachId, $athlete['id']]);
            $counts = array_fill_keys(['gedaan', 'deels', 'gestopt', 'niet_gedaan', 'afgemeld', 'niet_ingevuld'], 0);
            foreach ($countsStmt->fetchAll() as $row) {
                $counts[$row['status']] = (int) $row['n'];
            }
            $planned = array_sum($counts);
            $denominator = $planned - $counts['afgemeld'];
            $percentage = $denominator > 0 ? (int) round((($counts['gedaan'] + $counts['deels']) / $denominator) * 100) : null;

            fputcsv($out, [
                $athlete['name'], $counts['gedaan'], $counts['deels'], $counts['gestopt'],
                $counts['niet_gedaan'], $counts['afgemeld'], $counts['niet_ingevuld'],
                $percentage ?? '',
            ], ';');
        }
        fclose($out);
    }
}
