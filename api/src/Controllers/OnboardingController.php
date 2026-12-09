<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Mailer;
use CoachAtleet\Response;
use DateTimeImmutable;
use PDO;
use Throwable;

final class OnboardingController
{
    public static function setAge(): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }
        $input = Json::body();
        $birthDate = trim((string) ($input['birth_date'] ?? ''));
        $parentEmail = isset($input['parent_email']) ? trim((string) $input['parent_email']) : null;

        try {
            $birth = new DateTimeImmutable($birthDate);
        } catch (Throwable) {
            Response::error('invalid_birth_date', 422);
            return;
        }

        $isMinor = $birth->diff(new DateTimeImmutable())->y < 16;
        if ($isMinor && ($parentEmail === null || $parentEmail === '' || !filter_var($parentEmail, FILTER_VALIDATE_EMAIL))) {
            Response::error('invalid_parent_email', 422);
            return;
        }

        $pdo = Database::connection();
        $pdo->prepare('UPDATE users SET birth_date = ?, parent_email = ? WHERE id = ?')
            ->execute([$birthDate, $isMinor ? $parentEmail : null, $userId]);

        if ($isMinor) {
            self::sendParentConsentMail($pdo, $userId, (string) $parentEmail);
        }

        Response::json(['status' => 'ok', 'isMinor' => $isMinor]);
    }

    public static function setHealthConsent(): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }
        $input = Json::body();
        $granted = (bool) ($input['granted'] ?? false);

        $pdo = Database::connection();
        $pdo->prepare('UPDATE users SET health_data_consent_at = ? WHERE id = ?')
            ->execute([$granted ? (new DateTimeImmutable())->format('Y-m-d H:i:s') : null, $userId]);

        Response::json(['status' => 'ok']);
    }

    public static function sendParentConsentMail(PDO $pdo, int $userId, string $parentEmail): void
    {
        $token = bin2hex(random_bytes(32));
        $pdo->prepare(
            'INSERT INTO verification_tokens (user_id, type, token, expires_at) VALUES (?, "parent_consent", ?, ?)'
        )->execute([$userId, $token, (new DateTimeImmutable('+30 days'))->format('Y-m-d H:i:s')]);

        $consentUrl = ($_ENV['APP_URL'] ?? '') . '/toestemming-ouder?token=' . $token;
        Mailer::send(
            $parentEmail,
            'Toestemming voor Coach Atleet',
            "Uw kind wil Coach Atleet gebruiken. Geef toestemming via: {$consentUrl}"
        );
    }

    // 1.11/4.19/9.31 "Mail opnieuw sturen naar je ouder" — gebruikt de eigen, al opgeslagen
    // parent_email van de ingelogde atleet (nooit een e-mailadres uit de request), zodat dit
    // niet misbruikt kan worden om naar een willekeurig adres te mailen.
    public static function resendParentConsent(): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare('SELECT parent_email, parent_consent_at FROM users WHERE id = ?');
        $stmt->execute([$userId]);
        $row = $stmt->fetch();

        if ($row === false || $row['parent_email'] === null || $row['parent_consent_at'] !== null) {
            Response::error('no_pending_parent_consent', 422);
            return;
        }

        self::sendParentConsentMail($pdo, $userId, (string) $row['parent_email']);
        Response::json(['status' => 'ok']);
    }

    public static function confirmParentConsent(): void
    {
        $input = Json::body();
        $token = (string) ($input['token'] ?? '');

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            "SELECT * FROM verification_tokens WHERE token = ? AND type = 'parent_consent' AND used_at IS NULL AND expires_at > NOW()"
        );
        $stmt->execute([$token]);
        $row = $stmt->fetch();

        if ($row === false) {
            Response::error('invalid_or_expired_token', 400);
            return;
        }

        $pdo->prepare('UPDATE users SET parent_consent_at = NOW() WHERE id = ?')->execute([$row['user_id']]);
        $pdo->prepare('UPDATE verification_tokens SET used_at = NOW() WHERE id = ?')->execute([$row['id']]);

        Response::json(['status' => 'ok']);
    }
}
