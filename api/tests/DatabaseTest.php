<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Database;
use PDO;
use PHPUnit\Framework\TestCase;

final class DatabaseTest extends TestCase
{
    public function testConnectsToTestDatabaseNotProduction(): void
    {
        $pdo = Database::connection();
        $dbName = $pdo->query('SELECT DATABASE()')->fetchColumn();

        self::assertSame($_ENV['DB_TEST_NAME'] ?? 'coach-atleet-test', $dbName);
    }

    public function testExpectedTablesExist(): void
    {
        $pdo = Database::connection();
        $tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);

        foreach (['users', 'trainings', 'blocks', 'schema_rows', 'completions', 'complaints', 'chats'] as $expected) {
            self::assertContains($expected, $tables);
        }
    }
}
