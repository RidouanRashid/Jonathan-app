<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Response;

final class LinksController
{
    public static function request(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $input = Json::body();
        $coachId = (int) ($input['coach_id'] ?? 0);

        $pdo = Database::connection();

        $coachExists = $pdo->prepare('SELECT id FROM users WHERE id = ? AND is_coach = 1');
        $coachExists->execute([$coachId]);
        if ($coachExists->fetch() === false) {
            Response::error('coach_not_found', 404);
            return;
        }

        $existing = $pdo->prepare('SELECT id, status FROM coach_athlete_links WHERE coach_id = ? AND athlete_id = ?');
        $existing->execute([$coachId, $athleteId]);
        $row = $existing->fetch();

        if ($row !== false && $row['status'] !== 'declined') {
            Response::error('link_already_exists', 409);
            return;
        }

        if ($row !== false) {
            $pdo->prepare(
                "UPDATE coach_athlete_links SET status = 'pending', initiated_by = 'athlete', created_at = NOW() WHERE id = ?"
            )->execute([$row['id']]);
        } else {
            $pdo->prepare(
                "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by) VALUES (?, ?, 'pending', 'athlete')"
            )->execute([$coachId, $athleteId]);
        }

        Response::json(['status' => 'pending'], 201);
    }

    // 4.1 "Intrekken": een atleet trekt zijn eigen nog-niet-geaccepteerde verzoek terug.
    // Bestaat de koppeling niet -> 404. Bestaat hij wel maar is hij niet van deze atleet -> 403.
    public static function cancel(string $id): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $pdo = Database::connection();

        $stmt = $pdo->prepare('SELECT athlete_id, status FROM coach_athlete_links WHERE id = ?');
        $stmt->execute([$id]);
        $row = $stmt->fetch();

        if ($row === false) {
            Response::error('not_found', 404);
            return;
        }
        if ((int) $row['athlete_id'] !== $athleteId) {
            Response::error('forbidden', 403);
            return;
        }
        if ($row['status'] !== 'pending') {
            Response::error('not_pending', 409);
            return;
        }

        $pdo->prepare('DELETE FROM coach_athlete_links WHERE id = ?')->execute([$id]);
        Response::json(['status' => 'ok']);
    }
}
