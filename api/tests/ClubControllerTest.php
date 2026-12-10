<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Controllers\AuthController;
use CoachAtleet\Controllers\ClubController;
use CoachAtleet\Json;

final class ClubControllerTest extends DatabaseTestCase
{
    public function testCreateMakesCoachClubAdmin(): void
    {
        $coachId = $this->createUser('mark@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $this->loginAs($coachId);

        Json::setTestBody(['name' => 'AV Sprint']);
        $result = $this->capture(static fn () => ClubController::create());

        self::assertSame(201, $result['status']);
        $stmt = $this->pdo->prepare('SELECT club_id, is_club_admin, approval_status FROM coach_profiles WHERE user_id = ?');
        $stmt->execute([$coachId]);
        $row = $stmt->fetch();
        self::assertNotNull($row['club_id']);
        self::assertSame('1', (string) $row['is_club_admin']);
        self::assertSame('approved', $row['approval_status']);
    }

    public function testCreateFailsIfAlreadyHasClub(): void
    {
        $coachId = $this->createUser('mark2@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $this->loginAs($coachId);
        Json::setTestBody(['name' => 'AV Sprint']);
        $this->capture(static fn () => ClubController::create());

        Json::setTestBody(['name' => 'Andere club']);
        $result = $this->capture(static fn () => ClubController::create());

        self::assertSame(409, $result['status']);
        self::assertSame('already_has_club', $result['body']['error']);
    }

    public function testRegisterWithInviteLinkMakesCoachPendingAndNotFindable(): void
    {
        $adminId = $this->createUser('mark3@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $this->loginAs($adminId);
        Json::setTestBody(['name' => 'AV Sprint']);
        $this->capture(static fn () => ClubController::create());
        $invite = $this->capture(static fn () => ClubController::inviteLink());
        $url = (string) $invite['body']['url'];
        $slug = substr($url, strpos($url, 'club=') + 5);

        $_SESSION = [];
        Json::setTestBody([
            'name' => 'Esther Visser',
            'email' => 'esther@voorbeeld.nl',
            'password' => 'wachtwoord123',
            'is_coach' => true,
            'club_invite_slug' => $slug,
        ]);
        $register = $this->capture(static fn () => AuthController::register());

        self::assertSame(201, $register['status']);
        self::assertTrue($register['body']['coachApprovalPending']);
        self::assertSame('AV Sprint', $register['body']['clubName']);

        $stmt = $this->pdo->prepare('SELECT approval_status, club_id FROM coach_profiles WHERE user_id = ?');
        $stmt->execute([$register['body']['id']]);
        $row = $stmt->fetch();
        self::assertSame('pending', $row['approval_status']);
        self::assertNotNull($row['club_id']);
    }

    public function testRegisterWithInvalidInviteSlugFails(): void
    {
        Json::setTestBody([
            'name' => 'Esther Visser',
            'email' => 'esther2@voorbeeld.nl',
            'password' => 'wachtwoord123',
            'is_coach' => true,
            'club_invite_slug' => 'onbekende-slug',
        ]);
        $result = $this->capture(static fn () => AuthController::register());

        self::assertSame(422, $result['status']);
        self::assertSame('invalid_or_expired_invite', $result['body']['error']);

        $count = $this->pdo->query("SELECT COUNT(*) FROM users WHERE email = 'esther2@voorbeeld.nl'")->fetchColumn();
        self::assertSame('0', (string) $count);
    }

    private function setUpClubWithPendingCoach(): array
    {
        $adminId = $this->createUser('mark4@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $this->loginAs($adminId);
        Json::setTestBody(['name' => 'AV Sprint']);
        $this->capture(static fn () => ClubController::create());
        $invite = $this->capture(static fn () => ClubController::inviteLink());
        $url = (string) $invite['body']['url'];
        $slug = substr($url, strpos($url, 'club=') + 5);

        $_SESSION = [];
        Json::setTestBody([
            'name' => 'Esther Visser',
            'email' => 'esther3@voorbeeld.nl',
            'password' => 'wachtwoord123',
            'is_coach' => true,
            'club_invite_slug' => $slug,
        ]);
        $register = $this->capture(static fn () => AuthController::register());
        $pendingId = (int) $register['body']['id'];

        return [$adminId, $pendingId];
    }

    public function testAdminCanApprovePendingCoach(): void
    {
        [$adminId, $pendingId] = $this->setUpClubWithPendingCoach();

        $this->loginAs($adminId);
        $result = $this->capture(static fn () => ClubController::approve((string) $pendingId));

        self::assertSame(200, $result['status']);
        $stmt = $this->pdo->prepare('SELECT approval_status FROM coach_profiles WHERE user_id = ?');
        $stmt->execute([$pendingId]);
        self::assertSame('approved', $stmt->fetchColumn());
    }

    public function testAdminCanDeclinePendingCoachWhichDeletesTheAccount(): void
    {
        [$adminId, $pendingId] = $this->setUpClubWithPendingCoach();

        $this->loginAs($adminId);
        $result = $this->capture(static fn () => ClubController::decline((string) $pendingId));

        self::assertSame(200, $result['status']);
        $count = $this->pdo->prepare('SELECT COUNT(*) FROM users WHERE id = ?');
        $count->execute([$pendingId]);
        self::assertSame('0', (string) $count->fetchColumn());
    }

    public function testNonAdminCannotApproveOrSeeClub(): void
    {
        [, $pendingId] = $this->setUpClubWithPendingCoach();
        $outsiderId = $this->createUser('milan@voorbeeld.nl', 'wachtwoord123', 'Milan', isAthlete: false, isCoach: true);

        $this->loginAs($outsiderId);
        $show = $this->capture(static fn () => ClubController::show());
        self::assertSame(403, $show['status']);

        $approve = $this->capture(static fn () => ClubController::approve((string) $pendingId));
        self::assertSame(403, $approve['status']);
    }

    public function testShowListsPendingAndApprovedCoaches(): void
    {
        [$adminId] = $this->setUpClubWithPendingCoach();

        $this->loginAs($adminId);
        $result = $this->capture(static fn () => ClubController::show());

        self::assertSame(200, $result['status']);
        self::assertSame('AV Sprint', $result['body']['name']);
        self::assertCount(1, $result['body']['pending']);
        self::assertSame('Esther Visser', $result['body']['pending'][0]['name']);
        self::assertCount(1, $result['body']['approved']);
        self::assertSame('Mark Koster', $result['body']['approved'][0]['name']);
    }

    public function testPendingCoachNotFindableInSearch(): void
    {
        [, $pendingId] = $this->setUpClubWithPendingCoach();
        $athleteId = $this->createUser('sanne@voorbeeld.nl', 'wachtwoord123', 'Sanne');

        $this->loginAs($athleteId);
        $_GET['q'] = 'Esther';
        $result = $this->capture(static fn () => \CoachAtleet\Controllers\CoachController::search());

        self::assertCount(0, $result['body']['coaches']);

        Json::setTestBody(['coach_id' => $pendingId]);
        $request = $this->capture(static fn () => \CoachAtleet\Controllers\LinksController::request());
        self::assertSame(404, $request['status']);
    }

    public function testShowListsUnresolvedReportsInvolvingClubCoaches(): void
    {
        $adminId = $this->createUser('mark5@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $this->loginAs($adminId);
        Json::setTestBody(['name' => 'AV Sprint']);
        $this->capture(static fn () => ClubController::create());

        $athleteId = $this->createUser('sanne6@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $outsiderCoachId = $this->createUser('milan2@voorbeeld.nl', 'wachtwoord123', 'Milan', isAthlete: false, isCoach: true);
        // withUser() vereist sinds de security-fix een geaccepteerde koppeling.
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at) VALUES (?, ?, 'accepted', 'athlete', NOW()), (?, ?, 'accepted', 'athlete', NOW())"
        )->execute([$adminId, $athleteId, $outsiderCoachId, $athleteId]);

        $this->loginAs($athleteId);
        $chatId = $this->capture(static fn () => \CoachAtleet\Controllers\ChatController::withUser((string) $adminId))['body']['chatId'];
        $this->capture(static fn () => \CoachAtleet\Controllers\ChatController::report((string) $chatId));

        // Een melding tussen 2 buitenstaanders (geen van beiden deze club) hoort hier niet in.
        $otherChatId = $this->capture(static fn () => \CoachAtleet\Controllers\ChatController::withUser((string) $outsiderCoachId))['body']['chatId'];
        $this->capture(static fn () => \CoachAtleet\Controllers\ChatController::report((string) $otherChatId));

        $this->loginAs($adminId);
        $result = $this->capture(static fn () => ClubController::show());

        self::assertCount(1, $result['body']['reports']);
        self::assertSame('Sanne', $result['body']['reports'][0]['reporterName']);
        self::assertSame('Mark Koster', $result['body']['reports'][0]['reportedName']);
    }

    public function testResolveReportHidesItFromTheList(): void
    {
        $adminId = $this->createUser('mark6@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $this->loginAs($adminId);
        Json::setTestBody(['name' => 'AV Sprint']);
        $this->capture(static fn () => ClubController::create());

        $athleteId = $this->createUser('sanne7@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at) VALUES (?, ?, 'accepted', 'athlete', NOW())"
        )->execute([$adminId, $athleteId]);
        $this->loginAs($athleteId);
        $chatId = $this->capture(static fn () => \CoachAtleet\Controllers\ChatController::withUser((string) $adminId))['body']['chatId'];
        $reportResult = $this->capture(static fn () => \CoachAtleet\Controllers\ChatController::report((string) $chatId));
        self::assertSame(201, $reportResult['status']);

        $this->loginAs($adminId);
        $before = $this->capture(static fn () => ClubController::show());
        $reportId = $before['body']['reports'][0]['id'];

        $resolve = $this->capture(static fn () => ClubController::resolveReport((string) $reportId));
        self::assertSame(200, $resolve['status']);

        $after = $this->capture(static fn () => ClubController::show());
        self::assertCount(0, $after['body']['reports']);
    }

    public function testCannotResolveReportFromAnotherClub(): void
    {
        $adminId = $this->createUser('mark7@voorbeeld.nl', 'wachtwoord123', 'Mark Koster', isAthlete: false, isCoach: true);
        $this->loginAs($adminId);
        Json::setTestBody(['name' => 'AV Sprint']);
        $this->capture(static fn () => ClubController::create());

        $otherAdminId = $this->createUser('jan@voorbeeld.nl', 'wachtwoord123', 'Jan Bakker', isAthlete: false, isCoach: true);
        $this->loginAs($otherAdminId);
        Json::setTestBody(['name' => 'Andere club']);
        $this->capture(static fn () => ClubController::create());

        $athleteId = $this->createUser('sanne8@voorbeeld.nl', 'wachtwoord123', 'Sanne');
        $this->pdo->prepare(
            "INSERT INTO coach_athlete_links (coach_id, athlete_id, status, initiated_by, accepted_at) VALUES (?, ?, 'accepted', 'athlete', NOW())"
        )->execute([$adminId, $athleteId]);
        $this->loginAs($athleteId);
        $chatId = $this->capture(static fn () => \CoachAtleet\Controllers\ChatController::withUser((string) $adminId))['body']['chatId'];
        $this->capture(static fn () => \CoachAtleet\Controllers\ChatController::report((string) $chatId));

        $this->loginAs($adminId);
        $show = $this->capture(static fn () => ClubController::show());
        $reportId = $show['body']['reports'][0]['id'];

        $this->loginAs($otherAdminId);
        $resolve = $this->capture(static fn () => ClubController::resolveReport((string) $reportId));
        self::assertSame(404, $resolve['status']);
    }
}
