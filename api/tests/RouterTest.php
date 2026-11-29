<?php

declare(strict_types=1);

namespace CoachAtleet\Tests;

use CoachAtleet\Router;
use PHPUnit\Framework\TestCase;

final class RouterTest extends TestCase
{
    public function testDispatchesMatchingRouteWithParams(): void
    {
        $router = new Router();
        $received = null;

        $router->get('/api/athletes/:id', function (string $id) use (&$received) {
            $received = $id;
        });

        $router->dispatch('GET', '/api/athletes/42');

        self::assertSame('42', $received);
    }

    public function testReturns404ForUnknownRoute(): void
    {
        $router = new Router();
        $router->get('/api/health', function () {});

        ob_start();
        $router->dispatch('GET', '/api/onbekend');
        $body = ob_get_clean();

        self::assertStringContainsString('Niet gevonden', (string) $body);
    }
}
