<?php

declare(strict_types=1);

/**
 * Downloadt de Tesseract-taalbestanden (Nederlands + Engels) naar api/storage/tessdata,
 * zodat de foto-upload (2.10, OCR) geen systeembrede installatie nodig heeft buiten de
 * Tesseract-engine zelf (zie README voor de installatie-instructie met winget).
 *
 * Gebruik: C:\xampp\php\php.exe database\setup-ocr.php
 */

$targetDir = dirname(__DIR__) . '/api/storage/tessdata';
if (!is_dir($targetDir) && !mkdir($targetDir, 0777, true) && !is_dir($targetDir)) {
    fwrite(STDERR, "Kon map niet aanmaken: {$targetDir}\n");
    exit(1);
}

$files = [
    'nld.traineddata' => 'https://github.com/tesseract-ocr/tessdata_fast/raw/main/nld.traineddata',
    'eng.traineddata' => 'https://github.com/tesseract-ocr/tessdata_fast/raw/main/eng.traineddata',
];

foreach ($files as $filename => $url) {
    $path = $targetDir . '/' . $filename;
    if (file_exists($path)) {
        echo "- {$filename} bestaat al\n";
        continue;
    }

    echo "Downloaden: {$filename}...\n";
    $data = file_get_contents($url);
    if ($data === false) {
        fwrite(STDERR, "Download mislukt voor {$filename}\n");
        exit(1);
    }
    file_put_contents($path, $data);
    echo "+ {$filename} opgeslagen\n";
}

echo "Klaar. Controleer met: \"C:\\Program Files\\Tesseract-OCR\\tesseract.exe\" --tessdata-dir \"{$targetDir}\" --list-langs\n";
