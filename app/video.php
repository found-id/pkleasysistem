<?php
// Video: unggah bertahap yang bisa dilanjutkan, pengompresan di latar belakang (alat/kerja-video.php), dan pengiriman per potong.
declare(strict_types=1);

const VIDEO_MAKS = 4 * 1024 ** 3;   // berkas asli
const VIDEO_DETIK = 1800;           // 30 menit
const VIDEO_POTONG = 6 * 1024 ** 2;

function dirUnggah(): string { $d = DATA . '/unggah'; if (!is_dir($d)) mkdir($d, 0770, true); return $d; }
/** Program ffmpeg. Kosong berarti komputer ini tidak punya (laptop), jadi MP4 dipakai apa adanya. */
function ffmpeg(): string { return getenv('PKL_FFMPEG') ?: (PHP_OS_FAMILY === 'Linux' ? '/usr/bin/ffmpeg' : ''); }
/** Kenali wadah video dari isinya, bukan dari nama berkasnya. */
function jenisVideo(string $f): string {
    $b = (string) file_get_contents($f, false, null, 0, 400); $a = substr($b, 4, 4); $m = substr($b, 8, 4);
    return match (true) {
        $a === 'ftyp' => preg_match('/^(hei|hev|mif|msf|avi[fs])/', $m) ? '' : (str_starts_with($m, 'qt') ? 'mov' : (str_starts_with($m, '3g') ? '3gp' : 'mp4')),
        in_array($a, ['moov', 'mdat', 'wide', 'free', 'skip'], true) => 'mov',
        str_starts_with($b, "\x1a\x45\xdf\xa3") => 'mkv',
        str_starts_with($b, 'RIFF') && $m === 'AVI ' => 'avi',
        strlen($b) > 380 && $b[0] === 'G' && $b[188] === 'G' && $b[376] === 'G' => 'ts',
        default => '',
    };
}
function bersihUnggah(): void {
    foreach (glob(dirUnggah() . '/*.{part,json,out.mp4,jpg,pct,coba}', GLOB_BRACE) ?: [] as $f) if (@filemtime($f) < time() - (preg_match('/pct$|coba$/', $f) ? 7 * 86400 : 86400)) @unlink($f);
}
/** Berkas sementara milik satu video, dibuang setelah selesai atau dihapus. */
function buangSisaVideo(string $file): void { foreach (['src', 'out.mp4', 'jpg', 'pct', 'coba'] as $e) @unlink(DATA . '/unggah/' . substr($file, 0, 24) . ".$e"); }

function aksiVideo(): array {
    $sesi = function (array $in, array $u): array {
        $id = (string) ($in['id'] ?? ''); if (!preg_match('/^[0-9a-f]{24}$/', $id)) throw new Galat('Unggahan tidak dikenal.');
        $s = json_decode((string) @file_get_contents(dirUnggah() . "/$id.json"), true);
        if (!$s || $s['anggota'] !== (int) $u['id']) throw new Galat('Unggahannya sudah kedaluwarsa. Pilih videonya lagi.');
        return [$id, $s, dirUnggah() . "/$id.part"];
    };
    return [
        'video.mulai' => function (array $in, array $u) {
            $n = (int) ($in['ukuran'] ?? 0); $d = (float) ($in['durasi'] ?? 0); $tim = empty($in['tim']) ? 0 : 1; $kunci = (string) ($in['kunci'] ?? '');
            if (!preg_match('/^[\w-]{8,60}$/', $kunci)) throw new Galat('Unggahan tidak dikenal.');
            if ($n < 100) throw new Galat('Videonya kosong.');
            if ($n > VIDEO_MAKS) throw new Galat('Videonya terlalu besar, maksimal 4 GB.');
            if ($d > VIDEO_DETIK) throw new Galat('Videonya lebih dari 30 menit. Potong dulu ya.');
            if ($ada = satu("SELECT * FROM foto WHERE kunci=? AND anggota=? AND tim=? AND siap>=0 AND dihapus IS NULL", [$kunci, $u['id'], $tim])) return ['foto' => $ada];
            bersihUnggah(); ruangGaleri((int) min($n, $d ? $d * 150_000 : $n), 400 << 20);
            if (@disk_free_space(DATA) < $n * 1.3 + (1 << 30)) throw new Galat('Penyimpanan server sedang penuh. Coba lagi nanti.');
            $id = substr(hash('sha256', "$u[id]:$tim:$kunci:$n"), 0, 24); $p = dirUnggah() . "/$id";
            $waktu = (int) ($in['diambil'] ?? 0); if ($waktu < 946684800 || $waktu > time() + 86400) $waktu = time();
            $kat = teks($in, 'kategori', 30, 'Kegiatan');
            file_put_contents("$p.json", json_encode(['anggota' => (int) $u['id'], 'ukuran' => $n, 'durasi' => (int) round($d), 'kunci' => $kunci, 'tim' => $tim, 'diambil' => $waktu, 'kategori' => in_array($kat, KATEGORI, true) ? $kat : 'Lainnya',
                'album' => (int) ($in['album'] ?? 0), 'publik' => empty($in['publik']) ? 0 : 1, 'w' => max(0, min(8192, (int) ($in['w'] ?? 0))), 'h' => max(0, min(8192, (int) ($in['h'] ?? 0))), 'judul' => teks($in, 'judul', 160)], JSON_UNESCAPED_UNICODE));
            if (!is_file("$p.part")) touch("$p.part"); clearstatcache();
            return ['id' => $id, 'sudah' => (int) filesize("$p.part"), 'potong' => 4 << 20];
        },
        // Potongan selalu disambung tepat di ujung. Kalau posisinya beda (kiriman ulang), browser diberi tahu posisi yang benar.
        'video.potong' => function (array $in, array $u) use ($sesi) {
            [$id, $s, $p] = $sesi($in, $u); $f = $_FILES['potong'] ?? null;
            if (!$f || $f['error'] || $f['size'] < 1 || $f['size'] > VIDEO_POTONG + 1024) throw new Galat('Potongan videonya belum utuh.');
            $o = fopen($p, 'c+b'); flock($o, LOCK_EX); fseek($o, 0, SEEK_END); $ada = ftell($o);
            if ($ada !== (int) ($in['mulai'] ?? -1)) { fclose($o); return ['sudah' => $ada]; }
            if ($ada + $f['size'] > $s['ukuran']) { fclose($o); throw new Galat('Isi videonya berubah. Pilih videonya lagi.'); }
            if (!$ada && jenisVideo($f['tmp_name']) === '') { fclose($o); @unlink($p); @unlink(dirUnggah() . "/$id.json"); throw new Galat('Berkas ini bukan video yang dikenali.'); }
            $i = fopen($f['tmp_name'], 'rb'); $n = stream_copy_to_stream($i, $o); fclose($i);
            if ($n !== $f['size']) { ftruncate($o, $ada); fclose($o); throw new Galat('Penyimpanan server sedang penuh. Coba lagi nanti.'); }
            fflush($o); fclose($o); touch(dirUnggah() . "/$id.json"); return ['sudah' => $ada + $n];
        },
        'video.selesai' => function (array $in, array $u) use ($sesi) {
            if ($ada = satu('SELECT * FROM foto WHERE kunci=? AND kunci<>? AND anggota=? AND tim=? AND siap>=0 AND dihapus IS NULL', [(string) ($in['kunci'] ?? ''), '', $u['id'], empty($in['tim']) ? 0 : 1])) return ['foto' => $ada];
            [$id, $s, $p] = $sesi($in, $u); clearstatcache(); if ((int) @filesize($p) !== $s['ukuran']) return ['sudah' => (int) @filesize($p)];
            $jenis = jenisVideo($p); if (!ffmpeg() && $jenis !== 'mp4' && $jenis !== 'mov') { @unlink($p); throw new Galat('Di komputer ini hanya video MP4 yang bisa dipakai.'); }
            $nama = namaMedia('mp4'); $dir = folderMedia($nama); if (!is_dir($dir)) mkdir($dir, 0770, true);
            $k = $_FILES['kecil'] ?? null; $ki = $k && !$k['error'] && $k['size'] < 400_000 ? @getimagesize($k['tmp_name']) : null;
            if ($ki && in_array($ki[2], [IMAGETYPE_WEBP, IMAGETYPE_JPEG], true)) move_uploaded_file($k['tmp_name'], $dir . 'k_' . $nama);
            $langsung = !ffmpeg(); rename($p, $langsung ? $dir . $nama : dirUnggah() . '/' . substr($nama, 0, 24) . '.src'); @unlink(dirUnggah() . "/$id.json");
            $fid = simpan('foto', ['anggota' => $u['id'], 'file' => $nama, 'jenis' => 'video', 'siap' => $langsung ? 1 : 0, 'durasi' => $s['durasi'], 'tim' => $s['tim'], 'w' => $s['w'] ?: 1280, 'h' => $s['h'] ?: 720, 'ukuran' => $langsung ? $s['ukuran'] : 0, 'asli' => $s['ukuran'],
                'judul' => $s['judul'], 'kategori' => $s['kategori'], 'publik' => $s['publik'], 'warna' => preg_match('/^#[0-9a-f]{6}$/', $in['warna'] ?? '') ? $in['warna'] : '#3a3834', 'diambil' => $s['diambil'], 'dibuat' => time(), 'kunci' => $s['kunci'], 'ukecil' => (int) @filesize($dir . 'k_' . $nama)]);
            if ($s['album']) q('INSERT OR IGNORE INTO album_foto SELECT id,? FROM album WHERE id=?', [$fid, $s['album']]);
            if (!$s['tim']) catat('Mengunggah 1 video', 'foto', $fid);
            return ['foto' => satu('SELECT * FROM foto WHERE id=?', [$fid])];
        },
        'video.keadaan' => function (array $in, array $u) {
            if (!$x = array_slice(ids($in), 0, 100)) return ['baris' => []];
            return ['baris' => array_map(function ($f) { $p = (string) @file_get_contents(DATA . '/unggah/' . substr($f['file'], 0, 24) . '.pct'); return ['id' => (int) $f['id'], 'siap' => (int) $f['siap'], 'pct' => (int) $p, 'alasan' => $f['siap'] < 0 ? $p : '']; }, semua('SELECT id,file,siap FROM foto WHERE id IN (' . tanya($x) . ')', $x))];
        },
    ];
}
/** Kirim video per potong paling banyak 2 MB, supaya proses PHP cepat bebas dan pemutar bisa melompat. */
function kirimVideo(string $f): never {
    clearstatcache(); if (!is_file($f)) { http_response_code(404); exit; }
    $n = filesize($f); $tag = '"' . substr(basename($f), 0, 24) . '-' . dechex($n) . '"'; while (ob_get_level()) ob_end_clean();
    header('Content-Type: video/mp4'); header('Accept-Ranges: bytes'); header("ETag: $tag"); header('Cache-Control: private, max-age=31536000, immutable');
    if (trim($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $tag) { http_response_code(304); exit; }
    $r = $_SERVER['HTTP_RANGE'] ?? ''; if (($i = $_SERVER['HTTP_IF_RANGE'] ?? '') !== '' && $i !== $tag) $r = '';
    if (preg_match('/^bytes=(\d*)-(\d*)$/', $r, $m) && ($m[1] !== '' || $m[2] !== '')) {
        [$a, $z] = $m[1] === '' ? [max(0, $n - (int) $m[2]), $n - 1] : [(int) $m[1], $m[2] === '' ? $n - 1 : min($n - 1, (int) $m[2])];
        if ($a >= $n || $a > $z) { http_response_code(416); header("Content-Range: bytes */$n"); exit; }
        $z = min($z, $a + (2 << 20) - 1); http_response_code(206); header("Content-Range: bytes $a-$z/$n"); header('Content-Length: ' . ($z - $a + 1));
        if ($_SERVER['REQUEST_METHOD'] !== 'HEAD') { $h = fopen($f, 'rb'); fseek($h, $a); echo stream_get_contents($h, $z - $a + 1); } exit;
    }
    header("Content-Length: $n"); if ($_SERVER['REQUEST_METHOD'] !== 'HEAD') { set_time_limit(0); readfile($f); } exit;
}
