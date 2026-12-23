<?php
// Pintu masuk tunggal. Di laptop: php -S localhost:8123 -t public public/index.php
declare(strict_types=1);
$jalur = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/');
$berversi = false;
if (PHP_SAPI === 'cli-server') $jalur = preg_replace('~^/a/[0-9a-z]+/~', '/aset/', $jalur, 1, $berversi);
if (PHP_SAPI === 'cli-server' && $jalur !== '/' && !str_contains($jalur, '..') && is_file(__DIR__ . $jalur)) {
    $mime = ['css' => 'text/css', 'js' => 'text/javascript', 'svg' => 'image/svg+xml', 'woff2' => 'font/woff2', 'png' => 'image/png', 'webp' => 'image/webp', 'webmanifest' => 'application/manifest+json'][pathinfo($jalur, PATHINFO_EXTENSION)] ?? null;
    if (!$mime) return false;
    header("Content-Type: $mime" . (str_starts_with($mime, 'text') ? '; charset=utf-8' : '')); header('Cache-Control: ' . ($berversi ? 'public, max-age=31536000, immutable' : 'max-age=600'));
    readfile(__DIR__ . $jalur); return true;
}
require __DIR__ . '/../app/inti.php';
require AKAR . '/app/aksi.php'; require AKAR . '/app/tim.php'; if (is_file(AKAR . '/app/video.php')) require_once AKAR . '/app/video.php';
ini_set('display_errors', '0'); ini_set('log_errors', '1'); ini_set('error_log', DATA . '/galat.log');
header('X-Content-Type-Options: nosniff'); header('Referrer-Policy: same-origin'); header('X-Frame-Options: SAMEORIGIN');
header("Content-Security-Policy: default-src 'self'; img-src 'self' data: blob: https:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' blob: https://www.cloudflare.com; frame-ancestors 'self'; base-uri 'none'; form-action 'self'");

$SAYA = saya(); $VIA = ($SAYA['alat'] ?? '') === 'monitor' ? 'monitor' : 'web'; $pos = $_SERVER['REQUEST_METHOD'] === 'POST';
function jawab(array $d, int $kode = 200): never { if ($x = denyut()) header('X-Denyut: ' . json_encode($x)); http_response_code($kode); header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE); exit; }
function pindah(string $u): never { header("Location: $u", true, 303); exit; }
function halaman(string $n, array $v = []): never { global $SAYA; $__f = AKAR . "/app/halaman/$n.php"; extract($v); header('Content-Type: text/html; charset=utf-8'); header('Cache-Control: private, no-cache'); require $__f; exit; }

try {
    // ---------- foto & tanda tangan ----------
    if (preg_match('~^/m/(k_)?([0-9a-f]{24}\.(webp|jpg|mp4))$~', $jalur, $m)) {
        if (!$SAYA && !(publik()['bagian']['foto'] && nilai('SELECT 1 FROM foto WHERE file=? AND publik=1 AND tim=0 AND siap=1 AND dihapus IS NULL', [$m[2]]))) { http_response_code(404); exit; }
        if ($m[3] === 'mp4' && !$m[1]) kirimVideo(folderMedia($m[2]) . $m[2]);
        berkasStatis(folderMedia($m[2]) . $m[1] . $m[2], $m[1] || $m[3] === 'webp' ? null : 'image/jpeg');
    }
    if (preg_match('~^/ttd/(\d+-[0-9a-f]{16}\.png)$~', $jalur, $m)) { if (!$SAYA) { http_response_code(404); exit; } berkasStatis(DATA . '/ttd/' . $m[1], 'image/png'); }

    if ($jalur === '/denyut') { header('Content-Type: application/json'); header('Cache-Control: no-store'); echo @file_get_contents(berkasDenyut()) ?: '{}'; exit; }
    if (preg_match('~^/lampiran/(\d+)$~', $jalur, $m)) { $l = $SAYA ? satu('SELECT * FROM lampiran WHERE id=?', [(int) $m[1]]) : null; if (!$l || !is_file($f = DATA . '/lampiran/' . $l['file'])) { http_response_code(404); exit; } header('Content-Type: ' . ($l['mime'] === 'pdf' ? 'application/pdf' : 'application/octet-stream')); header('Content-Disposition: ' . ($l['mime'] === 'pdf' ? 'inline' : 'attachment') . "; filename*=UTF-8''" . rawurlencode($l['nama'])); header('Content-Length: ' . filesize($f)); header('Cache-Control: private, max-age=86400'); readfile($f); exit; }

    // ---------- API ----------
    if (str_starts_with($jalur, '/api/')) {
        if (!$pos || ($_SERVER['HTTP_X_PKL'] ?? '') !== '1') jawab(['galat' => 'Permintaan tidak dikenal.'], 400);
        $n = substr($jalur, 5);
        $in = str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') ? (json_decode((string) file_get_contents('php://input'), true) ?: []) : $_POST;
        if (str_starts_with($n, 'bot.')) { $k = (string) setelan('bot_token', ''); if ($k === '' || !hash_equals($k, (string) ($_SERVER['HTTP_X_BOT'] ?? ''))) jawab(['galat' => 'Tidak dikenal.'], 401); require AKAR . '/app/ai.php'; ignore_user_abort(true); $VIA = 'WA'; jawab(aksiBot($n, $in) + ['ok' => true]); }
        if ($n === 'masuk') {
            $ip = $_SERVER['REMOTE_ADDR'] ?? ''; $id = (int) ($in['anggota'] ?? 0);
            // Batas per orang ketat. Batas per IP longgar, karena di VPS semua orang bisa terlihat dari satu IP proxy.
            $cb = fn($k) => (int) nilai('SELECT count(*) FROM coba WHERE waktu>? AND ip=?', [time() - 900, $k]);
            if ($cb("a$id") >= 10 || $cb($ip) >= 40) throw new Galat('Terlalu banyak percobaan. Coba lagi 15 menit lagi.');
            $a = satu('SELECT * FROM anggota WHERE id=?', [$id]);
            if (!$a || !password_verify(teks($in, 'pin', 12), $a['pin'])) { q('INSERT INTO coba VALUES(?,?),(?,?)', [$ip, time(), "a$id", time()]); throw new Galat('PIN-nya belum cocok.'); }
            $t = bin2hex(random_bytes(32)); q('INSERT INTO sesi VALUES(?,?,?,?,?)', [hash('sha256', $t), $id, time(), time(), mb_substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 200)]); q('DELETE FROM coba WHERE ip IN (?,?)', [$ip, "a$id"]); kue($t);
            $SAYA = $a; catat('Masuk dari perangkat baru'); jawab(['ok' => true]);
        }
        if (!$SAYA) jawab(['galat' => 'Sesi berakhir. Masuk lagi ya.', 'masuk' => true], 401);
        if ($n === 'keluar') { q('DELETE FROM sesi WHERE token=?', [hash('sha256', $_COOKIE['pkl'] ?? '')]); kue('', true); jawab(['ok' => true]); }
        if (str_starts_with($n, 'ai.')) {
            require AKAR . '/app/ai.php';
            match ($n) {
                'ai.kirim' => (function () use ($in, $SAYA) { ngobrol($in, $SAYA); exit; })(),
                'ai.poles' => jawab(['teks' => poles(teks($in, 'teks', 4000) ?: throw new Galat('Tulis dulu kegiatannya, singkat saja.'), $SAYA)]),
                'ai.teks' => jawab(['teks' => bantuTeks(teks($in, 'perintah', 400), teks($in, 'teks', 20000))]),
                'ai.model' => jawab(['model' => modelAi(!empty($in['segar'])), 'lite' => modelPilihan('lite'), 'lite2' => modelPilihan('lite2')]),
                'ai.ringkas' => jawab(['teks' => buatRingkasan($SAYA)]),
                'ai.belajar' => jawab(belajar($SAYA)),
                'ai.daftar' => jawab(['aktif' => kunciAi() !== '', 'baris' => semua('SELECT id,judul,diubah,ruang,sematkan FROM obrolan WHERE anggota=? ORDER BY sematkan DESC, diubah DESC LIMIT 120', [$SAYA['id']]), 'ruang' => semua('SELECT * FROM ruang WHERE anggota=? ORDER BY nama COLLATE NOCASE', [$SAYA['id']])]),
                'ai.baca' => jawab(['pesan' => segarkanKartu(riwayatObrolan((int) ($in['id'] ?? 0), $SAYA)), 'kerja' => (int) nilai('SELECT kerja FROM obrolan WHERE id=?', [(int) ($in['id'] ?? 0)]) > time() - 280]),
                'ai.henti' => (function () use ($in, $SAYA) { q('UPDATE obrolan SET henti=1 WHERE id=? AND anggota=?', [(int) ($in['id'] ?? 0), $SAYA['id']]); jawab(['ok' => true]); })(),
                'ai.setuju' => jawab(putuskan((int) ($in['id'] ?? 0), !empty($in['ya']), $SAYA)),
                'ai.tim' => (function () use ($in) { jawabTim((int) ($in['id'] ?? 0)); jawab(['ok' => true]); })(),
                'ai.rangkum' => jawab(['ada' => rangkumTim(true)]),
                'ai.hapus' => (function () use ($in, $SAYA) { $i = (int) ($in['id'] ?? 0); if (q('DELETE FROM obrolan WHERE id=? AND anggota=?', [$i, $SAYA['id']])->rowCount()) q('DELETE FROM pesan WHERE obrolan=?', [$i]); jawab(['ok' => true]); })(),
                default => jawab(['galat' => 'Aksi tidak dikenal.'], 404),
            };
        }
        $f = aksi()[$n] ?? null; if (!$f) jawab(['galat' => 'Aksi tidak dikenal.'], 404);
        jawab($f($in, $SAYA) + ['ok' => true]);
    }

    // ---------- halaman ----------
    if ($jalur === '/') halaman('depan');
    if ($jalur === '/masuk') { if ($SAYA) pindah('/beranda'); halaman('masuk'); }
    if (!$SAYA) pindah('/masuk?ke=' . rawurlencode($_SERVER['REQUEST_URI']));
    if (in_array($jalur, ['/cetak', '/word', '/excel', '/cadangan'], true)) {
        require AKAR . '/app/dokumen.php'; $b = teks($_GET, 'b', 30); $bl = teks($_GET, 'bulan', 7); $a = satu('SELECT * FROM anggota WHERE id=?', [(int) ($_GET['a'] ?? $SAYA['id'])]) ?? $SAYA;
        if ($jalur === '/excel') { kirimExcel($bl); exit; }
        if ($jalur === '/cadangan') { wajibAdmin($SAYA); $t = DATA . '/cadangan-' . bin2hex(random_bytes(4)) . '.sqlite'; db()->exec('VACUUM INTO ' . db()->quote($t)); $c = new PDO("sqlite:$t"); $c->exec("DELETE FROM sesi; DELETE FROM setelan WHERE k IN ('gemini_key','bot_token','wa_kode') OR k LIKE 'wa_minta_%'; UPDATE anggota SET pin=''"); $c->exec('VACUUM'); $c = null; header('Content-Type: application/vnd.sqlite3'); header('Content-Disposition: attachment; filename="pkl-' . date('Y-m-d') . '.sqlite"'); readfile($t); @unlink($t); exit; }
        if (!judulBerkas($b)) { http_response_code(404); exit('Berkas tidak dikenal.'); }
        if ($jalur === '/word') { kirimWord($b, $a, $bl); exit; }
        header('Content-Type: text/html; charset=utf-8'); header('Cache-Control: no-store'); echo halamanCetak($b, $a, $bl); exit;
    }
    $n = substr($jalur, 1);
    if (in_array($n, ['beranda', 'absensi', 'logbook', 'galeri', 'catatan', 'ai', 'berkas', 'proyek', 'log', 'pengaturan', 'situs', 'kalender', 'tim', 'lainnya', 'wa', 'laporan'], true)) { rapikan(); $hal = $n; ob_start(); require AKAR . "/app/halaman/$hal.php"; $isi = ob_get_clean(); halaman('rangka', ['isi' => $isi, 'n' => $hal, 'judul' => $judul, 'data' => $data ?? [], 'kelas' => $kelas ?? '', 'alat' => $alat ?? '']); }
    http_response_code(404); halaman('hilang');
} catch (Galat $g) {
    if (str_starts_with($jalur, '/api/')) jawab(['galat' => $g->getMessage()], 422);
    http_response_code(422); echo e($g->getMessage());
} catch (Throwable $g) {
    error_log((string) $g); if (db()->inTransaction()) db()->rollBack();
    if (str_starts_with($jalur, '/api/')) jawab(['galat' => 'Ada yang salah di server. Coba lagi.'], 500);
    http_response_code(500); echo 'Ada yang salah di server.';
}
function berkasStatis(string $f, ?string $mime): never {
    if (!is_file($f)) { http_response_code(404); exit; }
    header('Content-Type: ' . ($mime ?? (getimagesize($f)['mime'] ?? 'image/webp'))); header('Cache-Control: private, max-age=31536000, immutable');
    if (getenv('PKL_ACCEL')) header('X-Accel-Redirect: /_data/' . ltrim(substr($f, strlen(DATA)), '/')); else { header('Content-Length: ' . filesize($f)); readfile($f); }
    exit;
}
