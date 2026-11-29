<?php

declare(strict_types=1);

require __DIR__ . '/../vendor/autoload.php';

$dotenv = Dotenv\Dotenv::createImmutable(dirname(__DIR__, 2));
$dotenv->safeLoad();

// Tests draaien altijd tegen de testdatabase, nooit tegen `coach-atleet`.
$_ENV['DB_NAME'] = $_ENV['DB_TEST_NAME'] ?? 'coach-atleet-test';
putenv('DB_NAME=' . $_ENV['DB_NAME']);

// Voorkomt dat Mailer::send() tijdens tests echt mail() aanroept (dat kan minutenlang
// hangen op een machine zonder geconfigureerde SMTP/sendmail).
$_ENV['APP_ENV'] = 'testing';
putenv('APP_ENV=testing');
