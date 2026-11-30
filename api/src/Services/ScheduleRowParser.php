<?php

declare(strict_types=1);

namespace CoachAtleet\Services;

/**
 * Heuristische regel-herkenning voor vrije tekst (PDF-tekst, OCR-tekst, geplakte tekst).
 * Herkent regels in de vorm "Oefening · Volume · Doel · Rust", bv. "300m 4x 42-43s 5:00"
 * of "Back squat 4x3 85% 1RM 2:00". Niet elke regel is zo netjes op te splitsen — als het
 * patroon niet zeker genoeg matcht, wordt de regel gemarkeerd als `needsReview` en blijft
 * de oorspronkelijke tekst zichtbaar, zodat de coach het in 2.12 "Controleren" kan
 * corrigeren. Dit claimt bewust geen perfecte herkenning (zie CLAUDE.md).
 */
final class ScheduleRowParser
{
    /** @return list<array{raw: string, exercise: ?string, volume: ?string, intensity: ?string, rest: ?string, needsReview: bool}> */
    public static function parse(string $text): array
    {
        $rows = [];
        foreach (preg_split('/\r\n|\r|\n/', $text) as $line) {
            $line = trim($line);
            if ($line === '') {
                continue;
            }

            $rows[] = self::parseLine($line);
        }

        return $rows;
    }

    /** @return array{raw: string, exercise: ?string, volume: ?string, intensity: ?string, rest: ?string, needsReview: bool} */
    private static function parseLine(string $line): array
    {
        $rest = null;
        $remainder = $line;

        // Rust staat meestal als laatste: "5:00" of "2:00".
        if (preg_match('/^(.*?)[\s·]+(\d{1,2}:\d{2})\s*$/', $remainder, $m) === 1) {
            $remainder = trim($m[1]);
            $rest = $m[2];
        }

        // Volume: "4x", "4×3", "3x5".
        if (preg_match('/^(.*?)[\s·]+(\d+\s*[x×]\s*\d*)[\s·]+(.*)$/iu', $remainder, $m) === 1) {
            $exercise = trim($m[1]);
            $volume = str_replace(' ', '', $m[2]);
            $intensity = trim($m[3]);

            if ($exercise !== '' && $intensity !== '') {
                return ['raw' => $line, 'exercise' => $exercise, 'volume' => $volume, 'intensity' => $intensity, 'rest' => $rest, 'needsReview' => $rest === null];
            }
        }

        // Patroon niet zeker genoeg herkend — hele regel als oefening laten staan, de coach
        // vult volume/doel/rust zelf aan in 2.12.
        return ['raw' => $line, 'exercise' => $remainder !== '' ? $remainder : null, 'volume' => null, 'intensity' => null, 'rest' => $rest, 'needsReview' => true];
    }
}
