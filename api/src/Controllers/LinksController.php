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

        // 8.27 "Wachten op goedkeuring club": een nog-niet-goedgekeurde coach is niet vindbaar
        // en kan dus ook niet rechtstreeks gekoppeld worden.
        $coachExists = $pdo->prepare(
            "SELECT u.id FROM users u JOIN coach_profiles cp ON cp.user_id = u.id
             WHERE u.id = ? AND u.is_coach = 1 AND cp.approval_status = 'approved'"
        );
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

    // 3.9 "Koppelverzoeken" — coach-kant.
    public static function pendingForCoach(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            "SELECT l.id, u.id AS athlete_id, u.name, ap.discipline
             FROM coach_athlete_links l JOIN users u ON u.id = l.athlete_id
             LEFT JOIN athlete_profiles ap ON ap.user_id = u.id
             WHERE l.coach_id = ? AND l.status = 'pending' ORDER BY l.created_at"
        );
        $stmt->execute([$coachId]);

        Response::json(['requests' => array_map(static fn (array $r) => [
            'id' => (int) $r['id'],
            'athleteId' => (int) $r['athlete_id'],
            'athleteName' => $r['name'],
            'discipline' => $r['discipline'],
        ], $stmt->fetchAll())]);
    }

    // Accepteren koppelt direct ook aan een groep, zoals 3.9 laat zien.
    public static function accept(string $id): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare("SELECT athlete_id FROM coach_athlete_links WHERE id = ? AND coach_id = ? AND status = 'pending'");
        $stmt->execute([$id, $coachId]);
        $row = $stmt->fetch();
        if ($row === false) {
            Response::error('not_found', 404);
            return;
        }

        $pdo->prepare("UPDATE coach_athlete_links SET status = 'accepted', accepted_at = NOW() WHERE id = ?")->execute([$id]);

        $input = Json::body();
        $groupId = $input['group_id'] ?? null;
        if ($groupId !== null && GroupController::coachCanAccessGroup($pdo, $coachId, (int) $groupId)) {
            $pdo->prepare('INSERT IGNORE INTO group_members (group_id, athlete_id) VALUES (?, ?)')
                ->execute([$groupId, $row['athlete_id']]);
        }

        Response::json(['status' => 'accepted']);
    }

    public static function decline(string $id): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare("UPDATE coach_athlete_links SET status = 'declined' WHERE id = ? AND coach_id = ? AND status = 'pending'");
        $stmt->execute([$id, $coachId]);

        if ($stmt->rowCount() === 0) {
            Response::error('not_found', 404);
            return;
        }

        Response::json(['status' => 'declined']);
    }

    // 5.25/9.26 "Coach loskoppelen": atleet verbreekt op eigen initiatief een geaccepteerde
    // koppeling. De coach verliest zo direct alle toegang: naast de link zelf ook het
    // groepslidmaatschap bij deze coach (anders zou een NIEUW gepubliceerde training de
    // atleet via group_members alsnog bereiken, los van coach_athlete_links — zie de
    // uitleg bij de group_members-DELETE eronder), en de 1-op-1 chat wordt voor allebei
    // gesloten — berichten blijven bestaan, maar niemand ziet de chat nog terug of kan er
    // nieuwe sturen.
    public static function unlink(string $coachId): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $pdo = Database::connection();

        $stmt = $pdo->prepare("SELECT id FROM coach_athlete_links WHERE coach_id = ? AND athlete_id = ? AND status = 'accepted'");
        $stmt->execute([$coachId, $athleteId]);
        if ($stmt->fetch() === false) {
            Response::error('not_found', 404);
            return;
        }

        $pdo->prepare('DELETE FROM coach_athlete_links WHERE coach_id = ? AND athlete_id = ?')->execute([$coachId, $athleteId]);

        // Zonder dit blijft de atleet lid van de groep(en) van deze coach (group_members
        // wordt alleen bij het accepteren van een koppeling gevuld, nooit opgeruimd) — een
        // coach die daarna een NIEUWE training naar de groep publiceert
        // (TrainingController::publish()/UploadController, die beide rechtstreeks op
        // group_members assigned, los van coach_athlete_links) zou de "losgekoppelde" atleet
        // dan alsnog bereiken. Dat zou de eigen belofte hierboven ("De coach verliest zo
        // direct alle toegang") feitelijk onwaar maken.
        $pdo->prepare(
            'DELETE gm FROM group_members gm
             JOIN `groups` g ON g.id = gm.group_id
             WHERE gm.athlete_id = ? AND g.owner_coach_id = ?'
        )->execute([$athleteId, $coachId]);

        $chat = $pdo->prepare(
            'SELECT cp1.chat_id FROM chat_participants cp1
             JOIN chat_participants cp2 ON cp2.chat_id = cp1.chat_id
             WHERE cp1.user_id = ? AND cp2.user_id = ?'
        );
        $chat->execute([$athleteId, $coachId]);
        $chatId = $chat->fetchColumn();
        if ($chatId !== false) {
            $pdo->prepare('DELETE FROM chat_participants WHERE chat_id = ? AND user_id IN (?, ?)')
                ->execute([$chatId, $athleteId, $coachId]);
        }

        Response::json(['status' => 'ok']);
    }
}
