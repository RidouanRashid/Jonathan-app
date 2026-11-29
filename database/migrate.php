<?php

declare(strict_types=1);

/**
 * Voert alle genummerde migraties in dit bestand uit op `coach-atleet` (standaard)
 * of op `coach-atleet-test` (met --test). Houdt bij welke al zijn toegepast via
 * een `migrations`-tabel, zodat herhaald draaien veilig is.
 *
 * Gebruik:
 *   C:\xampp\php\php.exe database\migrate.php          -> coach-atleet
 *   C:\xampp\php\php.exe database\migrate.php --test   -> coach-atleet-test
 */

function loadEnv(string $path): void
{
    if (!file_exists($path)) {
        return;
    }
    foreach (file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#' || !str_contains($line, '=')) {
            continue;
        }
        [$key, $value] = explode('=', $line, 2);
        $key = trim($key);
        if (getenv($key) === false) {
            putenv($key . '=' . trim($value));
        }
    }
}

loadEnv(dirname(__DIR__) . '/.env');

$isTest = in_array('--test', $argv, true);
$host = getenv('DB_HOST') ?: 'localhost';
$dbUser = getenv('DB_USER') ?: 'root';
$dbPass = getenv('DB_PASS') ?: '';
$dbName = $isTest
    ? (getenv('DB_TEST_NAME') ?: 'coach-atleet-test')
    : (getenv('DB_NAME') ?: 'coach-atleet');

$pdo = new PDO("mysql:host={$host};charset=utf8mb4", $dbUser, $dbPass, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
]);

// Alleen de testdatabase mag dit script zelf aanmaken; `coach-atleet` moet al bestaan.
if ($isTest) {
    $pdo->exec("CREATE DATABASE IF NOT EXISTS `{$dbName}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
} else {
    $exists = $pdo->query("SHOW DATABASES LIKE " . $pdo->quote($dbName))->fetchColumn();
    if (!$exists) {
        fwrite(STDERR, "Database `{$dbName}` bestaat niet. Maak hem eerst aan in phpMyAdmin.\n");
        exit(1);
    }
}

$pdo->exec("USE `{$dbName}`");

$pdo->exec("CREATE TABLE IF NOT EXISTS `migrations` (
    `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `filename` VARCHAR(255) NOT NULL,
    `applied_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY `uniq_migrations_filename` (`filename`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

$applied = $pdo->query('SELECT filename FROM migrations')->fetchAll(PDO::FETCH_COLUMN);

$files = glob(__DIR__ . '/[0-9]*.sql');
sort($files, SORT_STRING);

if ($files === false || $files === []) {
    fwrite(STDERR, "Geen migratiebestanden gevonden in " . __DIR__ . "\n");
    exit(1);
}

foreach ($files as $file) {
    $name = basename($file);
    if (in_array($name, $applied, true)) {
        echo "- {$name} (al toegepast op `{$dbName}`)\n";
        continue;
    }

    $sql = file_get_contents($file);
    // Strip '-- ...' commentaarregels vóór het splitsen op ';' — anders breekt een
    // toevallige ';' in Nederlandstalige commentaartekst de boel (gebeurde eerder tweemaal).
    $withoutComments = preg_replace('/^--.*$/m', '', $sql);
    $statements = array_filter(array_map('trim', explode(';', $withoutComments)));

    try {
        foreach ($statements as $statement) {
            $pdo->exec($statement);
        }
        $pdo->prepare('INSERT INTO migrations (filename) VALUES (?)')->execute([$name]);
        echo "+ {$name} toegepast op `{$dbName}`\n";
    } catch (Throwable $e) {
        fwrite(STDERR, "Fout bij {$name}: " . $e->getMessage() . "\n");
        exit(1);
    }
}

echo "Klaar. Database `{$dbName}` is up-to-date.\n";
