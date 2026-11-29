<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Database;
use CoachAtleet\Json;
use PDO;
use PHPUnit\Framework\TestCase;

/**
 * Elke test begint met een schone `coach-atleet-test` (zie CLAUDE.md) en een lege sessie.
 */
abstract class DatabaseTestCase extends TestCase
{
    protected PDO $pdo;

    protected function setUp(): void
    {
        parent::setUp();
        $this->pdo = Database::connection();
        $this->resetDatabase();
        $_SESSION = [];
        Json::setTestBody(null);
    }

    protected function tearDown(): void
    {
        $_SESSION = [];
        Json::setTestBody(null);
        parent::tearDown();
    }

    private function resetDatabase(): void
    {
        // DELETE i.p.v. TRUNCATE: TRUNCATE herbouwt elke InnoDB-tabel (~1.4s voor alle
        // tabellen samen), DELETE op een (bijna) lege tabel is vrijwel instant (~25ms).
        // Geen test steunt op specifieke auto-increment-waarden, dus dat hoeft niet gereset.
        $tables = $this->pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);

        $this->pdo->exec('SET FOREIGN_KEY_CHECKS = 0');
        foreach ($tables as $table) {
            if ($table === 'migrations') {
                continue;
            }
            $this->pdo->exec("DELETE FROM `{$table}`");
        }
        $this->pdo->exec('SET FOREIGN_KEY_CHECKS = 1');
    }

    protected function loginAs(int $userId): void
    {
        $_SESSION['user_id'] = $userId;
    }

    /** @return array{status: int, body: array<string, mixed>} */
    protected function capture(callable $fn): array
    {
        ob_start();
        $fn();
        $body = (string) ob_get_clean();

        return [
            'status' => http_response_code(),
            'body' => json_decode($body, true) ?? [],
        ];
    }

    protected function createUser(
        string $email,
        string $password,
        string $name,
        bool $isAthlete = true,
        bool $isCoach = false,
    ): int {
        $this->pdo->prepare(
            'INSERT INTO users (email, password_hash, name, is_athlete, is_coach, active_role)
             VALUES (?, ?, ?, ?, ?, ?)'
        )->execute([
            $email,
            password_hash($password, PASSWORD_DEFAULT),
            $name,
            $isAthlete ? 1 : 0,
            $isCoach ? 1 : 0,
            $isCoach && !$isAthlete ? 'coach' : 'athlete',
        ]);
        $userId = (int) $this->pdo->lastInsertId();

        if ($isAthlete) {
            $this->pdo->prepare('INSERT INTO athlete_profiles (user_id) VALUES (?)')->execute([$userId]);
        }
        if ($isCoach) {
            $this->pdo->prepare('INSERT INTO coach_profiles (user_id, code) VALUES (?, ?)')
                ->execute([$userId, strtoupper(substr(bin2hex(random_bytes(4)), 0, 6))]);
        }

        return $userId;
    }
}
