<?php

declare(strict_types=1);

namespace CoachAtleet\Services;

use Smalot\PdfParser\Parser;

final class PdfTextExtractor
{
    public static function extract(string $filePath): string
    {
        $parser = new Parser();
        $pdf = $parser->parseFile($filePath);

        return $pdf->getText();
    }
}
