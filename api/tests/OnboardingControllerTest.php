<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\OnboardingController;
use CoachAtleet\Json;
use DateTimeImmutable;

final class OnboardingControllerTest extends DatabaseTestCase
{
    public function testSetAgeRequiresLogin(): void
    {
        Json::setTestBody(['birth_date' => '2000-01-01']);
        $result = $this->capture(static fn () => OnboardingController::setAge());

        self::assertSame(401, $result['status']);
    }

    public function testSetAgeAdultDoesNotRequireParentEmail(): void
    {
        $userId = $this->createUser('volwassen@voorbeeld.nl', 'wachtwoord123', 'Volwassen Atleet');
        $this->loginAs($userId);

        Json::setTestBody(['birth_date' => (new DateTimeImmutable('-20 years'))->format('Y-m-d')]);
        $result = $this->capture(static fn () => OnboardingController::setAge());

        self::assertSame(200, $result['status']);
        self::assertFalse($result['body']['isMinor']);
    }

    public function testSetAgeMinorWithoutParentEmailFails(): void
    {
        $userId = $this->createUser('jong@voorbeeld.nl', 'wachtwoord123', 'Jong Atleet');
        $this->loginAs($userId);

        Json::setTestBody(['birth_date' => (new DateTimeImmutable('-14 years'))->format('Y-m-d')]);
        $result = $this->capture(static fn () => OnboardingController::setAge());

        self::assertSame(422, $result['status']);
        self::assertSame('invalid_parent_email', $result['body']['error']);
    }

    public function testSetAgeMinorWithParentEmailSendsConsentToken(): void
    {
        $userId = $this->createUser('jong2@voorbeeld.nl', 'wachtwoord123', 'Jong Atleet 2');
        $this->loginAs($userId);

        Json::setTestBody([
            'birth_date' => (new DateTimeImmutable('-15 years'))->format('Y-m-d'),
            'parent_email' => 'ouder@voorbeeld.nl',
        ]);
        $result = $this->capture(static fn () => OnboardingController::setAge());

        self::assertSame(200, $result['status']);
        self::assertTrue($result['body']['isMinor']);

        $stmt = $this->pdo->prepare("SELECT COUNT(*) FROM verification_tokens WHERE user_id = ? AND type = 'parent_consent'");
        $stmt->execute([$userId]);
        self::assertSame('1', (string) $stmt->fetchColumn());
    }

    public function testHealthConsentGrantedSetsTimestamp(): void
    {
        $userId = $this->createUser('consent@voorbeeld.nl', 'wachtwoord123', 'Consent Test');
        $this->loginAs($userId);

        Json::setTestBody(['granted' => true]);
        $result = $this->capture(static fn () => OnboardingController::setHealthConsent());

        self::assertSame(200, $result['status']);
        $stmt = $this->pdo->prepare('SELECT health_data_consent_at FROM users WHERE id = ?');
        $stmt->execute([$userId]);
        self::assertNotNull($stmt->fetchColumn());
    }

    public function testHealthConsentDeclinedClearsTimestamp(): void
    {
        $userId = $this->createUser('consent2@voorbeeld.nl', 'wachtwoord123', 'Consent Test 2');
        $this->loginAs($userId);

        Json::setTestBody(['granted' => false]);
        $result = $this->capture(static fn () => OnboardingController::setHealthConsent());

        self::assertSame(200, $result['status']);
        $stmt = $this->pdo->prepare('SELECT health_data_consent_at FROM users WHERE id = ?');
        $stmt->execute([$userId]);
        self::assertNull($stmt->fetchColumn());
    }

    public function testConfirmParentConsentWithValidToken(): void
    {
        $userId = $this->createUser('jong3@voorbeeld.nl', 'wachtwoord123', 'Jong Atleet 3');
        $token = bin2hex(random_bytes(16));
        $this->pdo->prepare(
            "INSERT INTO verification_tokens (user_id, type, token, expires_at) VALUES (?, 'parent_consent', ?, DATE_ADD(NOW(), INTERVAL 1 DAY))"
        )->execute([$userId, $token]);

        Json::setTestBody(['token' => $token]);
        $result = $this->capture(static fn () => OnboardingController::confirmParentConsent());

        self::assertSame(200, $result['status']);
        $stmt = $this->pdo->prepare('SELECT parent_consent_at FROM users WHERE id = ?');
        $stmt->execute([$userId]);
        self::assertNotNull($stmt->fetchColumn());
    }

    public function testConfirmParentConsentWithInvalidTokenFails(): void
    {
        Json::setTestBody(['token' => 'onbestaand']);
        $result = $this->capture(static fn () => OnboardingController::confirmParentConsent());

        self::assertSame(400, $result['status']);
        self::assertSame('invalid_or_expired_token', $result['body']['error']);
    }

    public function testResendParentConsentCreatesNewToken(): void
    {
        $userId = $this->createUser('jong4@voorbeeld.nl', 'wachtwoord123', 'Jong Atleet 4');
        $this->pdo->prepare('UPDATE users SET birth_date = ?, parent_email = ? WHERE id = ?')
            ->execute([(new DateTimeImmutable('-14 years'))->format('Y-m-d'), 'ouder4@voorbeeld.nl', $userId]);
        $this->loginAs($userId);

        $result = $this->capture(static fn () => OnboardingController::resendParentConsent());

        self::assertSame(200, $result['status']);
        $stmt = $this->pdo->prepare("SELECT COUNT(*) FROM verification_tokens WHERE user_id = ? AND type = 'parent_consent'");
        $stmt->execute([$userId]);
        self::assertSame('1', (string) $stmt->fetchColumn());
    }

    public function testResendParentConsentFailsWithoutPendingConsent(): void
    {
        $userId = $this->createUser('volwassen2@voorbeeld.nl', 'wachtwoord123', 'Volwassen Atleet 2');
        $this->loginAs($userId);

        $result = $this->capture(static fn () => OnboardingController::resendParentConsent());

        self::assertSame(422, $result['status']);
        self::assertSame('no_pending_parent_consent', $result['body']['error']);
    }

    public function testResendParentConsentFailsAfterAlreadyConsented(): void
    {
        $userId = $this->createUser('jong5@voorbeeld.nl', 'wachtwoord123', 'Jong Atleet 5');
        $this->pdo->prepare('UPDATE users SET birth_date = ?, parent_email = ?, parent_consent_at = NOW() WHERE id = ?')
            ->execute([(new DateTimeImmutable('-14 years'))->format('Y-m-d'), 'ouder5@voorbeeld.nl', $userId]);
        $this->loginAs($userId);

        $result = $this->capture(static fn () => OnboardingController::resendParentConsent());

        self::assertSame(422, $result['status']);
    }
}
