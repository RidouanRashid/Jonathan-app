<?php

declare(strict_types=1);

namespace CoachAtleet\Services;

use RuntimeException;

/**
 * Roept de lokaal geïnstalleerde Tesseract-engine aan (geen cloud-OCR — zie CLAUDE.md,
 * privacygevoelige gegevens van minderjarigen blijven op de server). Taalbestanden
 * (nld/eng) staan projectlokaal in api/storage/tessdata (zie database/setup-ocr.php),
 * zodat geen systeembrede admin-installatie nodig is buiten de Tesseract-engine zelf.
 */
final class OcrTextExtractor
{
    public static function isAvailable(): bool
    {
        return self::binaryPath() !== null;
    }

    public static function extract(string $imagePath): string
    {
        $binary = self::binaryPath();
        if ($binary === null) {
            throw new RuntimeException('ocr_not_available');
        }

        $tessdataDir = self::tessdataDir();
        $outputBase = tempnam(sys_get_temp_dir(), 'ocr_');
        if ($outputBase === false) {
            throw new RuntimeException('temp_file_failed');
        }

        $cmd = sprintf(
            '%s %s %s --tessdata-dir %s -l nld+eng 2>&1',
            escapeshellarg($binary),
            escapeshellarg($imagePath),
            escapeshellarg($outputBase),
            escapeshellarg($tessdataDir)
        );
        exec($cmd, $output, $exitCode);

        $textFile = $outputBase . '.txt';
        $text = file_exists($textFile) ? (string) file_get_contents($textFile) : '';
        @unlink($textFile);
        @unlink($outputBase);

        if ($exitCode !== 0) {
            throw new RuntimeException('ocr_failed: ' . implode("\n", $output));
        }

        return $text;
    }

    private static function binaryPath(): ?string
    {
        $path = $_ENV['TESSERACT_PATH'] ?? null;

        return ($path !== null && is_string($path) && file_exists($path)) ? $path : null;
    }

    private static function tessdataDir(): string
    {
        // dirname(__DIR__) = api/src -> dirname(__DIR__, 2) = api -> + /storage/tessdata.
        $default = dirname(__DIR__, 2) . '/storage/tessdata';
        $configured = $_ENV['TESSDATA_PATH'] ?? null;

        if (is_string($configured) && is_dir($configured)) {
            return $configured;
        }

        return $default;
    }
}
