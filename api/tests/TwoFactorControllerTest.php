<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\AuthController;
use CoachAtleet\Controllers\TwoFactorController;
use CoachAtleet\Json;
use CoachAtleet\Totp;

final class TwoFactorControllerTest extends DatabaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $_COOKIE = [];
    }

    protected function tearDown(): void
    {
        $_COOKIE = [];
        parent::tearDown();
    }

    private function secretFor(int $userId): string
    {
        $stmt = $this->pdo->prepare('SELECT two_factor_secret FROM users WHERE id = ?');
        $stmt->execute([$userId]);

        return (string) $stmt->fetchColumn();
    }

    public function testSetupThenConfirmEnablesTwoFactor(): void
    {
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($athleteId);

        $setup = $this->capture(static fn () => TwoFactorController::setup());
        self::assertSame(200, $setup['status']);
        self::assertNotEmpty($setup['body']['secret']);
        self::assertStringContainsString('otpauth://totp/', $setup['body']['otpauthUrl']);

        $secret = $this->secretFor($athleteId);

        Json::setTestBody(['code' => self::currentCode($secret)]);
        $confirm = $this->capture(static fn () => TwoFactorController::confirm());
        self::assertSame(200, $confirm['status']);

        $stmt = $this->pdo->prepare('SELECT two_factor_enabled FROM users WHERE id = ?');
        $stmt->execute([$athleteId]);
        self::assertSame('1', (string) $stmt->fetchColumn());
    }

    public function testConfirmRejectsWrongCode(): void
    {
        $athleteId = $this->createUser('sanne2@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($athleteId);
        $this->capture(static fn () => TwoFactorController::setup());
        $secret = $this->secretFor($athleteId);

        // Correcte code +500 (ruim buiten het ±1-stap-venster) is gegarandeerd fout.
        Json::setTestBody(['code' => self::currentCode($secret, time() + 500)]);
        $confirm = $this->capture(static fn () => TwoFactorController::confirm());

        self::assertSame(401, $confirm['status']);
    }

    public function testCoachCannotDisableTwoFactor(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $this->loginAs($coachId);
        $this->capture(static fn () => TwoFactorController::setup());
        $secret = $this->secretFor($coachId);
        Json::setTestBody(['code' => self::currentCode($secret)]);
        $this->capture(static fn () => TwoFactorController::confirm());

        $result = $this->capture(static fn () => TwoFactorController::disable());
        self::assertSame(403, $result['status']);
        self::assertSame('required_for_coaches', $result['body']['error']);
    }

    public function testAthleteCanDisableTwoFactor(): void
    {
        $athleteId = $this->createUser('sanne3@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($athleteId);
        $this->capture(static fn () => TwoFactorController::setup());
        $secret = $this->secretFor($athleteId);
        Json::setTestBody(['code' => self::currentCode($secret)]);
        $this->capture(static fn () => TwoFactorController::confirm());

        $result = $this->capture(static fn () => TwoFactorController::disable());
        self::assertSame(200, $result['status']);

        $stmt = $this->pdo->prepare('SELECT two_factor_enabled, two_factor_secret FROM users WHERE id = ?');
        $stmt->execute([$athleteId]);
        $row = $stmt->fetch();
        self::assertSame('0', (string) $row['two_factor_enabled']);
        self::assertNull($row['two_factor_secret']);
    }

    public function testLoginRequiresCodeOnUnknownDeviceThenSucceedsAfterVerify(): void
    {
        $athleteId = $this->createUser('sanne4@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($athleteId);
        $this->capture(static fn () => TwoFactorController::setup());
        $secret = $this->secretFor($athleteId);
        Json::setTestBody(['code' => self::currentCode($secret)]);
        $this->capture(static fn () => TwoFactorController::confirm());
        // confirm() markeert HET HUIDIGE apparaat als bekend — simuleer een ander apparaat:
        $_COOKIE = [];
        $_SESSION = [];

        Json::setTestBody(['email' => 'sanne4@voorbeeld.nl', 'password' => 'wachtwoord123']);
        $login = $this->capture(static fn () => AuthController::login());
        self::assertSame(401, $login['status']);
        self::assertSame('two_factor_required', $login['body']['error']);
        self::assertSame($athleteId, $_SESSION['pending_2fa_user_id']);
        self::assertNull($_SESSION['user_id'] ?? null);

        Json::setTestBody(['code' => self::currentCode($secret)]);
        $verify = $this->capture(static fn () => TwoFactorController::verify());
        self::assertSame(200, $verify['status']);
        self::assertSame($athleteId, $_SESSION['user_id'] ?? null);
    }

    public function testVerifyRejectsWrongCodeAndLeavesLoginPending(): void
    {
        $athleteId = $this->createUser('sanne5@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($athleteId);
        $this->capture(static fn () => TwoFactorController::setup());
        $secret = $this->secretFor($athleteId);
        Json::setTestBody(['code' => self::currentCode($secret)]);
        $this->capture(static fn () => TwoFactorController::confirm());
        $_COOKIE = [];
        $_SESSION = [];

        Json::setTestBody(['email' => 'sanne5@voorbeeld.nl', 'password' => 'wachtwoord123']);
        $this->capture(static fn () => AuthController::login());

        Json::setTestBody(['code' => self::currentCode($secret, time() + 500)]);
        $verify = $this->capture(static fn () => TwoFactorController::verify());

        self::assertSame(401, $verify['status']);
        self::assertNull($_SESSION['user_id'] ?? null);
    }

    // Zonder deze lockout kon een aanvaller die het wachtwoord al kent de 6-cijferige
    // TOTP-code onbeperkt gokken (1 op 1.000.000 per poging) — zelfde teller/lockout als
    // AuthController::login() se eigen wachtwoord-brute-force-bescherming.
    public function testVerifyLocksAccountAfterFiveWrongCodes(): void
    {
        $athleteId = $this->createUser('sanne6@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($athleteId);
        $this->capture(static fn () => TwoFactorController::setup());
        $secret = $this->secretFor($athleteId);
        Json::setTestBody(['code' => self::currentCode($secret)]);
        $this->capture(static fn () => TwoFactorController::confirm());
        $_COOKIE = [];
        $_SESSION = [];

        Json::setTestBody(['email' => 'sanne6@voorbeeld.nl', 'password' => 'wachtwoord123']);
        $login = $this->capture(static fn () => AuthController::login());
        self::assertSame('two_factor_required', $login['body']['error']);

        $wrongCode = self::currentCode($secret, time() + 500);
        for ($i = 0; $i < 5; $i++) {
            Json::setTestBody(['code' => $wrongCode]);
            $attempt = $this->capture(static fn () => TwoFactorController::verify());
            self::assertSame(401, $attempt['status']);
        }

        // 6e poging: zelfs met de JUISTE code blijft het account geblokkeerd.
        Json::setTestBody(['code' => self::currentCode($secret)]);
        $sixth = $this->capture(static fn () => TwoFactorController::verify());
        self::assertSame(429, $sixth['status']);
        self::assertSame('account_locked', $sixth['body']['error']);
        self::assertNull($_SESSION['user_id'] ?? null);
    }

    private static function currentCode(string $secret, ?int $timestamp = null): string
    {
        $ref = new \ReflectionClass(Totp::class);
        $hotp = $ref->getMethod('hotp');
        $hotp->setAccessible(true);
        $decode = $ref->getMethod('base32Decode');
        $decode->setAccessible(true);
        $key = $decode->invoke(null, $secret);

        return $hotp->invoke(null, $key, intdiv($timestamp ?? time(), 30));
    }
}
