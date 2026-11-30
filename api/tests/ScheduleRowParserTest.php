<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Services\ScheduleRowParser;
use PHPUnit\Framework\TestCase;

final class ScheduleRowParserTest extends TestCase
{
    public function testParsesARunningLineWithVolumeIntensityAndRest(): void
    {
        $rows = ScheduleRowParser::parse('300m 4x 42-43s 5:00');

        self::assertCount(1, $rows);
        self::assertSame('300m', $rows[0]['exercise']);
        self::assertSame('4x', $rows[0]['volume']);
        self::assertSame('42-43s', $rows[0]['intensity']);
        self::assertSame('5:00', $rows[0]['rest']);
        self::assertFalse($rows[0]['needsReview']);
    }

    public function testParsesAStrengthLineWithMultiplicationSign(): void
    {
        $rows = ScheduleRowParser::parse('Back squat 4×3 85% 1RM 2:00');

        self::assertSame('Back squat', $rows[0]['exercise']);
        self::assertSame('4×3', $rows[0]['volume']);
        self::assertSame('85% 1RM', $rows[0]['intensity']);
        self::assertSame('2:00', $rows[0]['rest']);
    }

    public function testFlagsUnrecognizedLineForReview(): void
    {
        $rows = ScheduleRowParser::parse('Even rustig uitlopen, geen haast');

        self::assertTrue($rows[0]['needsReview']);
        self::assertNull($rows[0]['volume']);
    }

    public function testSkipsBlankLinesAndParsesMultipleLines(): void
    {
        $rows = ScheduleRowParser::parse("300m 4x 42-43s 5:00\n\nHang clean 4x2 RPE 8 2:00");

        self::assertCount(2, $rows);
        self::assertSame('Hang clean', $rows[1]['exercise']);
    }
}
