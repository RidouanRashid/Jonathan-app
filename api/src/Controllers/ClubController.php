<?php

declare(strict_types=1);

namespace CoachAtleet\Controllers;

use CoachAtleet\Auth;
use CoachAtleet\Database;
use CoachAtleet\Json;
use CoachAtleet\Response;
use CoachAtleet\Services\StandardExerciseLibrary;
use DateTimeImmutable;
use PDO;

// 1.12/8.27 "Wachten op goedkeuring club" / 8.28 "Clubbeheer – coaches". Een club wordt
// expliciet aangemaakt door een coach (die er dan meteen beheerder van is); andere coaches
// kunnen zich alleen via een uitnodigingslink van die club aanmelden (zie
// AuthController::register()) en wachten dan op goedkeuring. Zie migratie 026 voor waarom
// er bewust geen automatische koppeling op basis van gelijke vrije-tekst clubnaam bestaat.
final class ClubController
{
    public static function create(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $profile = $pdo->prepare('SELECT club_id, club_name, is_coach FROM coach_profiles cp JOIN users u ON u.id = cp.user_id WHERE cp.user_id = ?');
        $profile->execute([$coachId]);
        $row = $profile->fetch();

        if ($row === false || !$row['is_coach']) {
            Response::error('forbidden', 403);
            return;
        }
        if ($row['club_id'] !== null) {
            Response::error('already_has_club', 409);
            return;
        }

        $input = Json::body();
        $name = trim((string) ($input['name'] ?? $row['club_name'] ?? ''));
        if ($name === '') {
            Response::error('name_required', 422);
            return;
        }

        $pdo->prepare('INSERT INTO clubs (name) VALUES (?)')->execute([$name]);
        $clubId = (int) $pdo->lastInsertId();

        $pdo->prepare('UPDATE coach_profiles SET club_id = ?, club_name = ?, is_club_admin = 1 WHERE user_id = ?')
            ->execute([$clubId, $name, $coachId]);

        Response::json(['id' => $clubId, 'name' => $name], 201);
    }

    public static function show(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $club = self::requireOwnClub($pdo, $coachId);
        if ($club === null) {
            return;
        }

        $coaches = $pdo->prepare(
            "SELECT u.id, u.name, u.email, cp.disciplines, cp.approval_status, cp.is_club_admin, u.created_at,
                    (SELECT COUNT(*) FROM coach_athlete_links l WHERE l.coach_id = u.id AND l.status = 'accepted') AS athlete_count
             FROM coach_profiles cp
             JOIN users u ON u.id = cp.user_id
             WHERE cp.club_id = ?
             ORDER BY u.created_at"
        );
        $coaches->execute([$club['id']]);
        $rows = $coaches->fetchAll();

        $pending = array_values(array_filter($rows, static fn (array $r) => $r['approval_status'] === 'pending'));
        $approved = array_values(array_filter($rows, static fn (array $r) => $r['approval_status'] === 'approved'));

        $standardCount = count(StandardExerciseLibrary::all());
        $clubExerciseCount = $pdo->prepare(
            "SELECT COUNT(*) FROM exercise_library el
             JOIN coach_profiles cp ON cp.user_id = el.added_by_coach_id
             WHERE cp.club_id = ?"
        );
        $clubExerciseCount->execute([$club['id']]);

        $inviteLink = null;
        if ($club['invite_slug'] !== null && $club['invite_expires_at'] !== null
            && new DateTimeImmutable($club['invite_expires_at']) > new DateTimeImmutable()) {
            $inviteLink = [
                'url' => ($_ENV['APP_URL'] ?? '') . '/registreren?club=' . $club['invite_slug'],
                'expiresAt' => $club['invite_expires_at'],
            ];
        }

        // "Gesprek melden" (melden/blokkeren, migratie 024): een melding waarbij een van de
        // club z'n eigen coaches betrokken is (gemeld óf zelf meldde) — werd al écht
        // opgeslagen, maar had tot nu toe nergens een leesbare inbox.
        $reports = $pdo->prepare(
            "SELECT r.id, r.created_at, reporter.name AS reporter_name, reported.name AS reported_name
             FROM chat_reports r
             JOIN users reporter ON reporter.id = r.reporter_id
             JOIN users reported ON reported.id = r.reported_user_id
             LEFT JOIN coach_profiles cp_reporter ON cp_reporter.user_id = r.reporter_id
             LEFT JOIN coach_profiles cp_reported ON cp_reported.user_id = r.reported_user_id
             WHERE r.resolved_at IS NULL AND (cp_reporter.club_id = :clubId1 OR cp_reported.club_id = :clubId2)
             ORDER BY r.created_at DESC"
        );
        $reports->execute(['clubId1' => $club['id'], 'clubId2' => $club['id']]);

        Response::json([
            'name' => $club['name'],
            'trustPersonEmail' => $club['trust_person_email'],
            'inviteLink' => $inviteLink,
            'pending' => array_map(static fn (array $r) => self::formatCoach($r), $pending),
            'approved' => array_map(static fn (array $r) => self::formatCoach($r), $approved),
            'exerciseLibrary' => [
                'standardCount' => $standardCount,
                'clubCount' => (int) $clubExerciseCount->fetchColumn(),
            ],
            'reports' => array_map(static fn (array $r) => [
                'id' => (int) $r['id'],
                'reporterName' => $r['reporter_name'],
                'reportedName' => $r['reported_name'],
                'createdAt' => $r['created_at'],
            ], $reports->fetchAll()),
        ]);
    }

    // Puur informatief/archiverend — "Gesprek melden" is en blijft anoniem tegenover de
    // gemelde partij (zie ChatController::report()); dit verbergt de melding alleen uit de
    // eigen inbox van de beheerder, het verandert niets aan de gemelde chat zelf.
    public static function resolveReport(string $reportId): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $club = self::requireOwnClub($pdo, $coachId);
        if ($club === null) {
            return;
        }

        $stmt = $pdo->prepare(
            "UPDATE chat_reports r
             LEFT JOIN coach_profiles cp_reporter ON cp_reporter.user_id = r.reporter_id
             LEFT JOIN coach_profiles cp_reported ON cp_reported.user_id = r.reported_user_id
             SET r.resolved_at = NOW()
             WHERE r.id = ? AND r.resolved_at IS NULL AND (cp_reporter.club_id = ? OR cp_reported.club_id = ?)"
        );
        $stmt->execute([$reportId, $club['id'], $club['id']]);

        if ($stmt->rowCount() === 0) {
            Response::error('not_found', 404);
            return;
        }

        Response::json(['status' => 'resolved']);
    }

    public static function inviteLink(): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $club = self::requireOwnClub($pdo, $coachId);
        if ($club === null) {
            return;
        }

        $slug = bin2hex(random_bytes(12));
        $expiresAt = (new DateTimeImmutable('+7 days'))->format('Y-m-d H:i:s');
        $pdo->prepare('UPDATE clubs SET invite_slug = ?, invite_expires_at = ? WHERE id = ?')
            ->execute([$slug, $expiresAt, $club['id']]);

        Response::json([
            'url' => ($_ENV['APP_URL'] ?? '') . '/registreren?club=' . $slug,
            'expiresAt' => $expiresAt,
        ], 201);
    }

    public static function approve(string $targetCoachId): void
    {
        self::resolvePending($targetCoachId, static function (PDO $pdo, int $targetId): void {
            $pdo->prepare("UPDATE coach_profiles SET approval_status = 'approved' WHERE user_id = ?")->execute([$targetId]);
            Response::json(['status' => 'approved']);
        });
    }

    // "Weigeren": het account is brand-new en pending (geen atleten/trainingen/iets anders
    // ooit gehad), dus meteen definitief verwijderen i.p.v. de bestaande 30-dagen-zachte
    // verwijdering voor échte, actieve accounts (zie AccountDelete.tsx) — hier is niets te
    // verliezen en een directe, duidelijke afwijzing past beter bij het "Weigeren"-knopje.
    public static function decline(string $targetCoachId): void
    {
        self::resolvePending($targetCoachId, static function (PDO $pdo, int $targetId): void {
            $pdo->prepare('DELETE FROM users WHERE id = ?')->execute([$targetId]);
            Response::json(['status' => 'declined']);
        });
    }

    private static function resolvePending(string $targetCoachId, callable $onValid): void
    {
        $coachId = Auth::requireLogin();
        if ($coachId === null) {
            return;
        }

        $pdo = Database::connection();
        $club = self::requireOwnClub($pdo, $coachId);
        if ($club === null) {
            return;
        }

        $target = $pdo->prepare("SELECT user_id FROM coach_profiles WHERE user_id = ? AND club_id = ? AND approval_status = 'pending'");
        $target->execute([$targetCoachId, $club['id']]);
        if ($target->fetch() === false) {
            Response::error('not_found', 404);
            return;
        }

        $onValid($pdo, (int) $targetCoachId);
    }

    /** @return array<string, mixed>|null */
    private static function requireOwnClub(PDO $pdo, int $coachId): ?array
    {
        $stmt = $pdo->prepare(
            'SELECT c.id, c.name, c.trust_person_email, c.invite_slug, c.invite_expires_at
             FROM coach_profiles cp JOIN clubs c ON c.id = cp.club_id
             WHERE cp.user_id = ? AND cp.is_club_admin = 1'
        );
        $stmt->execute([$coachId]);
        $club = $stmt->fetch();

        if ($club === false) {
            Response::error('forbidden', 403);
            return null;
        }

        return $club;
    }

    /** @param array<string, mixed> $row */
    private static function formatCoach(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'name' => $row['name'],
            'email' => $row['email'],
            'disciplines' => $row['disciplines'] !== null && $row['disciplines'] !== '' ? explode(',', $row['disciplines']) : [],
            'athleteCount' => (int) $row['athlete_count'],
            'isClubAdmin' => (bool) $row['is_club_admin'],
            'registeredAt' => $row['created_at'],
        ];
    }
}
