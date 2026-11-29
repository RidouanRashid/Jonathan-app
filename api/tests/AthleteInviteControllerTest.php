<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\AthleteInviteController;

final class AthleteInviteControllerTest extends DatabaseTestCase
{
    public function testGetOrCreateGeneratesSlugFromName(): void
    {
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->loginAs($athleteId);

        $result = $this->capture(static fn () => AthleteInviteController::getOrCreate());

        self::assertSame(200, $result['status']);
        self::assertSame('sanne-dv', $result['body']['slug']);
        self::assertSame('/c/sanne-dv', $result['body']['url']);
    }

    public function testGetOrCreateReturnsSameSlugOnSecondCall(): void
    {
        $athleteId = $this->createUser('sanne2@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->loginAs($athleteId);

        $first = $this->capture(static fn () => AthleteInviteController::getOrCreate());
        $second = $this->capture(static fn () => AthleteInviteController::getOrCreate());

        self::assertSame($first['body']['slug'], $second['body']['slug']);
    }

    public function testGetOrCreateAvoidsSlugCollisions(): void
    {
        $firstAthleteId = $this->createUser('sanne3@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->loginAs($firstAthleteId);
        $this->capture(static fn () => AthleteInviteController::getOrCreate());

        $secondAthleteId = $this->createUser('sanne4@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->loginAs($secondAthleteId);
        $result = $this->capture(static fn () => AthleteInviteController::getOrCreate());

        self::assertSame('sanne-dv-2', $result['body']['slug']);
    }

    public function testGetOrCreateRequiresLogin(): void
    {
        $result = $this->capture(static fn () => AthleteInviteController::getOrCreate());

        self::assertSame(401, $result['status']);
    }
}
