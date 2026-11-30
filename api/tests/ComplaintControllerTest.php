<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\ComplaintController;
use CoachAtleet\Json;

final class ComplaintControllerTest extends DatabaseTestCase
{
    public function testCreateStoresVoorafComplaintWithoutTraining(): void
    {
        $athleteId = $this->createUser('sanne5@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->loginAs($athleteId);

        Json::setTestBody([
            'context' => 'vooraf',
            'body_location' => 'Enkel',
            'side' => 'links',
            'pain_level' => 4,
            'kind' => 'stijfheid',
        ]);
        $result = $this->capture(static fn () => ComplaintController::create());

        self::assertSame(201, $result['status']);
        $row = $this->pdo->prepare('SELECT context, training_id FROM complaints WHERE id = ?');
        $row->execute([$result['body']['id']]);
        $complaint = $row->fetch();
        self::assertSame('vooraf', $complaint['context']);
        self::assertNull($complaint['training_id']);
    }

    public function testCreateRejectsTrainingTheAthleteIsNotAssignedTo(): void
    {
        $coachId = $this->createUser('mark5@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne6@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->pdo->prepare("INSERT INTO trainings (created_by_coach_id, title, training_date, status) VALUES (?, 'Tempo', '2026-12-02', 'gepubliceerd')")
            ->execute([$coachId]);
        $trainingId = (int) $this->pdo->lastInsertId();

        $this->loginAs($athleteId);
        Json::setTestBody([
            'context' => 'na_afloop',
            'training_id' => $trainingId,
            'body_location' => 'Kuit',
            'side' => 'rechts',
            'pain_level' => 3,
            'kind' => 'plotseling',
        ]);
        $result = $this->capture(static fn () => ComplaintController::create());

        self::assertSame(403, $result['status']);
    }

    public function testShowRequiresAcceptedLink(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark', isAthlete: false, isCoach: true);
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne de Vries');
        $this->pdo->prepare(
            "INSERT INTO complaints (athlete_id, context, body_location, side, pain_level, kind)
             VALUES (?, 'na_afloop', 'Enkel', 'links', 6, 'plotseling')"
        )->execute([$athleteId]);
        $complaintId = (int) $this->pdo->lastInsertId();

        $this->loginAs($coachId);
        $noLink = $this->capture(static fn () => ComplaintController::show((string) $complaintId));
        self::assertSame(404, $noLink['status']);

        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at)
             VALUES (?, ?, 'accepted', 'athlete', NOW())"
        )->execute([$coachId, $athleteId]);

        $result = $this->capture(static fn () => ComplaintController::show((string) $complaintId));
        self::assertSame(200, $result['status']);
        self::assertSame('Sanne de Vries', $result['body']['athleteName']);
        self::assertSame('links', $result['body']['side']);
    }
}
