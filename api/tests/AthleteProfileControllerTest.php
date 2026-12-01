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

    public function testKmPerWeekCountsOnly800mPlusTimeBasedReps(): void
    {
        $coachId = $this->createUser('mark3@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne3@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');

        $this->pdo->prepare(
            "INSERT INTO trainings (created_by_coach_id, title, training_date, status) VALUES (?, 'Duurloop', CURDATE(), 'gepubliceerd')"
        )->execute([$coachId]);
        $trainingId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO blocks (training_id, title, block_type, sort_order) VALUES (?, 'Baan', 'baan', 0)")
            ->execute([$trainingId]);
        $blockId = (int) $this->pdo->lastInsertId();

        // Telt niet mee: korte tempo-herhaling onder de 800m-grens.
        $this->pdo->prepare(
            "INSERT INTO exercises (block_id, name, sets, intensity_type, sort_order) VALUES (?, '300m tempo', 4, 'time', 0)"
        )->execute([$blockId]);
        $tempoId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO schema_rows (exercise_id, reps, sort_order) VALUES (?, '300m', 0)")->execute([$tempoId]);

        // Telt mee: 2 x 1000m = 2 km.
        $this->pdo->prepare(
            "INSERT INTO exercises (block_id, name, sets, intensity_type, sort_order) VALUES (?, 'Duurloop', 2, 'time', 1)"
        )->execute([$blockId]);
        $duurloopId = (int) $this->pdo->lastInsertId();
        $this->pdo->prepare("INSERT INTO schema_rows (exercise_id, reps, sort_order) VALUES (?, '1000m', 0)")->execute([$duurloopId]);

        // Telt niet mee: kracht-oefening, geen 'time'-intensiteit.
        $this->pdo->prepare(
            "INSERT INTO exercises (block_id, name, sets, reps, intensity_type, sort_order) VALUES (?, 'Back squat', 4, '8', 'kg', 2)"
        )->execute([$blockId]);

        $this->pdo->prepare("INSERT INTO completions (training_id, athlete_id, status, submitted_at) VALUES (?, ?, 'gedaan', NOW())")
            ->execute([$trainingId, $athleteId]);

        $this->loginAs($athleteId);
        $result = $this->capture(static fn () => AthleteProfileController::show());

        self::assertSame(200, $result['status']);
        $weeks = $result['body']['kmPerWeek'];
        self::assertCount(6, $weeks);
        self::assertEquals(2.0, $weeks[5]['km']);
        self::assertEquals(0.0, $weeks[0]['km']);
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
