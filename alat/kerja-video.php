<?php
// Pekerja video: mengompres antrean satu per satu, lalu selesai. Dijalankan systemd tiap menit; kalau tidak ada antrean langsung keluar.
declare(strict_types=1);
if (PHP_SAPI !== 'cli') exit(1);
require __DIR__ . '/../app/inti.php'; require AKAR . '/app/aksi.php';
if (!ffmpeg()) exit("ffmpeg tidak ada\n");
set_time_limit(0); $kunci = fopen(dirUnggah() . '/kerja.lock', 'c'); if (!flock($kunci, LOCK_EX | LOCK_NB)) exit(0);
bersihUnggah();
$linux = PHP_OS_FAMILY === 'Linux'; $F = ffmpeg(); $P = preg_replace('/ffmpeg(\.exe)?$/', 'ffprobe$1', $F); $e = 'escapeshellarg';
$pelan = $linux ? 'timeout 5h nice -n 19 ' . (is_file('/usr/bin/ionice') ? 'ionice -c3 ' : '') : ''; $nol = $linux ? '/dev/null' : 'NUL';
// Hanya wadah biasa dari berkas lokal, supaya isi berkas tidak bisa menyuruh ffmpeg membuka alamat lain.
$aman = '-protocol_whitelist file,pipe -format_whitelist mov,matroska,avi,mpegts';

$periksa = function (string $f) use ($P, $e, $aman, $nol, $linux): ?array {
    $j = json_decode((string) shell_exec(($linux ? 'timeout 60 ' : '') . $e($P) . " -v error $aman -show_format -show_streams -of json " . $e($f) . " 2>$nol"), true); $v = $a = null;
    foreach ($j['streams'] ?? [] as $s) { if ($s['codec_type'] === 'video' && !$v && empty($s['disposition']['attached_pic'])) $v = $s; if ($s['codec_type'] === 'audio' && !$a) $a = $s; }
    if (!$v) return null; $r = 0; foreach ($v['side_data_list'] ?? [] as $x) $r = (int) ($x['rotation'] ?? $r); [$w, $h] = [(int) $v['width'], (int) $v['height']]; if (abs($r) % 180 === 90) [$w, $h] = [$h, $w];
    return ['w' => $w, 'h' => $h, 'putar' => $r, 'durasi' => (float) ($j['format']['duration'] ?? $v['duration'] ?? 0), 'bit' => (int) ($j['format']['bit_rate'] ?? 0), 'wadah' => (string) ($j['format']['format_name'] ?? ''), 'v' => $v['codec_name'] ?? '', 'pix' => $v['pix_fmt'] ?? '', 'warna' => $v['color_transfer'] ?? '', 'a' => $a['codec_name'] ?? '',
        'jenisA' => $a['codec_tag_string'] ?? ''];
};
/** Jalankan ffmpeg sambil mencatat kemajuannya. */
$jalan = function (string $arg, float $durasi, string $pct) use ($F, $e, $pelan): bool {
    $p = proc_open($pelan . $e($F) . " -hide_banner -loglevel error -nostdin -y $arg", [1 => ['pipe', 'w'], 2 => ['file', "$pct.log", 'w']], $pipa); if (!$p) return false; $t = 0;
    while (($b = fgets($pipa[1])) !== false) if (preg_match('/^out_time_us=(\d+)/', $b, $m) && time() - $t >= 2 && $durasi > 0) { $t = time(); file_put_contents($pct, (string) min(99, (int) ($m[1] / 10000 / $durasi))); }
    fclose($pipa[1]); $x = proc_close($p); if ($x) error_log("ffmpeg $x: " . mb_substr((string) @file_get_contents("$pct.log"), 0, 400)); @unlink("$pct.log"); return $x === 0;
};
while ($f = satu("SELECT * FROM foto WHERE jenis='video' AND siap=0 ORDER BY id LIMIT 1")) {
    $id = (int) $f['id']; $d = dirUnggah() . '/' . substr($f['file'], 0, 24); $src = "$d.src"; $out = "$d.out.mp4"; $dir = folderMedia($f['file']); if (!is_dir($dir)) mkdir($dir, 0770, true);
    $gagal = function (string $kenapa) use ($id, $f, $d) { q('UPDATE foto SET siap=-1 WHERE id=? AND siap=0', [$id]); buangSisaVideo($f['file']); file_put_contents("$d.pct", $kenapa); denyut(); fwrite(STDERR, "video $id: $kenapa\n"); };
    $coba = (int) @file_get_contents("$d.coba"); if (!is_file($src)) { $gagal('Berkas aslinya tidak ada. Unggah lagi.'); continue; }
    if ($coba >= 3) { $gagal('Videonya tidak bisa diolah.'); continue; } file_put_contents("$d.coba", (string) ($coba + 1)); file_put_contents("$d.pct", '0');
    $i = $periksa($src); if (!$i) { $gagal('Videonya rusak atau tidak terbaca.'); continue; }
    if ($i['durasi'] > VIDEO_DETIK) { $gagal('Videonya lebih dari 30 menit.'); continue; }
    $web = $i['v'] === 'h264' && in_array($i['pix'], ['yuv420p', 'yuvj420p'], true) && in_array($i['a'], ['', 'aac'], true) && str_contains($i['wadah'], 'mp4');
    $salin = "$aman -i " . $e($src) . ' -map 0:V:0 -map 0:a:0? -c copy -map_metadata -1 -movflags +faststart -f mp4 -progress pipe:1 ' . $e($out);
    if ($web && min($i['w'], $i['h']) <= 720 && max($i['w'], $i['h']) <= 1280 && $i['bit'] < 2_200_000) $ok = $jalan($salin, $i['durasi'], "$d.pct");
    else {
        $hdr = $i['warna'] === 'smpte2084' ? 2 : ($i['warna'] === 'arib-std-b67' ? 1 : 0);
        $skala = "scale='if(gt(iw,ih),min(1280,iw),min(720,iw))':'if(gt(iw,ih),min(720,ih),min(1280,ih))':force_original_aspect_ratio=decrease:force_divisible_by=2:flags=bicubic";
        // Video HDR diubah ke warna biasa. PQ dipetakan benar di percobaan pertama; kalau gagal, dan untuk HLG iPhone, cukup konversi ringan.
        $warna = $hdr === 2 && !$coba ? ',zscale=t=linear:npl=100,format=gbrpf32le,tonemap=hable:desat=0,zscale=p=bt709:t=bt709:m=bt709:r=tv' : ($hdr ? ':in_color_matrix=bt2020:out_color_matrix=bt709,eq=saturation=1.2' : '');
        $tag = $hdr ? ' -colorspace bt709 -color_primaries bt709 -color_trc bt709' : '';
        // FFmpeg lama di Windows belum mengenal fpsmax dan force_divisible_by.
        $fps = $linux ? '-fpsmax 30' : '-r 30';
        if (!$linux) $skala = str_replace(':force_divisible_by=2', '', $skala) . ',crop=trunc(iw/2)*2:trunc(ih/2)*2';
        $ok = $jalan("$aman -threads 1 -i " . $e($src) . ' -map 0:V:0 -map 0:a:0? -vf ' . $e("$skala$warna,format=yuv420p,setsar=1") . " $fps -c:v libx264 -preset veryfast -profile:v high -crf 27 -maxrate 2000k -bufsize 4000k -g 120 -threads 1 -filter_threads 1$tag -c:a aac -b:a 96k -ac 2 -map_metadata -1 -max_muxing_queue_size 1024 -movflags +faststart -f mp4 -progress pipe:1 " . $e($out), $i['durasi'], "$d.pct");
        clearstatcache(); if ($ok && $web && filesize($out) >= filesize($src)) $ok = $jalan($salin, $i['durasi'], "$d.pct");
    }
    $h = $ok ? $periksa($out) : null; clearstatcache();
    if (!$h || ($i['durasi'] > 2 && $h['durasi'] < $i['durasi'] * .9)) { @unlink($out); if ($coba + 1 < 3) sleep(2); continue; }
    // Dihapus pengguna saat sedang diolah.
    if (!nilai('SELECT 1 FROM foto WHERE id=? AND siap=0', [$id])) { buangSisaVideo($f['file']); continue; }
    try { ruangGaleri((int) filesize($out), PHP_INT_MAX >> 1); } catch (Galat $g) { $gagal($g->getMessage()); continue; }
    $k = $dir . 'k_' . $f['file'];
    exec(($linux ? 'timeout 60 nice -n 19 ' : '') . $e($F) . ' -hide_banner -loglevel error -nostdin -y -ss ' . sprintf('%.2F', min(1, $h['durasi'] / 3)) . ' -i ' . $e($out) . ' -frames:v 1 -vf ' . $e("scale='if(gt(iw,ih),-2,520)':'if(gt(iw,ih),520,-2)'") . ' -q:v 3 ' . $e("$d.jpg") . " 2>$nol");
    $wrn = $f['warna'];
    if (is_file("$d.jpg") && ($g = @imagecreatefromjpeg("$d.jpg"))) { imagewebp($g, "$k.baru", 78); rename("$k.baru", $k); $c = imagecolorat(imagescale($g, 1, 1), 0, 0); $wrn = sprintf('#%06x', $c & 0xffffff); }
    rename($out, $dir . $f['file']); clearstatcache();
    q('UPDATE foto SET siap=1,w=?,h=?,durasi=?,ukuran=?,ukecil=?,warna=? WHERE id=?', [$h['w'], $h['h'], (int) round($h['durasi']), filesize($dir . $f['file']), (int) @filesize($k), $wrn, $id]);
    buangSisaVideo($f['file']); denyut(); echo "video $id: ", round($f['asli'] / 1048576, 1), ' MB jadi ', round(filesize($dir . $f['file']) / 1048576, 1), " MB\n";
}
