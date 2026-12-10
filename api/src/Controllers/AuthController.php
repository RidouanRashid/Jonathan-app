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
        $clubInviteSlug = self::nullableString($input['club_invite_slug'] ?? null);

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

        // 1.12/8.27/8.28 "Clubbeheer": alleen via een geldige uitnodigingslink van een
        // bestaande club wordt een coach 'pending' (zie migratie 026 — bewust nooit op basis
        // van een toevallig gelijke vrije-tekst clubnaam).
        $club = null;
        if ($isCoach && $clubInviteSlug !== null) {
            $clubStmt = $pdo->prepare('SELECT id, name FROM clubs WHERE invite_slug = ? AND invite_expires_at > NOW()');
            $clubStmt->execute([$clubInviteSlug]);
            $club = $clubStmt->fetch();
            if ($club === false) {
                Response::error('invalid_or_expired_invite', 422);
                return;
            }
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                'INSERT INTO users (email, password_hash, name, birth_date, parent_email, is_coach, is_athlete, active_role, password_changed_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())'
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
                    ->execute([$userId, $club !== false && $club !== null ? $club['name'] : $clubName, self::generateCoachCode($pdo, $name)]);

                if ($club !== false && $club !== null) {
                    $pdo->prepare("UPDATE coach_profiles SET club_id = ?, approval_status = 'pending' WHERE user_id = ?")
                        ->execute([$club['id'], $userId]);
                }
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
    // Public: TwoFactorController::verify() deelt dezelfde teller/lockout tegen het
    // brute-forcen van de 6-cijferige 2FA-code (zie uitleg daar).
    public const MAX_LOGIN_ATTEMPTS = 5;
    public const LOCKOUT_MINUTES = 15;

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

        // 3.16 "Tweestapsverificatie": alleen gevraagd op een onbekend apparaat (geen
        // `known_devices`-rij met het huidige `device_token`-cookie). Eenmaal bevestigd op dit
        // apparaat, nooit meer per login opnieuw gevraagd (zelfde gedrag als elders).
        if ((bool) $user['two_factor_enabled'] && !TwoFactorController::isDeviceKnown($pdo, (int) $user['id'])) {
            $_SESSION['pending_2fa_user_id'] = (int) $user['id'];
            $_SESSION['pending_2fa_remember'] = $remember;
            Response::error('two_factor_required', 401);
            return;
        }

        Auth::login((int) $user['id'], $remember);
        Response::json(self::publicUser($pdo, (int) $user['id']));
    }

    public static function logout(): void
    {
        Auth::logout();
        Response::json(['status' => 'ok']);
    }

    // 5.24/8.33/9.27 "Inloggen & beveiliging" — "E-mail wijzigen".
    public static function updateEmail(): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }

        $input = Json::body();
        $email = trim((string) ($input['email'] ?? ''));
        $currentPassword = (string) ($input['current_password'] ?? '');

        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::error('invalid_email', 422);
            return;
        }

        $pdo = Database::connection();
        $user = $pdo->prepare('SELECT password_hash FROM users WHERE id = ?');
        $user->execute([$userId]);
        if (!password_verify($currentPassword, (string) $user->fetchColumn())) {
            Response::error('invalid_credentials', 401);
            return;
        }

        $existing = $pdo->prepare('SELECT id FROM users WHERE email = ? AND id != ?');
        $existing->execute([$email, $userId]);
        if ($existing->fetch() !== false) {
            Response::error('email_in_use', 409);
            return;
        }

        $pdo->prepare('UPDATE users SET email = ? WHERE id = ?')->execute([$email, $userId]);
        Response::json(self::publicUser($pdo, $userId));
    }

    // 5.24/8.33/9.27 — "Wachtwoord wijzigen" (ingelogd, met het huidige wachtwoord — anders
    // dan `resetPassword()` hierboven, dat via een e-mail-token werkt voor wie is uitgelogd).
    public static function updatePassword(): void
    {
        $userId = Auth::requireLogin();
        if ($userId === null) {
            return;
        }

        $input = Json::body();
        $currentPassword = (string) ($input['current_password'] ?? '');
        $newPassword = (string) ($input['new_password'] ?? '');

        if (strlen($newPassword) < 8) {
            Response::error('weak_password', 422);
            return;
        }

        $pdo = Database::connection();
        $user = $pdo->prepare('SELECT password_hash FROM users WHERE id = ?');
        $user->execute([$userId]);
        if (!password_verify($currentPassword, (string) $user->fetchColumn())) {
            Response::error('invalid_credentials', 401);
            return;
        }

        $pdo->prepare('UPDATE users SET password_hash = ?, password_changed_at = NOW() WHERE id = ?')
            ->execute([password_hash($newPassword, PASSWORD_DEFAULT), $userId]);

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
    public static function publicUser(PDO $pdo, int $userId): array
    {
        $stmt = $pdo->prepare(
            'SELECT id, email, name, avatar_path, birth_date, is_coach, is_athlete, active_role, theme_preference,
                    parent_consent_at, health_data_consent_at, two_factor_enabled, password_changed_at
             FROM users WHERE id = ?'
        );
        $stmt->execute([$userId]);
        $user = $stmt->fetch();

        // Alleen voor de web-zijbalk-ondertitel ("Coach · [club]" / "Atleet · [groep]",
        // sectie 8/9) — bewust de EERSTE/enige club resp. groep, geen lijst nodig voor een
        // voetnoot-label.
        $clubName = null;
        $isClubAdmin = false;
        $coachApprovalPending = false;
        if ($user['is_coach']) {
            $club = $pdo->prepare('SELECT club_name, is_club_admin, approval_status FROM coach_profiles WHERE user_id = ?');
            $club->execute([$userId]);
            $coachProfile = $club->fetch();
            $clubName = $coachProfile['club_name'] ?: null;
            $isClubAdmin = (bool) ($coachProfile['is_club_admin'] ?? false);
            $coachApprovalPending = ($coachProfile['approval_status'] ?? 'approved') === 'pending';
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
            'twoFactorEnabled' => (bool) $user['two_factor_enabled'],
            'passwordChangedAt' => $user['password_changed_at'],
            // 3.16: coaches móeten 2FA instellen; dit zet alleen een eenmalige redirect na
            // login/registratie in gang (geen harde route-blokkade elders in de app).
            'twoFactorSetupRequired' => (bool) $user['is_coach'] && !$user['two_factor_enabled'],
            'isClubAdmin' => $isClubAdmin,
            'coachApprovalPending' => $coachApprovalPending,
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
