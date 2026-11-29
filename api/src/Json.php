<?php

declare(strict_types=1);

namespace CoachAtleet;

final class Json
{
    /** @var array<string, mixed>|null */
    private static ?array $testOverride = null;

    /** Alleen voor tests: simuleert een JSON-requestbody zonder een echte HTTP-request. */
    public static function setTestBody(?array $body): void
    {
        self::$testOverride = $body;
    }

    /** @return array<string, mixed> */
    public static function body(): array
    {
        if (self::$testOverride !== null) {
            return self::$testOverride;
        }

        $raw = file_get_contents('php://input') ?: '';
        $data = json_decode($raw, true);

        return is_array($data) ? $data : [];
    }
}
