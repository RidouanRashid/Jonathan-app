<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Response;

// 3.3 Klachtmelding. Alleen zichtbaar voor coaches van de atleet (zie CLAUDE.md — rechten).
final class ComplaintController
{
    // 4.10 Klacht vooraf (context='vooraf') en 5.3 Klachten, onderdeel van afronden
    // (context='na_afloop', meestal met training_id erbij).
    public static function create(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }

        $input = Json::body();
        $bodyLocation = trim((string) ($input['body_location'] ?? ''));
        $painLevel = $input['pain_level'] ?? null;
        $kind = (string) ($input['kind'] ?? '');
        $context = (string) ($input['context'] ?? 'na_afloop');
        $side = (string) ($input['side'] ?? 'n.v.t.');
        $capability = $input['capability'] ?? null;

        if ($bodyLocation === '') {
            Response::error('body_location_required', 422);
            return;
        }
        if (!in_array($context, ['vooraf', 'na_afloop'], true)) {
            Response::error('invalid_context', 422);
            return;
        }
        if (!in_array($side, ['links', 'rechts', 'n.v.t.'], true)) {
            Response::error('invalid_side', 422);
            return;
        }
        if ($kind !== '' && !in_array($kind, ['plotseling', 'stijfheid', 'kramp', 'zeurend', 'oude_blessure', 'weet_niet'], true)) {
            Response::error('invalid_kind', 422);
            return;
        }
        if ($capability !== null && !in_array($capability, ['alleen_kracht', 'alleen_loopwerk', 'niets'], true)) {
            Response::error('invalid_capability', 422);
            return;
        }
        if (!is_int($painLevel) && !is_numeric($painLevel)) {
            Response::error('pain_level_required', 422);
            return;
        }
        $painLevel = (int) $painLevel;
        if ($painLevel < 0 || $painLevel > 10) {
            Response::error('invalid_pain_level', 422);
            return;
        }

        $trainingId = $input['training_id'] ?? null;
        if ($trainingId !== null) {
            $pdo = Database::connection();
            $owns = $pdo->prepare('SELECT 1 FROM training_assignments WHERE training_id = ? AND athlete_id = ?');
            $owns->execute([$trainingId, $athleteId]);
            if ($owns->fetch() === false) {
                Response::error('forbidden', 403);
                return;
            }
        }

        $pdo = Database::connection();
        $pdo->prepare(
            'INSERT INTO complaints (athlete_id, training_id, context, body_location, side, pain_level, kind, capability)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([$athleteId, $trainingId, $context, $bodyLocation, $side, $painLevel, $kind !== '' ? $kind : null, $capability]);

        Response::json(['id' => (int) $pdo->lastInsertId()], 201);
    }

    // 5.3 "Zelfde als vorige keer?" — de atleet se eigen, meest recente klacht (ongeacht
    // training/context), om de klachten-stap over te kunnen slaan met dezelfde gegevens.
    public static function latest(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            'SELECT body_location, side, pain_level, kind, created_at FROM complaints
             WHERE athlete_id = ? ORDER BY created_at DESC LIMIT 1'
        );
        $stmt->execute([$athleteId]);
        $row = $stmt->fetch();

        if ($row === false) {
            Response::json(['complaint' => null]);
            return;
        }

        Response::json(['complaint' => [
            'bodyLocation' => $row['body_location'],
            'side' => $row['side'],
            'painLevel' => (int) $row['pain_level'],
            'kind' => $row['kind'],
            'createdAt' => $row['created_at'],
        ]]);
    }

    public static function show(string $id): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            "SELECT c.*, u.name AS athlete_name, t.title AS training_title, t.training_date
             FROM complaints c
             JOIN users u ON u.id = c.athlete_id
             JOIN coach_athlete_links l ON l.athlete_id = c.athlete_id AND l.status = 'accepted'
             LEFT JOIN trainings t ON t.id = c.training_id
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
        $acknowledgedAt = $complaint['acknowledged_at'] ?? date('Y-m-d H:i:s');

        // 3.3 "Gevolgen voor planning": gepubliceerde/geplande trainingen na de klacht, om aan te passen.
        $upcoming = $pdo->prepare(
            "SELECT t.id, t.title, t.training_date, t.status
             FROM trainings t
             JOIN training_assignments ta ON ta.training_id = t.id
             WHERE ta.athlete_id = ? AND t.created_by_coach_id = ? AND t.training_date >= CURDATE()
             ORDER BY t.training_date LIMIT 5"
        );
        $upcoming->execute([$complaint['athlete_id'], $coachId]);

        // 8.19 "Eerder bij Sanne": deze atleets andere klachten, nieuwste eerst.
        $history = $pdo->prepare(
            "SELECT id, body_location, side, pain_level, created_at, acknowledged_at
             FROM complaints WHERE athlete_id = ? AND id != ? ORDER BY created_at DESC LIMIT 5"
        );
        $history->execute([$complaint['athlete_id'], $id]);

        Response::json([
            'id' => (int) $complaint['id'],
            'athleteId' => (int) $complaint['athlete_id'],
            'athleteName' => $complaint['athlete_name'],
            'context' => $complaint['context'],
            'bodyLocation' => $complaint['body_location'],
            'side' => $complaint['side'],
            'painLevel' => (int) $complaint['pain_level'],
            'kind' => $complaint['kind'],
            'capability' => $complaint['capability'],
            'createdAt' => $complaint['created_at'],
            'acknowledgedAt' => $acknowledgedAt,
            'trainingTitle' => $complaint['training_title'],
            'trainingDate' => $complaint['training_date'],
            'upcomingTrainings' => array_map(static fn (array $t) => [
                'id' => (int) $t['id'],
                'title' => $t['title'],
                'date' => $t['training_date'],
                'status' => $t['status'],
            ], $upcoming->fetchAll()),
            'history' => array_map(static fn (array $h) => [
                'id' => (int) $h['id'],
                'bodyLocation' => $h['body_location'],
                'side' => $h['side'],
                'painLevel' => (int) $h['pain_level'],
                'createdAt' => $h['created_at'],
                'acknowledgedAt' => $h['acknowledged_at'],
            ], $history->fetchAll()),
        ]);
    }
}
