<?php
// Dijalankan server tiap menit: membunyikan jadwal, menyelesaikan panggilan AI yang tertinggal, dan rangkuman tim.
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit;
require __DIR__ . '/../app/inti.php'; require AKAR . '/app/aksi.php'; require AKAR . '/app/tim.php'; require AKAR . '/app/ai.php';
ini_set('display_errors', '0'); ini_set('log_errors', '1'); ini_set('error_log', DATA . '/galat.log');
// Pekerja terpisah agar panggilan Gemini tidak menunda timer yang singkat.
if (($argv[1] ?? '') === '--alarm') {
    $kunci = fopen(DATA . '/alarm.lock', 'c');
    if (!flock($kunci, LOCK_EX | LOCK_NB)) exit;
    do {
        bunyikan();
        denyut();
        if (in_array('--sekali', $argv, true)) break;
        usleep(750000);
    } while (true);
    exit;
}
$kunci = fopen(DATA . '/detak.lock', 'c'); if (!flock($kunci, LOCK_EX | LOCK_NB)) exit;
$SAYA = null; $VIA = 'AI'; detak();
