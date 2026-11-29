<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Response;
use PDO;

// 4.15 Coach uitnodigen: elke atleet heeft één blijvende, persoonlijke link
// ("coachatleet.app/c/sanne-dv"). Zodra een nieuwe coach zich via die link aanmeldt,
// koppelt AuthController::register ze direct (zie Uitleg bij 4.15).
final class AthleteInviteController
{
    public static function getOrCreate(): void
    {
        $athleteId = Auth::requireLogin();
        if ($athleteId === null) {
            return;
        }
        $pdo = Database::connection();

        $stmt = $pdo->prepare('SELECT slug FROM athlete_invite_links WHERE athlete_id = ?');
        $stmt->execute([$athleteId]);
        $slug = $stmt->fetchColumn();

        if ($slug === false) {
            $nameStmt = $pdo->prepare('SELECT name FROM users WHERE id = ?');
            $nameStmt->execute([$athleteId]);
            $slug = self::uniqueSlug($pdo, (string) $nameStmt->fetchColumn());

            $pdo->prepare('INSERT INTO athlete_invite_links (athlete_id, slug) VALUES (?, ?)')
                ->execute([$athleteId, $slug]);
        }

        Response::json(['slug' => $slug, 'url' => '/c/' . $slug]);
    }

    private static function uniqueSlug(PDO $pdo, string $name): string
    {
        $base = self::baseSlug($name);
        $slug = $base;
        $suffix = 1;

        $check = $pdo->prepare('SELECT 1 FROM athlete_invite_links WHERE slug = ?');
        while (true) {
            $check->execute([$slug]);
            if ($check->fetch() === false) {
                return $slug;
            }
            $suffix++;
            $slug = "{$base}-{$suffix}";
        }
    }

    // "Sanne de Vries" -> "sanne-dv" (voornaam + initialen van de rest, zoals in Figma).
    private static function baseSlug(string $name): string
    {
        $words = array_values(array_filter(preg_split('/\s+/', trim($name)) ?: []));
        if ($words === []) {
            return 'atleet';
        }

        $first = self::alnumLower($words[0]);
        $initials = '';
        foreach (array_slice($words, 1) as $word) {
            $letter = self::alnumLower($word);
            if ($letter !== '') {
                $initials .= $letter[0];
            }
        }

        return $initials !== '' ? "{$first}-{$initials}" : $first;
    }

    private static function alnumLower(string $word): string
    {
        return strtolower((string) preg_replace('/[^a-zA-Z0-9]/', '', $word));
    }
}
