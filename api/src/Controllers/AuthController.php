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

/**
 * Geeft foutcodes terug (bv. "invalid_email"), geen letterlijke Nederlandse tekst — de
 * frontend vertaalt codes naar de exacte Figma-tekst. Zo hoeft de API niet te wachten op
 * of mee te veranderen met kopij-details uit het ontwerp.
 */
final class AuthController
{
    public static function register(): void
    {
        $input = Json::body();

        $email = trim((string) ($input['email'] ?? ''));
        $password = (string) ($input['password'] ?? '');
        $name = trim((string) ($input['name'] ?? ''));
        $birthDate = self::nullableString($input['birth_date'] ?? null);
        $isCoach = (bool) ($input['is_coach'] ?? false);
        $isAthlete = (bool) ($input['is_athlete'] ?? false);
        $clubName = self::nullableString($input['club_name'] ?? null);
        $parentEmail = self::nullableString($input['parent_email'] ?? null);
        $inviteSlug = self::nullableString($input['invite_slug'] ?? null);

        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::error('invalid_email', 422);
            return;
        }
        if (strlen($password) < 8) {
            Response::error('weak_password', 422);
            return;
        }
        if ($name === '') {
            Response::error('name_required', 422);
            return;
        }
        if (!$isCoach && !$isAthlete) {
            Response::error('role_required', 422);
            return;
        }

        $pdo = Database::connection();

        $existing = $pdo->prepare('SELECT id FROM users WHERE email = ?');
        $existing->execute([$email]);
        if ($existing->fetch() !== false) {
            Response::error('email_in_use', 409);
            return;
        }

        $isMinor = self::isUnder16($birthDate);
        if ($isMinor && ($parentEmail === null || !filter_var($parentEmail, FILTER_VALIDATE_EMAIL))) {
            Response::error('invalid_parent_email', 422);
            return;
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'INSERT INTO users (email, password_hash, name, birth_date, parent_email, is_coach, is_athlete, active_role)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([
                $email,
                password_hash($password, PASSWORD_DEFAULT),
                $name,
                $birthDate,
                $isMinor ? $parentEmail : null,
                $isCoach ? 1 : 0,
                $isAthlete ? 1 : 0,
                $isCoach && !$isAthlete ? 'coach' : 'athlete',
            ]);
            $userId = (int) $pdo->lastInsertId();

            if ($isAthlete) {
                $pdo->prepare('INSERT INTO athlete_profiles (user_id) VALUES (?)')->execute([$userId]);
            }
            if ($isCoach) {
                $pdo->prepare('INSERT INTO coach_profiles (user_id, club_name, code) VALUES (?, ?, ?)')
                    ->execute([$userId, $clubName, self::generateCoachCode($pdo, $name)]);
            }

            // 4.15: als een COACH zich aanmeldt via de persoonlijke uitnodigingslink van een atleet,
            // is de koppeling direct klaar (geen apart acceptatiemoment, zie Uitleg bij 4.15).
            if ($isCoach && $inviteSlug !== null) {
                $invite = $pdo->prepare('SELECT athlete_id FROM athlete_invite_links WHERE slug = ?');
                $invite->execute([$inviteSlug]);
                $athleteId = $invite->fetchColumn();
                if ($athleteId !== false) {
                    $pdo->prepare(
                        "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at)
                         VALUES (?, ?, 'accepted', 'athlete', NOW())"
                    )->execute([$userId, $athleteId]);
                }
            }

            $pdo->commit();
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }

        if ($isMinor) {
            OnboardingController::sendParentConsentMail($pdo, $userId, (string) $parentEmail);
        }

        Auth::login($userId);
        Response::json(self::publicUser($pdo, $userId), 201);
    }

    // 1.13 "Inloggen – fout" (`247:2706`): "Na 5 pogingen wacht je 15 minuten" — tegen raden.
    private const MAX_LOGIN_ATTEMPTS = 5;
    private const LOCKOUT_MINUTES = 15;

    public static function login(): void
    {
        $input = Json::body();
        $email = trim((string) ($input['email'] ?? ''));
        $password = (string) ($input['password'] ?? '');
        $remember = (bool) ($input['remember'] ?? false);

        $pdo = Database::connection();
        $stmt = $pdo->prepare('SELECT * FROM users WHERE email = ?');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if ($user !== false && $user['locked_until'] !== null && new DateTimeImmutable($user['locked_until']) > new DateTimeImmutable()) {
            Response::error('account_locked', 429);
            return;
        }

        if ($user === false || !password_verify($password, $user['password_hash'])) {
            if ($user !== false) {
                $attempts = (int) $user['failed_login_attempts'] + 1;
                $lockedUntil = $attempts >= self::MAX_LOGIN_ATTEMPTS
                    ? (new DateTimeImmutable('+' . self::LOCKOUT_MINUTES . ' minutes'))->format('Y-m-d H:i:s')
                    : null;
                $pdo->prepare('UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?')
                    ->execute([$attempts, $lockedUntil, $user['id']]);
            }
            Response::error('invalid_credentials', 401);
            return;
        }

        $pdo->prepare('UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?')
            ->execute([$user['id']]);

        Auth::login((int) $user['id'], $remember);
        Response::json(self::publicUser($pdo, (int) $user['id']));
    }

    public static function logout(): void
    {
        Auth::logout();
        Response::json(['status' => 'ok']);
    }

    public static function me(): void
    {
        $userId = Auth::userId();
        if ($userId === null) {
            Response::json(['user' => null]);
            return;
        }

        Response::json(['user' => self::publicUser(Database::connection(), $userId)]);
    }

    public static function forgotPassword(): void
    {
        $input = Json::body();
        $email = trim((string) ($input['email'] ?? ''));

        $pdo = Database::connection();
        $stmt = $pdo->prepare('SELECT id FROM users WHERE email = ?');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        // Altijd dezelfde response, ook als het e-mailadres niet bestaat — anders kan een
        // aanvaller afleiden welke e-mailadressen geregistreerd zijn.
        if ($user !== false) {
            $token = bin2hex(random_bytes(32));
            $pdo->prepare(
                'INSERT INTO verification_tokens (user_id, type, token, expires_at) VALUES (?, "password_reset", ?, ?)'
            )->execute([$user['id'], $token, (new DateTimeImmutable('+1 hour'))->format('Y-m-d H:i:s')]);

            $resetUrl = ($_ENV['APP_URL'] ?? '') . '/wachtwoord-vergeten/herstellen?token=' . $token;
            Mailer::send($email, 'Wachtwoord opnieuw instellen', "Klik op deze link om een nieuw wachtwoord te kiezen: {$resetUrl}");
        }

        Response::json(['status' => 'ok']);
    }

    public static function resetPassword(): void
    {
        $input = Json::body();
        $token = (string) ($input['token'] ?? '');
        $password = (string) ($input['password'] ?? '');

        if (strlen($password) < 8) {
            Response::error('weak_password', 422);
            return;
        }

        $pdo = Database::connection();
        $stmt = $pdo->prepare(
            "SELECT * FROM verification_tokens WHERE token = ? AND type = 'password_reset' AND used_at IS NULL AND expires_at > NOW()"
        );
        $stmt->execute([$token]);
        $row = $stmt->fetch();

        if ($row === false) {
            Response::error('invalid_or_expired_token', 400);
            return;
        }

        // Een geslaagde wachtwoord-reset bewijst dat de eigenaar de link heeft — zelfde
        // moment om een eventuele lockout (1.13) op te heffen, net als bij een geslaagde login.
        $pdo->prepare('UPDATE users SET password_hash = ?, failed_login_attempts = 0, locked_until = NULL WHERE id = ?')
            ->execute([password_hash($password, PASSWORD_DEFAULT), $row['user_id']]);
        $pdo->prepare('UPDATE verification_tokens SET used_at = NOW() WHERE id = ?')->execute([$row['id']]);

        Response::json(['status' => 'ok']);
    }

    private static function isUnder16(?string $birthDate): bool
    {
        if ($birthDate === null || $birthDate === '') {
            return false;
        }
        try {
            $birth = new DateTimeImmutable($birthDate);
        } catch (Throwable) {
            return false;
        }

        return $birth->diff(new DateTimeImmutable())->y < 16;
    }

    /** @return array<string, mixed> */
    private static function publicUser(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare(
            'SELECT id, email, name, avatar_path, birth_date, is_coach, is_athlete, active_role, theme_preference,
                    parent_consent_at, health_data_consent_at
             FROM users WHERE id = ?'
        );
        $stmt->execute([$userId]);
        $user = $stmt->fetch();

        // Alleen voor de web-zijbalk-ondertitel ("Coach · [club]" / "Atleet · [groep]",
        // sectie 8/9) — bewust de EERSTE/enige club resp. groep, geen lijst nodig voor een
        // voetnoot-label.
        $clubName = null;
        if ($user['is_coach']) {
            $club = $pdo->prepare('SELECT club_name FROM coach_profiles WHERE user_id = ?');
            $club->execute([$userId]);
            $clubName = $club->fetchColumn() ?: null;
        }
        $groupName = null;
        if ($user['is_athlete']) {
            $group = $pdo->prepare('SELECT g.name FROM group_members gm JOIN `groups` g ON g.id = gm.group_id WHERE gm.athlete_id = ? ORDER BY gm.joined_at LIMIT 1');
            $group->execute([$userId]);
            $groupName = $group->fetchColumn() ?: null;
        }

        return [
            'id' => (int) $user['id'],
            'email' => $user['email'],
            'name' => $user['name'],
            'avatarPath' => $user['avatar_path'],
            'birthDate' => $user['birth_date'],
            'isCoach' => (bool) $user['is_coach'],
            'isAthlete' => (bool) $user['is_athlete'],
            'activeRole' => $user['active_role'],
            'themePreference' => $user['theme_preference'],
            'parentConsentAt' => $user['parent_consent_at'],
            'healthDataConsentAt' => $user['health_data_consent_at'],
            'clubName' => $clubName,
            'groupName' => $groupName,
        ];
    }

    // Formaat "MK-4821" (initialen-koppelteken-4 cijfers), zoals getoond op 3.11/3.12.
    private static function generateCoachCode(PDO $pdo, string $name): string
    {
        $words = array_values(array_filter(preg_split('/\s+/', trim($name)) ?: []));
        $initials = '';
        foreach (array_slice($words, 0, 2) as $word) {
            $letter = preg_replace('/[^a-zA-Z]/', '', $word);
            if ($letter !== '') {
                $initials .= strtoupper($letter[0]);
            }
        }
        if ($initials === '') {
            $initials = 'CA';
        }

        $exists = $pdo->prepare('SELECT 1 FROM coach_profiles WHERE code = ?');
        do {
            $code = $initials . '-' . str_pad((string) random_int(0, 9999), 4, '0', STR_PAD_LEFT);
            $exists->execute([$code]);
        } while ($exists->fetch() !== false);

        return $code;
    }

    private static function nullableString(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }
        $value = trim((string) $value);

        return $value === '' ? null : $value;
    }
}
