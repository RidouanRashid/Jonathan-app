<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Mailer;
use CoachAtleet\Response;
use DateTimeImmutable;

// 3.14 Privacy & account (coach-kant; atleet-kant 5.20/5.21 hergebruikt dezelfde endpoints).
final class PrivacyController
{
    public static function myData(): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }

        $pdo = Database::connection();
        $user = $pdo->prepare(
            'SELECT email, name, birth_date, parent_email, parent_consent_at, health_data_consent_at, created_at
             FROM users WHERE id = ?'
        );
        $user->execute([$userId]);

        Response::json($user->fetch());
    }

    // "Gegevens downloaden": per Figma-uitleg (3.14) async binnen 24 uur per mail, geen
    // directe download — hier via de bestaande (dev-mode) Mailer gelogd i.p.v. echt verstuurd.
    public static function requestExport(): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }

        $pdo = Database::connection();
        $user = $pdo->prepare('SELECT email FROM users WHERE id = ?');
        $user->execute([$userId]);
        $email = (string) $user->fetchColumn();

        Mailer::send($email, 'Jouw gegevens van Coach Atleet', 'Je ontvangt hier binnen 24 uur een ZIP-bestand met al je gegevens.');

        Response::json(['status' => 'requested']);
    }

    // Account verwijderen: typ "VERWIJDER" ter bevestiging (zie CLAUDE.md). Alles wordt
    // binnen 30 dagen gewist; hier zetten we direct de 30-dagen-termijn.
    public static function requestDeletion(): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }

        $input = Json::body();
        if (trim((string) ($input['confirmation'] ?? '')) !== 'VERWIJDER') {
            Response::error('confirmation_required', 422);
            return;
        }

        $pdo = Database::connection();
        $pdo->prepare('UPDATE users SET deletion_requested_at = NOW(), scheduled_purge_at = ? WHERE id = ?')
            ->execute([(new DateTimeImmutable('+30 days'))->format('Y-m-d H:i:s'), $userId]);

        Auth::logout();
        Response::json(['status' => 'scheduled']);
    }
}
