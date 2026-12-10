<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Totp;
use PHPUnit\Framework\TestCase;

final class TotpTest extends TestCase
{
    // RFC 6238 Appendix B test vector (SHA-1): ASCII secret "12345678901234567890", T=59
    // gives the 8-digit reference OTP "94287082" — our 6-digit truncation must match its
    // last 6 digits ("287082"). Verified independently against this known vector before
    // wiring Totp into the app (see project memory for the cross-check script).
    public function testMatchesRfc6238ReferenceVector(): void
    {
        $base32Secret = self::base32Encode('12345678901234567890');

        self::assertTrue(Totp::verify($base32Secret, '287082', 59, 0));
        self::assertFalse(Totp::verify($base32Secret, '287083', 59, 0));
    }

    public function testVerifyAcceptsWithinWindowAndRejectsOutside(): void
    {
        $secret = Totp::generateSecret();
        $now = 1700000000;
        $code = self::codeAt($secret, $now);

        self::assertTrue(Totp::verify($secret, $code, $now));
        self::assertTrue(Totp::verify($secret, $code, $now + 25));
        self::assertFalse(Totp::verify($secret, $code, $now + 1000));
    }

    public function testVerifyRejectsGarbageInput(): void
    {
        $secret = Totp::generateSecret();
        self::assertFalse(Totp::verify($secret, ''));
        self::assertFalse(Totp::verify($secret, 'abcdef'));
        self::assertFalse(Totp::verify($secret, '12345'));
    }

    private static function codeAt(string $secret, int $timestamp): string
    {
        $ref = new \ReflectionClass(Totp::class);
        $hotp = $ref->getMethod('hotp');
        $hotp->setAccessible(true);
        $decode = $ref->getMethod('base32Decode');
        $decode->setAccessible(true);
        $key = $decode->invoke(null, $secret);

        return $hotp->invoke(null, $key, intdiv($timestamp, 30));
    }

    private static function base32Encode(string $data): string
    {
        $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        $bits = '';
        foreach (str_split($data) as $byte) {
            $bits .= str_pad(decbin(ord($byte)), 8, '0', STR_PAD_LEFT);
        }
        $out = '';
        foreach (str_split($bits, 5) as $chunk) {
            if (strlen($chunk) < 5) {
                $chunk = str_pad($chunk, 5, '0', STR_PAD_RIGHT);
            }
            $out .= $alphabet[bindec($chunk)];
        }

        return $out;
    }
}
