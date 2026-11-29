<?php

declare(strict_types=1);

namespace CoachAtleet;

final class Auth
{
    public static function start(): void
    {
        if (session_status() !== PHP_SESSION_ACTIVE) {
            session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
            session_start();
        }
    }

    /** $remember = "Blijf ingelogd" (1.4): cookie overleeft het sluiten van de browser. */
    public static function login(int $userId, bool $remember = false): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            session_regenerate_id(true);
        }
        $_SESSION['user_id'] = $userId;

        if ($remember) {
            $params = session_get_cookie_params();
            setcookie(session_name(), session_id(), [
                'expires' => time() + 60 * 60 * 24 * 30,
                'path' => $params['path'],
                'domain' => $params['domain'],
                'secure' => $params['secure'],
                'httponly' => true,
                'samesite' => 'Lax',
            ]);
        }
    }

    public static function logout(): void
    {
        $_SESSION = [];
        if (session_status() === PHP_SESSION_ACTIVE) {
            session_destroy();
        }
    }

    public static function userId(): ?int
    {
        return $_SESSION['user_id'] ?? null;
    }

    /**
     * Stuurt zelf een 401 als er niemand is ingelogd en geeft dan `null` terug — de
     * aanroeper moet daarna zelf stoppen (`if ($userId === null) { return; }`). Geen
     * `exit()` hier: dat zou in PHPUnit niet alleen de test maar het hele testproces stoppen.
     */
    public static function requireLogin(): ?int
    {
        $userId = self::userId();
        if ($userId === null) {
            Response::error('not_authenticated', 401);
            return null;
        }

        return $userId;
    }

    public static function csrfToken(): string
    {
        if (empty($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }

        return $_SESSION['csrf_token'];
    }

    public static function verifyCsrf(?string $token): bool
    {
        return $token !== null && !empty($_SESSION['csrf_token']) && hash_equals($_SESSION['csrf_token'], $token);
    }
}
