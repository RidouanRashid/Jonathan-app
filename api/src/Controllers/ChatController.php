<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Response;
use PDO;

// 3.5 Chats, 3.6 Chat met atleet, 3.13 Bericht aan groep. Chat is altijd 1-op-1 (zie
// commit-geschiedenis sectie 2/3-onderzoek: 3.13 bevestigt expliciet "geen groepschat" —
// een bericht aan een groep is dus een fan-out van dezelfde tekst naar ieders eigen chat.
final class ChatController
{
    public static function index(): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            "SELECT c.id, other.id AS other_id, other.name AS other_name
             FROM chat_participants cp
             JOIN chats c ON c.id = cp.chat_id
             JOIN chat_participants cp2 ON cp2.chat_id = c.id AND cp2.user_id != cp.user_id
             JOIN users other ON other.id = cp2.user_id
             WHERE cp.user_id = ?"
        );
        $stmt->execute([$userId]);
        $chats = $stmt->fetchAll();

        $lastMessage = $pdo->prepare(
            'SELECT m.body, m.created_at, m.sender_id, t.title AS training_title
             FROM messages m LEFT JOIN trainings t ON t.id = m.training_id
             WHERE m.chat_id = ? ORDER BY m.created_at DESC LIMIT 1'
        );
        $unread = $pdo->prepare(
            'SELECT COUNT(*) FROM messages m
             WHERE m.chat_id = ? AND m.sender_id != ?
             AND NOT EXISTS (SELECT 1 FROM message_reads r WHERE r.message_id = m.id AND r.user_id = ?)'
        );

        $result = [];
        foreach ($chats as $chat) {
            $lastMessage->execute([$chat['id']]);
            $last = $lastMessage->fetch();
            $unread->execute([$chat['id'], $userId, $userId]);

            $result[] = [
                'chatId' => (int) $chat['id'],
                'otherUserId' => (int) $chat['other_id'],
                'otherUserName' => $chat['other_name'],
                'lastMessage' => $last ? $last['body'] : null,
                'lastMessageAt' => $last ? $last['created_at'] : null,
                'lastMessageFromMe' => $last ? ((int) $last['sender_id'] === $userId) : null,
                'trainingContext' => $last['training_title'] ?? null,
                'unreadCount' => (int) $unread->fetchColumn(),
            ];
        }

        usort($result, static fn (array $a, array $b) => strcmp((string) $b['lastMessageAt'], (string) $a['lastMessageAt']));

        Response::json(['chats' => $result]);
    }

    // Vindt (of maakt) de 1-op-1 chat tussen de ingelogde gebruiker en een andere gebruiker.
    public static function withUser(string $otherUserId): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }

        $pdo = Database::connection();
        $chatId = self::findOrCreateDirectChat($pdo, $userId, (int) $otherUserId);

        Response::json(['chatId' => $chatId]);
    }

    public static function messages(string $chatId): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }

        $pdo = Database::connection();
        if (!self::isParticipant($pdo, $userId, (int) $chatId)) {
            Response::error('forbidden', 403);
            return;
        }

        // Trainingkaartje in een bubbel toont ook datum/status/zwaarte — via de completion
        // van de ATLEET-deelnemer van deze chat (1-op-1, dus altijd eenduidig wie dat is).
        $stmt = $pdo->prepare(
            "SELECT m.id, m.sender_id, m.body, m.training_id, m.created_at,
                    t.title AS training_title, t.training_date AS training_date,
                    c.status AS completion_status, c.perceived_effort
             FROM messages m
             LEFT JOIN trainings t ON t.id = m.training_id
             LEFT JOIN completions c ON c.training_id = m.training_id
                 AND c.athlete_id = (
                     SELECT cp.user_id FROM chat_participants cp JOIN users u ON u.id = cp.user_id
                     WHERE cp.chat_id = m.chat_id AND u.is_athlete = 1 LIMIT 1
                 )
             WHERE m.chat_id = ? ORDER BY m.created_at"
        );
        $stmt->execute([$chatId]);
        $messages = $stmt->fetchAll();

        $mark = $pdo->prepare(
            'INSERT IGNORE INTO message_reads (message_id, user_id) VALUES (?, ?)'
        );
        foreach ($messages as $m) {
            if ((int) $m['sender_id'] !== $userId) {
                $mark->execute([$m['id'], $userId]);
            }
        }

        $other = $pdo->prepare(
            'SELECT u.name FROM chat_participants cp JOIN users u ON u.id = cp.user_id
             WHERE cp.chat_id = ? AND cp.user_id != ?'
        );
        $other->execute([$chatId, $userId]);

        Response::json([
            'otherUserName' => $other->fetchColumn() ?: null,
            'messages' => array_map(static fn (array $m) => [
                'id' => (int) $m['id'],
                'senderId' => (int) $m['sender_id'],
                'mine' => (int) $m['sender_id'] === $userId,
                'body' => $m['body'],
                'trainingId' => $m['training_id'] !== null ? (int) $m['training_id'] : null,
                'trainingTitle' => $m['training_title'],
                'trainingDate' => $m['training_date'],
                'completionStatus' => $m['completion_status'],
                'perceivedEffort' => $m['perceived_effort'] !== null ? (int) $m['perceived_effort'] : null,
                'createdAt' => $m['created_at'],
            ], $messages),
        ]);
    }

    public static function send(string $chatId): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }

        $pdo = Database::connection();
        if (!self::isParticipant($pdo, $userId, (int) $chatId)) {
            Response::error('forbidden', 403);
            return;
        }

        $input = Json::body();
        $body = trim((string) ($input['body'] ?? ''));
        if ($body === '') {
            Response::error('body_required', 422);
            return;
        }

        $pdo->prepare('INSERT INTO messages (chat_id, sender_id, body, training_id) VALUES (?, ?, ?, ?)')
            ->execute([$chatId, $userId, $body, self::nullable($input['training_id'] ?? null)]);

        Response::json(['id' => (int) $pdo->lastInsertId()], 201);
    }

    // 3.13 "Bericht aan groep": fan-out naar ieders eigen 1-op-1 chat, geen groepschat.
    public static function sendToGroup(string $groupId): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        if (!GroupController::coachCanAccessGroup($pdo, $coachId, (int) $groupId)) {
            Response::error('forbidden', 403);
            return;
        }

        $input = Json::body();
        $body = trim((string) ($input['body'] ?? ''));
        if ($body === '') {
            Response::error('body_required', 422);
            return;
        }

        $members = $pdo->prepare('SELECT athlete_id FROM group_members WHERE group_id = ?');
        $members->execute([$groupId]);
        $athleteIds = $members->fetchAll(PDO::FETCH_COLUMN);

        foreach ($athleteIds as $athleteId) {
            $chatId = self::findOrCreateDirectChat($pdo, $coachId, (int) $athleteId);
            $pdo->prepare('INSERT INTO messages (chat_id, sender_id, body) VALUES (?, ?, ?)')
                ->execute([$chatId, $coachId, $body]);
        }

        Response::json(['sentTo' => count($athleteIds)], 201);
    }

    private static function findOrCreateDirectChat(PDO $pdo, int $userA, int $userB): int
    {
        $stmt = $pdo->prepare(
            'SELECT cp1.chat_id FROM chat_participants cp1
             JOIN chat_participants cp2 ON cp2.chat_id = cp1.chat_id
             WHERE cp1.user_id = ? AND cp2.user_id = ?'
        );
        $stmt->execute([$userA, $userB]);
        $chatId = $stmt->fetchColumn();

        if ($chatId !== false) {
            return (int) $chatId;
        }

        $pdo->prepare("INSERT INTO chats (type) VALUES ('direct')")->execute();
        $chatId = (int) $pdo->lastInsertId();
        $pdo->prepare('INSERT INTO chat_participants (chat_id, user_id) VALUES (?, ?), (?, ?)')
            ->execute([$chatId, $userA, $chatId, $userB]);

        return $chatId;
    }

    private static function isParticipant(PDO $pdo, int $userId, int $chatId): bool
    {
        $stmt = $pdo->prepare('SELECT 1 FROM chat_participants WHERE chat_id = ? AND user_id = ?');
        $stmt->execute([$chatId, $userId]);

        return $stmt->fetch() !== false;
    }

    private static function nullable(mixed $value): ?string
    {
        return $value === null || $value === '' ? null : (string) $value;
    }
}
