<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Response;
use CoachAtleet\Totp;

// 3.16 "Tweestapsverificatie" / 5.24 "Inloggen & beveiliging" (zelfde scherm, coach + atleet).
final class TwoFactorController
{
    // Stap 1: genereert een nieuw geheim en toont de handmatige sleutel + otpauth-link.
    // Zet `two_factor_enabled` nog NIET op 1 — dat gebeurt pas na een bevestigde code in
    // confirm(), zodat niemand per ongeluk wordt uitgesloten door een nooit-ingevoerde code.
    public static function setup(): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }

        $pdo = Database::connection();
        $user = $pdo->prepare('SELECT email, is_coach, two_factor_enabled FROM users WHERE id = ?');
        $user->execute([$userId]);
        $row = $user->fetch();

        if ((bool) $row['two_factor_enabled']) {
            Response::error('already_enabled', 409);
            return;
        }

        $secret = Totp::generateSecret();
        $pdo->prepare('UPDATE users SET two_factor_secret = ? WHERE id = ?')->execute([$secret, $userId]);

        Response::json([
            'secret' => $secret,
            'otpauthUrl' => Totp::provisioningUri($secret, $row['email']),
        ]);
    }

    // Stap 2: bevestigt de eerste code uit de authenticator-app en schakelt 2FA echt in.
    // Dit apparaat wordt direct als bekend gemarkeerd (geen code nodig bij de eerstvolgende
    // login op dit apparaat).
    public static function confirm(): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }

        $pdo = Database::connection();
        $user = $pdo->prepare('SELECT two_factor_secret FROM users WHERE id = ?');
        $user->execute([$userId]);
        $secret = $user->fetchColumn();

        if (!$secret) {
            Response::error('setup_not_started', 409);
            return;
        }

        $input = Json::body();
        if (!Totp::verify($secret, (string) ($input['code'] ?? ''))) {
            Response::error('invalid_code', 401);
            return;
        }

        $pdo->prepare('UPDATE users SET two_factor_enabled = 1 WHERE id = ?')->execute([$userId]);
        self::markDeviceKnown($pdo, $userId);

        Response::json(['status' => 'ok']);
    }

    // Coaches mogen 2FA niet uitzetten: "Verplicht voor coaches, omdat zij
    // gezondheidsgegevens van (minderjarige) atleten zien" (Figma-annotatie 3.16).
    public static function disable(): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }

        $pdo = Database::connection();
        $user = $pdo->prepare('SELECT is_coach FROM users WHERE id = ?');
        $user->execute([$userId]);
        if ((bool) $user->fetchColumn()) {
            Response::error('required_for_coaches', 403);
            return;
        }

        $pdo->prepare('UPDATE users SET two_factor_enabled = 0, two_factor_secret = NULL WHERE id = ?')
            ->execute([$userId]);
        $pdo->prepare('DELETE FROM known_devices WHERE user_id = ?')->execute([$userId]);

        Response::json(['status' => 'ok']);
    }

    // Stap 2 van het inlogproces (na een al-correct wachtwoord in AuthController::login(),
    // dat een `pending_2fa_user_id` in de sessie zet zodra 2FA nodig is op dit apparaat).
    public static function verify(): void
    {
        $pendingUserId = $_SESSION['pending_2fa_user_id'] ?? null;
        if ($pendingUserId === null) {
            Response::error('no_pending_login', 409);
            return;
        }

        $pdo = Database::connection();
        $user = $pdo->prepare('SELECT two_factor_secret FROM users WHERE id = ?');
        $user->execute([$pendingUserId]);
        $secret = $user->fetchColumn();

        $input = Json::body();
        if (!$secret || !Totp::verify($secret, (string) ($input['code'] ?? ''))) {
            Response::error('invalid_code', 401);
            return;
        }

        unset($_SESSION['pending_2fa_user_id']);
        $remember = !empty($_SESSION['pending_2fa_remember']);
        unset($_SESSION['pending_2fa_remember']);

        Auth::login((int) $pendingUserId, $remember);
        self::markDeviceKnown($pdo, (int) $pendingUserId);

        Response::json(AuthController::publicUser($pdo, (int) $pendingUserId));
    }

    private static function markDeviceKnown(\PDO $pdo, int $userId): void
    {
        $token = $_COOKIE['device_token'] ?? bin2hex(random_bytes(32));
        $pdo->prepare('INSERT IGNORE INTO known_devices (user_id, device_token) VALUES (?, ?)')
            ->execute([$userId, $token]);

        if (!headers_sent()) {
            setcookie('device_token', $token, [
                'expires' => time() + 60 * 60 * 24 * 365,
                'path' => '/',
                'httponly' => true,
                'samesite' => 'Lax',
            ]);
        }
    }

    public static function isDeviceKnown(\PDO $pdo, int $userId): bool
    {
        $token = $_COOKIE['device_token'] ?? null;
        if ($token === null) {
            return false;
        }

        $stmt = $pdo->prepare('SELECT 1 FROM known_devices WHERE user_id = ? AND device_token = ?');
        $stmt->execute([$userId, $token]);

        return $stmt->fetch() !== false;
    }
}
