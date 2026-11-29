<?php

declare(strict_types=1);

namespace CoachAtleet;

/**
 * Minimale mailer via PHP's ingebouwde mail(). In deze XAMPP-dev-omgeving is er geen
 * SMTP geconfigureerd, dus mail() verstuurt doorgaans niets — de inhoud wordt daarom ook
 * altijd gelogd, zodat reset-/toestemmingslinks tijdens ontwikkelen/testen bruikbaar zijn.
 * Voor echte verzending: sendmail/SMTP instellen in php.ini op deze machine.
 */
final class Mailer
{
    public static function send(string $to, string $subject, string $body): void
    {
        // Tests controleren het database-effect (token aangemaakt), niet de verzending zelf —
        // stil blijven voorkomt trage/hangende mail()-aanroepen en PHPUnit-ruis.
        if (($_ENV['APP_ENV'] ?? 'development') === 'testing') {
            return;
        }

        error_log("[mail] aan={$to} onderwerp=\"{$subject}\"\n{$body}");
        @mail($to, $subject, $body);
    }
}
