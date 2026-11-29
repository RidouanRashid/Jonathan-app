<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Response;

// 2.1 "Overzicht (coach)": precies de secties "Actie nodig" en "Vandaag gepland".
final class CoachOverviewController
{
    public static function show(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();

        $name = $pdo->prepare('SELECT name FROM users WHERE id = ?');
        $name->execute([$coachId]);

        $complaints = $pdo->prepare(
            "SELECT c.id, u.name AS athlete_name, c.body_location, c.side, c.pain_level
             FROM complaints c
             JOIN coach_athlete_links l ON l.athlete_id = c.athlete_id AND l.status = 'accepted'
             JOIN users u ON u.id = c.athlete_id
             WHERE l.coach_id = ?
             ORDER BY c.created_at DESC LIMIT 5"
        );
        $complaints->execute([$coachId]);

        $pendingLinks = $pdo->prepare(
            "SELECT u.name FROM coach_athlete_links l JOIN users u ON u.id = l.athlete_id
             WHERE l.coach_id = ? AND l.status = 'pending'"
        );
        $pendingLinks->execute([$coachId]);
        $pendingLinkNames = $pendingLinks->fetchAll(\PDO::FETCH_COLUMN);

        $notFilled = $pdo->prepare(
            "SELECT COUNT(*) FROM completions c
             JOIN trainings t ON t.id = c.training_id
             WHERE t.created_by_coach_id = ? AND c.status = 'niet_ingevuld'"
        );
        $notFilled->execute([$coachId]);

        $today = $pdo->prepare(
            "SELECT t.id, t.title, t.training_time, g.name AS group_name,
                    (SELECT COUNT(*) FROM training_assignments ta WHERE ta.training_id = t.id) AS athlete_count
             FROM trainings t
             LEFT JOIN `groups` g ON g.id = t.group_id
             WHERE t.created_by_coach_id = ? AND t.training_date = CURDATE() AND t.is_template = 0
             ORDER BY t.training_time"
        );
        $today->execute([$coachId]);

        Response::json([
            'coachName' => $name->fetchColumn(),
            'actionNeeded' => [
                'complaints' => array_map(static fn (array $c) => [
                    'id' => (int) $c['id'],
                    'athleteName' => $c['athlete_name'],
                    'bodyLocation' => $c['body_location'],
                    'side' => $c['side'],
                    'painLevel' => (int) $c['pain_level'],
                ], $complaints->fetchAll()),
                'pendingLinkRequests' => ['count' => count($pendingLinkNames), 'names' => $pendingLinkNames],
                'notFilledCount' => (int) $notFilled->fetchColumn(),
            ],
            'todayTrainings' => array_map(static fn (array $t) => [
                'id' => (int) $t['id'],
                'title' => $t['title'],
                'time' => $t['training_time'],
                'groupName' => $t['group_name'],
                'athleteCount' => (int) $t['athlete_count'],
            ], $today->fetchAll()),
        ]);
    }
}
