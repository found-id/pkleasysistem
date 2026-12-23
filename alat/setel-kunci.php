<?php
// Pasang kunci Gemini dari baris perintah: php alat/setel-kunci.php KUNCI
require __DIR__ . '/../app/inti.php'; require AKAR . '/app/ai.php';
if (!isset($argv[1])) exit("Pakai: php alat/setel-kunci.php KUNCI\n");
setel('gemini_key', trim($argv[1]));
try { echo 'Model: ', implode(', ', modelAi(true)), "\nDipakai: ", modelPilihan(), "\n"; } catch (Throwable $e) { echo 'Gagal: ', $e->getMessage(), "\n"; }
