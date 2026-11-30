<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Response;

// 3.7 Atleten, 3.8 Atleetprofiel.
final class AthleteController
{
    public static function index(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();

        $groups = $pdo->prepare('SELECT id, name FROM `groups` WHERE owner_coach_id = ? ORDER BY name');
        $groups->execute([$coachId]);

        $members = $pdo->prepare(
            "SELECT u.id, u.name, ap.discipline,
                    (SELECT 1 FROM complaints c WHERE c.athlete_id = u.id AND c.acknowledged_at IS NULL LIMIT 1) AS has_new_complaint
             FROM group_members gm JOIN users u ON u.id = gm.athlete_id
             LEFT JOIN athlete_profiles ap ON ap.user_id = u.id
             WHERE gm.group_id = ? ORDER BY u.name"
        );

        $groupedOut = [];
        $seenAthleteIds = [];
        foreach ($groups->fetchAll() as $group) {
            $members->execute([$group['id']]);
            $rows = $members->fetchAll();
            foreach ($rows as $r) {
                $seenAthleteIds[] = (int) $r['id'];
            }
            $groupedOut[] = [
                'groupId' => (int) $group['id'],
                'groupName' => $group['name'],
                'athletes' => array_map(static fn (array $r) => [
                    'id' => (int) $r['id'],
                    'name' => $r['name'],
                    'discipline' => $r['discipline'],
                    'hasNewComplaint' => (bool) $r['has_new_complaint'],
                ], $rows),
            ];
        }

        // Atleten zonder groep ("Individueel" in Figma 3.7).
        $allLinked = $pdo->prepare(
            "SELECT u.id, u.name, ap.discipline,
                    (SELECT 1 FROM complaints c WHERE c.athlete_id = u.id AND c.acknowledged_at IS NULL LIMIT 1) AS has_new_complaint
             FROM coach_athlete_links l JOIN users u ON u.id = l.athlete_id
             LEFT JOIN athlete_profiles ap ON ap.user_id = u.id
             WHERE l.coach_id = ? AND l.status = 'accepted' ORDER BY u.name"
        );
        $allLinked->execute([$coachId]);
        $unassigned = array_filter($allLinked->fetchAll(), static fn (array $r) => !in_array((int) $r['id'], $seenAthleteIds, true));

        if ($unassigned !== []) {
            $groupedOut[] = [
                'groupId' => null,
                'groupName' => 'Individueel',
                'athletes' => array_map(static fn (array $r) => [
                    'id' => (int) $r['id'],
                    'name' => $r['name'],
                    'discipline' => $r['discipline'],
                    'hasNewComplaint' => (bool) $r['has_new_complaint'],
                ], array_values($unassigned)),
            ];
        }

        Response::json(['groups' => $groupedOut]);
    }

    public static function show(string $athleteId): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $link = $pdo->prepare("SELECT 1 FROM coach_athlete_links WHERE coach_id = ? AND athlete_id = ? AND status = 'accepted'");
        $link->execute([$coachId, $athleteId]);
        if ($link->fetch() === false) {
            Response::error('forbidden', 403);
            return;
        }

        $athlete = $pdo->prepare('SELECT u.name, ap.discipline FROM users u LEFT JOIN athlete_profiles ap ON ap.user_id = u.id WHERE u.id = ?');
        $athlete->execute([$athleteId]);
        $athleteRow = $athlete->fetch();
        if ($athleteRow === false) {
            Response::error('not_found', 404);
            return;
        }

        $prs = $pdo->prepare('SELECT exercise_name, value, achieved_at FROM prs WHERE athlete_id = ? ORDER BY achieved_at DESC LIMIT 5');
        $prs->execute([$athleteId]);

        $recent = $pdo->prepare(
            "SELECT c.id, c.status, c.perceived_effort, t.title, t.training_date
             FROM completions c JOIN trainings t ON t.id = c.training_id
             WHERE c.athlete_id = ? AND t.created_by_coach_id = ?
             ORDER BY t.training_date DESC LIMIT 10"
        );
        $recent->execute([$athleteId, $coachId]);

        Response::json([
            'progressChart' => self::progressChart($pdo, (int) $athleteId, $coachId),
            'id' => (int) $athleteId,
            'name' => $athleteRow['name'],
            'discipline' => $athleteRow['discipline'],
            'prs' => array_map(static fn (array $p) => [
                'exerciseName' => $p['exercise_name'],
                'value' => $p['value'],
                'achievedAt' => $p['achieved_at'],
            ], $prs->fetchAll()),
            'recentTrainings' => array_map(static fn (array $c) => [
                'completionId' => (int) $c['id'],
                'title' => $c['title'],
                'date' => $c['training_date'],
                'status' => $c['status'],
                'perceivedEffort' => $c['perceived_effort'] !== null ? (int) $c['perceived_effort'] : null,
            ], $recent->fetchAll()),
        ]);
    }

    // 3.8 "{Oefening} · gemiddelde" staafdiagram: de meest-getrainde oefening van deze
    // atleet (bij deze coach), gemiddelde per week over de laatste 6 weken waarin een
    // resultaat is ingevuld. `result_value` is vrije tekst (bv. "42,6 s") — het eerste
    // getal erin wordt geparseerd, net als de PR-percentage-rekenhulp (5.11) doet.
    private static function progressChart(\PDO $pdo, int $athleteId, int $coachId): ?array
    {
        $top = $pdo->prepare(
            "SELECT e.name, COUNT(*) AS n
             FROM completion_results cr
             JOIN schema_rows sr ON sr.id = cr.schema_row_id
             JOIN exercises e ON e.id = sr.exercise_id
             JOIN completions c ON c.id = cr.completion_id
             JOIN trainings t ON t.id = c.training_id
             WHERE c.athlete_id = ? AND t.created_by_coach_id = ?
               AND cr.result_value IS NOT NULL AND cr.result_value != ''
             GROUP BY e.name ORDER BY n DESC LIMIT 1"
        );
        $top->execute([$athleteId, $coachId]);
        $topRow = $top->fetch();
        if ($topRow === false) {
            return null;
        }

        $results = $pdo->prepare(
            "SELECT t.training_date, cr.result_value
             FROM completion_results cr
             JOIN schema_rows sr ON sr.id = cr.schema_row_id
             JOIN exercises e ON e.id = sr.exercise_id
             JOIN completions c ON c.id = cr.completion_id
             JOIN trainings t ON t.id = c.training_id
             WHERE c.athlete_id = ? AND t.created_by_coach_id = ? AND e.name = ?
               AND cr.result_value IS NOT NULL AND cr.result_value != ''
             ORDER BY t.training_date"
        );
        $results->execute([$athleteId, $coachId, $topRow['name']]);

        $byWeek = [];
        foreach ($results->fetchAll() as $r) {
            if (preg_match('/-?\d+(?:[.,]\d+)?/', (string) $r['result_value'], $m) !== 1) {
                continue;
            }
            $weekKey = (new \DateTimeImmutable($r['training_date']))->format('o-\WW');
            $byWeek[$weekKey][] = (float) str_replace(',', '.', $m[0]);
        }
        if ($byWeek === []) {
            return null;
        }

        $weekKeys = array_slice(array_keys($byWeek), -6);

        return [
            'exerciseName' => $topRow['name'],
            'weeks' => array_map(static fn (string $wk) => [
                'week' => $wk,
                'average' => round(array_sum($byWeek[$wk]) / count($byWeek[$wk]), 1),
            ], $weekKeys),
        ];
    }
}
