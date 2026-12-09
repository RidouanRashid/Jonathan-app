<?php

declare(strict_types=1);

namespace CoachAtleet\Services;

/**
 * De "Standaard" (globale) laag van de oefeningenbibliotheek (2.18/8.30) — een vaste,
 * in-code lijst i.p.v. voorgevulde rijen in `coach-atleet`, omdat CLAUDE.md verbiedt
 * handmatig rijen toe te voegen aan die database buiten schema/migraties om. Zelfde soort
 * vaste keuzelijst als `REASONS`/`STATUS_OPTIONS` elders in de frontend, alleen dan
 * backend-side zodat zowel de bibliotheek-zoekactie als een eventuele toekomstige
 * alias-herkenning bij uploads 'm kunnen gebruiken.
 */
final class StandardExerciseLibrary
{
    /** @return list<array{name: string, category: string, aliases: list<string>}> */
    public static function all(): array
    {
        return [
            ['name' => 'Back squat', 'category' => 'kracht', 'aliases' => ['BS', 'backsquat']],
            ['name' => 'Front squat', 'category' => 'kracht', 'aliases' => ['FS']],
            ['name' => 'Deadlift', 'category' => 'kracht', 'aliases' => ['DL']],
            ['name' => 'Hang clean', 'category' => 'kracht', 'aliases' => ['HC']],
            ['name' => 'Power clean', 'category' => 'kracht', 'aliases' => ['PC']],
            ['name' => 'Hip thrust', 'category' => 'kracht', 'aliases' => []],
            ['name' => 'Bench press', 'category' => 'kracht', 'aliases' => ['BP']],
            ['name' => 'Start', 'category' => 'sprint', 'aliases' => []],
            ['name' => 'Vliegende 30m', 'category' => 'sprint', 'aliases' => ['vliegende 30']],
            ['name' => 'Acceleratie 20m', 'category' => 'sprint', 'aliases' => []],
            ['name' => '60m', 'category' => 'sprint', 'aliases' => []],
            ['name' => '100m', 'category' => 'sprint', 'aliases' => []],
            ['name' => '300m', 'category' => 'sprint', 'aliases' => []],
            ['name' => 'Squat jump', 'category' => 'plyo', 'aliases' => []],
            ['name' => 'Box jumps', 'category' => 'plyo', 'aliases' => []],
            ['name' => 'Bounds', 'category' => 'plyo', 'aliases' => ['hinkelpas']],
            ['name' => 'Depth jump', 'category' => 'plyo', 'aliases' => []],
            ['name' => 'Dynamische warming-up', 'category' => 'mobiliteit', 'aliases' => []],
            ['name' => 'Heupmobiliteit', 'category' => 'mobiliteit', 'aliases' => []],
            ['name' => 'Statisch rekken', 'category' => 'mobiliteit', 'aliases' => []],
            ['name' => 'Uitlopen', 'category' => 'mobiliteit', 'aliases' => []],
        ];
    }
}
