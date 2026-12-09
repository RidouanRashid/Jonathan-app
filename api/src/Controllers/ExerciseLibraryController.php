<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Response;
use CoachAtleet\Services\StandardExerciseLibrary;

// 2.18/8.30 "Oefening kiezen": zoeken/filteren in een "Standaard" (vaste, code-gebaseerde,
// zie StandardExerciseLibrary) + "Club" (door coaches toegevoegd, in `exercise_library`)
// bibliotheek. "Club" is gescoped op `coach_profiles.club_name` (zelfde vrije-tekst-matching
// als CoachController::search() al gebruikt om coaches op club te vinden) — coaches zonder
// club_name zien alleen hun eigen toevoegingen.
final class ExerciseLibraryController
{
    private const CATEGORIES = ['kracht', 'sprint', 'plyo', 'mobiliteit'];

    public static function index(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $query = trim((string) ($_GET['q'] ?? ''));
        $category = trim((string) ($_GET['category'] ?? ''));
        $pdo = Database::connection();

        $clubStmt = $pdo->prepare('SELECT club_name FROM coach_profiles WHERE user_id = ?');
        $clubStmt->execute([$coachId]);
        $clubName = $clubStmt->fetchColumn();
        $clubName = (is_string($clubName) && trim($clubName) !== '') ? trim($clubName) : null;

        $results = [];
        foreach (StandardExerciseLibrary::all() as $exercise) {
            if ($category !== '' && $exercise['category'] !== $category) {
                continue;
            }
            if ($query !== '' && !self::matches($query, $exercise['name'], $exercise['aliases'])) {
                continue;
            }
            $results[] = [
                'name' => $exercise['name'],
                'category' => $exercise['category'],
                'scope' => 'standaard',
                'aliases' => $exercise['aliases'],
                'addedByName' => null,
            ];
        }

        $sql = 'SELECT el.name, el.category, u.name AS added_by_name
                FROM exercise_library el
                JOIN users u ON u.id = el.added_by_coach_id
                JOIN coach_profiles cp ON cp.user_id = el.added_by_coach_id
                WHERE ' . ($clubName !== null ? 'cp.club_name = :scope' : 'el.added_by_coach_id = :scope');
        $params = ['scope' => $clubName !== null ? $clubName : $coachId];

        if ($category !== '') {
            $sql .= ' AND el.category = :category';
            $params['category'] = $category;
        }
        if ($query !== '') {
            $sql .= ' AND el.name LIKE :query';
            $params['query'] = "%{$query}%";
        }
        $sql .= ' ORDER BY el.name';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        foreach ($stmt->fetchAll() as $row) {
            $results[] = [
                'name' => $row['name'],
                'category' => $row['category'],
                'scope' => 'club',
                'aliases' => [],
                'addedByName' => $row['added_by_name'],
            ];
        }

        Response::json(['exercises' => $results]);
    }

    // "+ Nieuwe oefening voor de club".
    public static function create(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $input = Json::body();
        $name = trim((string) ($input['name'] ?? ''));
        $category = (string) ($input['category'] ?? '');

        if ($name === '' || !in_array($category, self::CATEGORIES, true)) {
            Response::error('invalid_input', 422);
            return;
        }

        $pdo = Database::connection();
        $pdo->prepare('INSERT INTO exercise_library (name, category, added_by_coach_id) VALUES (?, ?, ?)')
            ->execute([$name, $category, $coachId]);

        $nameStmt = $pdo->prepare('SELECT name FROM users WHERE id = ?');
        $nameStmt->execute([$coachId]);

        Response::json([
            'name' => $name,
            'category' => $category,
            'scope' => 'club',
            'aliases' => [],
            'addedByName' => $nameStmt->fetchColumn(),
        ], 201);
    }

    /** @param list<string> $aliases */
    private static function matches(string $query, string $name, array $aliases): bool
    {
        $needle = mb_strtolower($query);
        if (str_contains(mb_strtolower($name), $needle)) {
            return true;
        }
        foreach ($aliases as $alias) {
            if (str_contains(mb_strtolower($alias), $needle)) {
                return true;
            }
        }

        return false;
    }
}
