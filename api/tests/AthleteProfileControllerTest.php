<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\AthleteProfileController;
use CoachAtleet\Json;

final class AthleteProfileControllerTest extends DatabaseTestCase
{
    public function testShowReturnsOwnDisciplineAndAcceptedCoachesOnly(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $otherCoachId = $this->createUser('esther@voorbeeld.nl', 'wachtwoord123', 'Esther Visser', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->pdo->prepare("UPDATE athlete_profiles SET discipline = '200m, 400m' WHERE user_id = ?")->execute([$athleteId]);
        $this->pdo->prepare("UPDATE coach_profiles SET disciplines = 'Sprint,Midden/lang' WHERE user_id = ?")->execute([$coachId]);

        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at) VALUES (?, ?, 'accepted', 'athlete', NOW())"
        )->execute([$coachId, $athleteId]);
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by) VALUES (?, ?, 'pending', 'athlete')"
        )->execute([$otherCoachId, $athleteId]);

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => AthleteProfileController::show());

        self::assertSame(200, $result['status']);
        self::assertSame('Sanne de Vries', $result['body']['name']);
        self::assertSame('200m, 400m', $result['body']['discipline']);
        self::assertCount(1, $result['body']['coaches']);
        self::assertSame('Mark Koster', $result['body']['coaches'][0]['name']);
        self::assertSame(['Sprint', 'Midden/lang'], $result['body']['coaches'][0]['disciplines']);
    }

    public function testSettingsDefaultsToAllOnAndCanBeUpdated(): void
    {
        $athleteId = $this->createUser('sanne2@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($athleteId);

        $initial = $this->capture(static fn () => AthleteProfileController::getSettings());
        self::assertTrue($initial['body']['eveningReminder']);
        self::assertSame('systeem', $initial['body']['themePreference']);

        Json::setTestBody(['reminder_21h' => false, 'theme_preference' => 'donker']);
        $updated = $this->capture(static fn () => AthleteProfileController::updateSettings());

        self::assertSame(200, $updated['status']);
        self::assertFalse($updated['body']['eveningReminder']);
        self::assertSame('donker', $updated['body']['themePreference']);
    }

    public function testPrivacySettingsTogglesStoreComplaints(): void
    {
        $athleteId = $this->createUser('sanne3@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($athleteId);

        $initial = $this->capture(static fn () => AthleteProfileController::getPrivacySettings());
        self::assertTrue($initial['body']['storeComplaints']);

        Json::setTestBody(['store_complaints' => false]);
        $updated = $this->capture(static fn () => AthleteProfileController::updatePrivacySettings());

        self::assertFalse($updated['body']['storeComplaints']);
    }
}
