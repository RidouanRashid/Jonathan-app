<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Response;

// 3.3 Klachtmelding. Alleen zichtbaar voor coaches van de atleet (zie CLAUDE.md — rechten).
final class ComplaintController
{
    public static function show(string $id): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            "SELECT c.*, u.name AS athlete_name
             FROM complaints c
             JOIN users u ON u.id = c.athlete_id
             JOIN coach_athlete_links l ON l.athlete_id = c.athlete_id AND l.status = 'accepted'
             WHERE c.id = ? AND l.coach_id = ?"
        );
        $stmt->execute([$id, $coachId]);
        $complaint = $stmt->fetch();

        if ($complaint === false) {
            Response::error('not_found', 404);
            return;
        }

        $pdo->prepare('UPDATE complaints SET acknowledged_at = COALESCE(acknowledged_at, NOW()) WHERE id = ?')
            ->execute([$id]);

        // 3.3 "Gevolgen voor planning": gepubliceerde/geplande trainingen na de klacht, om aan te passen.
        $upcoming = $pdo->prepare(
            "SELECT t.id, t.title, t.training_date, t.status
             FROM trainings t
             JOIN training_assignments ta ON ta.training_id = t.id
             WHERE ta.athlete_id = ? AND t.created_by_coach_id = ? AND t.training_date >= CURDATE()
             ORDER BY t.training_date LIMIT 5"
        );
        $upcoming->execute([$complaint['athlete_id'], $coachId]);

        Response::json([
            'id' => (int) $complaint['id'],
            'athleteId' => (int) $complaint['athlete_id'],
            'athleteName' => $complaint['athlete_name'],
            'context' => $complaint['context'],
            'bodyLocation' => $complaint['body_location'],
            'side' => $complaint['side'],
            'painLevel' => (int) $complaint['pain_level'],
            'onset' => $complaint['onset'],
            'createdAt' => $complaint['created_at'],
            'upcomingTrainings' => array_map(static fn (array $t) => [
                'id' => (int) $t['id'],
                'title' => $t['title'],
                'date' => $t['training_date'],
                'status' => $t['status'],
            ], $upcoming->fetchAll()),
        ]);
    }
}
