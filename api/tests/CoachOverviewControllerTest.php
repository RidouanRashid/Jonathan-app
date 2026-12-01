<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\CoachOverviewController;

final class CoachOverviewControllerTest extends DatabaseTestCase
{
    public function testRequiresLogin(): void
    {
        $result = $this->capture(static fn () => CoachOverviewController::show());
        self::assertSame(401, $result['status']);
    }

    public function testShowsPendingComplaintsAndTodayTrainings(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at)
             VALUES (?, ?, 'accepted', 'athlete', NOW())"
        )->execute([$coachId, $athleteId]);
        $this->pdo->prepare(
            "INSERT INTO complaints (athlete_id, context, body_location, side, pain_level, kind)
             VALUES (?, 'na_afloop', 'Enkel', 'links', 6, 'plotseling')"
        )->execute([$athleteId]);
        $this->pdo->prepare(
            "INSERT INTO trainings (created_by_coach_id, title, training_date, training_time, status)
             VALUES (?, 'Tempo 300m + kracht', CURDATE(), '17:30:00', 'gepubliceerd')"
        )->execute([$coachId]);

        $this->loginAs($coachId);
        $result = $this->capture(static fn () => CoachOverviewController::show());

        self::assertSame(200, $result['status']);
        self::assertSame('Mark Koster', $result['body']['coachName']);
        self::assertCount(1, $result['body']['actionNeeded']['complaints']);
        self::assertSame('Sanne de Vries', $result['body']['actionNeeded']['complaints'][0]['athleteName']);
        self::assertCount(1, $result['body']['todayTrainings']);
        self::assertSame('Tempo 300m + kracht', $result['body']['todayTrainings'][0]['title']);
    }

    public function testStatsTilesCountTodayAndThisMonth(): void
    {
        $coachId = $this->createUser('mark2@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $athlete1 = $this->createUser('sanne2@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $athlete2 = $this->createUser('milan2@voorbeeld.nl', 'wachtwoord123', 'Milan Jansen');
        foreach ([$athlete1, $athlete2] as $athleteId) {
            $this->pdo->prepare(
                "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at)
                 VALUES (?, ?, 'accepted', 'athlete', NOW())"
            )->execute([$coachId, $athleteId]);
        }

        // Vandaag: 1 training, 2 toegewezen atleten, 1 ingevuld.
        $this->pdo->prepare(
            "INSERT INTO trainings (created_by_coach_id, title, training_date, status) VALUES (?, 'Tempo', CURDATE(), 'gepubliceerd')"
        )->execute([$coachId]);
        $trainingId = (int) $this->pdo->lastInsertId();
        foreach ([$athlete1, $athlete2] as $athleteId) {
            $this->pdo->prepare('INSERT INTO training_assignments (training_id, athlete_id) VALUES (?, ?)')->execute([$trainingId, $athleteId]);
        }
        $this->pdo->prepare(
            "INSERT INTO completions (training_id, athlete_id, status, submitted_at) VALUES (?, ?, 'gedaan', NOW())"
        )->execute([$trainingId, $athlete1]);

        // Klacht vandaag.
        $this->pdo->prepare(
            "INSERT INTO complaints (athlete_id, context, body_location, side, pain_level, kind, created_at)
             VALUES (?, 'na_afloop', 'Enkel', 'links', 6, 'plotseling', NOW())"
        )->execute([$athlete1]);

        // Ongelezen bericht van de atleet aan de coach.
        $this->pdo->prepare("INSERT INTO chats (type) VALUES ('direct')")->execute();
        $chatId = (int) $this->pdo->lastInsertId();
        foreach ([$coachId, $athlete1] as $userId) {
            $this->pdo->prepare('INSERT INTO chat_participants (chat_id, user_id) VALUES (?, ?)')->execute([$chatId, $userId]);
        }
        $this->pdo->prepare('INSERT INTO messages (chat_id, sender_id, body) VALUES (?, ?, ?)')->execute([$chatId, $athlete1, 'Hallo coach']);

        $this->loginAs($coachId);
        $result = $this->capture(static fn () => CoachOverviewController::show());

        $stats = $result['body']['stats'];
        self::assertSame(1, $stats['filledTodayDone']);
        self::assertSame(2, $stats['filledTodayTotal']);
        self::assertSame(1, $stats['complaintsToday']);
        self::assertSame(100, $stats['presencePercentage']);
        self::assertSame(1, $stats['unreadMessages']);
    }
}
