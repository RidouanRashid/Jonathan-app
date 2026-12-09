<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\AuthController;
use CoachAtleet\Json;
use DateTimeImmutable;

final class AuthControllerTest extends DatabaseTestCase
{
    public function testRegisterAthleteCreatesUserAndLogsIn(): void
    {
        Json::setTestBody([
            'email' => 'sanne@voorbeeld.nl',
            'password' => 'wachtwoord123',
            'name' => 'Sanne de Vries',
            'is_athlete' => true,
        ]);

        $result = $this->capture(static fn () => AuthController::register());

        self::assertSame(201, $result['status']);
        self::assertSame('sanne@voorbeeld.nl', $result['body']['email']);
        self::assertTrue($result['body']['isAthlete']);
        self::assertSame($result['body']['id'], $_SESSION['user_id'] ?? null);
    }

    public function testRegisterRejectsInvalidEmail(): void
    {
        Json::setTestBody(['email' => 'niet-geldig', 'password' => 'wachtwoord123', 'name' => 'X', 'is_athlete' => true]);

        $result = $this->capture(static fn () => AuthController::register());

        self::assertSame(422, $result['status']);
        self::assertSame('invalid_email', $result['body']['error']);
    }

    public function testRegisterRejectsWeakPassword(): void
    {
        Json::setTestBody(['email' => 'a@b.nl', 'password' => 'kort', 'name' => 'X', 'is_athlete' => true]);

        $result = $this->capture(static fn () => AuthController::register());

        self::assertSame(422, $result['status']);
        self::assertSame('weak_password', $result['body']['error']);
    }

    public function testRegisterRejectsMissingRole(): void
    {
        Json::setTestBody(['email' => 'a@b.nl', 'password' => 'wachtwoord123', 'name' => 'X']);

        $result = $this->capture(static fn () => AuthController::register());

        self::assertSame(422, $result['status']);
        self::assertSame('role_required', $result['body']['error']);
    }

    public function testRegisterRejectsDuplicateEmail(): void
    {
        $this->createUser('a@b.nl', 'geheim123', 'Bestaand');

        Json::setTestBody(['email' => 'a@b.nl', 'password' => 'wachtwoord123', 'name' => 'X', 'is_athlete' => true]);
        $result = $this->capture(static fn () => AuthController::register());

        self::assertSame(409, $result['status']);
        self::assertSame('email_in_use', $result['body']['error']);
    }

    public function testRegisterMinorWithoutParentEmailFails(): void
    {
        Json::setTestBody([
            'email' => 'jong@voorbeeld.nl',
            'password' => 'wachtwoord123',
            'name' => 'Jong Atleet',
            'birth_date' => (new DateTimeImmutable('-14 years'))->format('Y-m-d'),
            'is_athlete' => true,
        ]);

        $result = $this->capture(static fn () => AuthController::register());

        self::assertSame(422, $result['status']);
        self::assertSame('invalid_parent_email', $result['body']['error']);
    }

    public function testRegisterMinorWithParentEmailSucceeds(): void
    {
        Json::setTestBody([
            'email' => 'jong2@voorbeeld.nl',
            'password' => 'wachtwoord123',
            'name' => 'Jong Atleet',
            'birth_date' => (new DateTimeImmutable('-14 years'))->format('Y-m-d'),
            'parent_email' => 'ouder@voorbeeld.nl',
            'is_athlete' => true,
        ]);

        $result = $this->capture(static fn () => AuthController::register());

        self::assertSame(201, $result['status']);
        $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM verification_tokens WHERE type = "parent_consent"');
        $stmt->execute();
        self::assertSame('1', (string) $stmt->fetchColumn());
    }

    public function testRegisterCoachGetsClubAndCode(): void
    {
        Json::setTestBody([
            'email' => 'coach@voorbeeld.nl',
            'password' => 'wachtwoord123',
            'name' => 'Mark Koster',
            'is_coach' => true,
            'club_name' => 'AV Sprint',
        ]);

        $result = $this->capture(static fn () => AuthController::register());

        self::assertSame(201, $result['status']);
        $stmt = $this->pdo->prepare('SELECT club_name, code FROM coach_profiles WHERE user_id = ?');
        $stmt->execute([$result['body']['id']]);
        $profile = $stmt->fetch();

        self::assertSame('AV Sprint', $profile['club_name']);
        self::assertNotEmpty($profile['code']);
    }

    public function testRegisterCoachViaAthleteInviteLinksImmediately(): void
    {
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->pdo->prepare('INSERT INTO athlete_invite_links (athlete_id, slug) VALUES (?, ?)')
            ->execute([$athleteId, 'sanne-dv']);

        Json::setTestBody([
            'email' => 'nieuwecoach@voorbeeld.nl',
            'password' => 'wachtwoord123',
            'name' => 'Esther Visser',
            'is_coach' => true,
            'club_name' => 'AV Sprint',
            'invite_slug' => 'sanne-dv',
        ]);

        $result = $this->capture(static fn () => AuthController::register());

        self::assertSame(201, $result['status']);
        $stmt = $this->pdo->prepare(
            "SELECT status FROM coach_athlete_links WHERE coach_id = ? AND athlete_id = ?"
        );
        $stmt->execute([$result['body']['id'], $athleteId]);
        self::assertSame('accepted', $stmt->fetchColumn());
    }

    public function testLoginWithCorrectCredentials(): void
    {
        $this->createUser('login@voorbeeld.nl', 'geheimwachtwoord', 'Login Test');

        Json::setTestBody(['email' => 'login@voorbeeld.nl', 'password' => 'geheimwachtwoord']);
        $result = $this->capture(static fn () => AuthController::login());

        self::assertSame(200, $result['status']);
        self::assertSame('login@voorbeeld.nl', $result['body']['email']);
    }

    public function testLoginWithWrongPasswordFails(): void
    {
        $this->createUser('login2@voorbeeld.nl', 'geheimwachtwoord', 'Login Test 2');

        Json::setTestBody(['email' => 'login2@voorbeeld.nl', 'password' => 'foutwachtwoord']);
        $result = $this->capture(static fn () => AuthController::login());

        self::assertSame(401, $result['status']);
        self::assertSame('invalid_credentials', $result['body']['error']);
    }

    // 1.13 "Inloggen – fout": "Na 5 pogingen wacht je 15 minuten".
    public function testLoginLocksAccountAfterFiveFailedAttempts(): void
    {
        $this->createUser('login3@voorbeeld.nl', 'geheimwachtwoord', 'Login Test 3');

        for ($i = 0; $i < 5; $i++) {
            Json::setTestBody(['email' => 'login3@voorbeeld.nl', 'password' => 'fout']);
            $result = $this->capture(static fn () => AuthController::login());
            self::assertSame(401, $result['status']);
        }

        // De 6e poging, zelfs met het JUISTE wachtwoord, moet nu geblokkeerd zijn.
        Json::setTestBody(['email' => 'login3@voorbeeld.nl', 'password' => 'geheimwachtwoord']);
        $result = $this->capture(static fn () => AuthController::login());

        self::assertSame(429, $result['status']);
        self::assertSame('account_locked', $result['body']['error']);
    }

    public function testLoginResetsFailedAttemptsAfterSuccess(): void
    {
        $userId = $this->createUser('login4@voorbeeld.nl', 'geheimwachtwoord', 'Login Test 4');

        Json::setTestBody(['email' => 'login4@voorbeeld.nl', 'password' => 'fout']);
        $this->capture(static fn () => AuthController::login());

        Json::setTestBody(['email' => 'login4@voorbeeld.nl', 'password' => 'geheimwachtwoord']);
        $result = $this->capture(static fn () => AuthController::login());
        self::assertSame(200, $result['status']);

        $stmt = $this->pdo->prepare('SELECT failed_login_attempts, locked_until FROM users WHERE id = ?');
        $stmt->execute([$userId]);
        $row = $stmt->fetch();
        self::assertSame(0, (int) $row['failed_login_attempts']);
        self::assertNull($row['locked_until']);
    }

    public function testMeReturnsNullWhenNotLoggedIn(): void
    {
        $result = $this->capture(static fn () => AuthController::me());

        self::assertSame(200, $result['status']);
        self::assertNull($result['body']['user']);
    }

    public function testMeReturnsCurrentUserWhenLoggedIn(): void
    {
        $userId = $this->createUser('me@voorbeeld.nl', 'geheimwachtwoord', 'Me Test');
        $this->loginAs($userId);

        $result = $this->capture(static fn () => AuthController::me());

        self::assertSame($userId, $result['body']['user']['id']);
    }
}
