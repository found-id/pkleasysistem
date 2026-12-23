<?php
// Inti aplikasi: konfigurasi, database, sesi, dan fungsi bantu.
declare(strict_types=1);
date_default_timezone_set('Asia/Makassar');
mb_internal_encoding('UTF-8');

const AKAR = __DIR__ . '/..';
define('DATA', getenv('PKL_DATA') ?: AKAR . '/data');
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = [1 => 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const KATEGORI = ['Kegiatan', 'Tim', 'Proyek', 'Lapangan', 'Dokumen', 'Seminar', 'Lainnya'];

class Galat extends Exception {}

function db(): PDO {
    static $db;
    if ($db) return $db;
    if (!is_dir(DATA)) mkdir(DATA, 0770, true);
    $baru = !is_file(DATA . '/pkl.sqlite');
    $db = new PDO('sqlite:' . DATA . '/pkl.sqlite', null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $db->exec('PRAGMA busy_timeout=4000; PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA foreign_keys=ON; PRAGMA temp_store=MEMORY;');
    if ($baru || !$db->query("SELECT 1 FROM sqlite_master WHERE name='anggota'")->fetchColumn()) {
        require __DIR__ . '/benih.php';
        tanam($db);
    }
    migrasi($db);
    return $db;
}
/** Perubahan bentuk database. Tambah langkah baru di bawah, jangan ubah yang lama. */
function migrasi(PDO $db): void {
    $v = fn() => (int) $db->query('PRAGMA user_version')->fetchColumn();
    if ($v() >= 2) return;
    $db->exec('BEGIN IMMEDIATE');
    if ($v() < 1) $db->exec("ALTER TABLE ingatan ADD COLUMN asal TEXT DEFAULT 'ai'; ALTER TABLE ingatan ADD COLUMN arsip INT DEFAULT 0; UPDATE ingatan SET asal='saya';
        ALTER TABLE anggota ADD COLUMN dipelajari INT DEFAULT 0; ALTER TABLE obrolan ADD COLUMN ringkas TEXT DEFAULT ''; ALTER TABLE obrolan ADD COLUMN sampai INT DEFAULT 0; PRAGMA user_version=1;");
    if ($v() < 2) {
        $db->exec("ALTER TABLE foto ADD COLUMN kunci TEXT DEFAULT ''; ALTER TABLE foto ADD COLUMN ukecil INT DEFAULT 0; CREATE INDEX IF NOT EXISTS i_kunci ON foto(kunci); PRAGMA user_version=2;");
        foreach ($db->query('SELECT id,file FROM foto')->fetchAll() as $f) $db->prepare('UPDATE foto SET ukecil=? WHERE id=?')->execute([(int) @filesize(DATA . '/media/' . substr($f['file'], 0, 2) . '/k_' . $f['file']), $f['id']]);
    }
    $db->exec('COMMIT');
}
function q(string $sql, array $p = []): PDOStatement { $s = db()->prepare($sql); $s->execute($p); return $s; }
function semua(string $sql, array $p = []): array { return q($sql, $p)->fetchAll(); }
function satu(string $sql, array $p = []): ?array { return q($sql, $p)->fetch() ?: null; }
function nilai(string $sql, array $p = []): mixed { return q($sql, $p)->fetchColumn(); }
/** Tambah atau ubah satu baris. Nama kolom selalu dari kode, bukan dari pengguna. */
function simpan(string $t, array $d, ?int $id = null): int {
    if ($id) {
        q("UPDATE $t SET " . implode(',', array_map(fn($k) => "$k=?", array_keys($d))) . ' WHERE id=?', [...array_values($d), $id]);
        return $id;
    }
    q("INSERT INTO $t(" . implode(',', array_keys($d)) . ') VALUES(' . implode(',', array_fill(0, count($d), '?')) . ')', array_values($d));
    return (int) db()->lastInsertId();
}

function setelan(?string $k = null, mixed $bawaan = null): mixed {
    static $s;
    if ($s === null || $k === null) $s = array_column(semua('SELECT k,v FROM setelan'), 'v', 'k');
    return $k === null ? $s : ($s[$k] ?? $bawaan);
}
function setel(string $k, string $v): void {
    q('INSERT INTO setelan(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', [$k, $v]);
    setelan();
}
/** Bagian halaman depan yang bisa ditampilkan atau disembunyikan oleh semua anggota. */
const BAGIAN = ['hitung', 'angka', 'kegiatan', 'peta', 'foto', 'proyek', 'tim', 'info'];
function publik(): array {
    $p = json_decode((string) setelan('publik', ''), true) ?: []; $b = [];
    foreach (BAGIAN as $k) $b[$k] = (bool) ($p['bagian'][$k] ?? setelan("publik_$k", '1') === '1');
    return ['bagian' => $b, 'jk' => (int) ($p['jk'] ?? 6), 'jf' => (int) ($p['jf'] ?? 9), 'judul' => (string) ($p['judul'] ?? ''), 'teks' => (string) ($p['teks'] ?? ''), 'tim' => (object) ($p['tim'] ?? [])];
}
function libur(): array { return json_decode((string) setelan('libur', '{}'), true) ?: []; }

// ---------- catatan aktivitas ----------
function catat(string $aksi, string $tabel = '', int|string $baris = 0, ?array $sebelum = null, bool $urung = false): int {
    global $SAYA, $VIA;
    unset($sebelum['pin']);
    // Simpan otomatis berkali-kali pada baris yang sama cukup jadi satu catatan, dan urungkan tetap kembali ke isi awalnya.
    if ($urung && $tabel && $sebelum && ($l = satu('SELECT id,anggota,aksi,urung FROM log WHERE tabel=? AND baris=? AND waktu>? ORDER BY id DESC LIMIT 1', [$tabel, (int) $baris, time() - 600])) && $l['urung'] && $l['aksi'] === $aksi && $l['anggota'] == ($SAYA['id'] ?? 0) && !str_starts_with($aksi, 'Meng')) { q('UPDATE log SET waktu=? WHERE id=?', [time(), $l['id']]); return (int) $l['id']; }
    return simpan('log', [
        'anggota' => $SAYA['id'] ?? null, 'waktu' => time(), 'aksi' => mb_substr($aksi, 0, 240), 'tabel' => $tabel, 'baris' => (int) $baris,
        'sebelum' => $sebelum ? json_encode($sebelum, JSON_UNESCAPED_UNICODE) : null, 'urung' => $urung ? 1 : 0, 'via' => $VIA ?? 'web',
    ]);
}

// ---------- sesi: cukup masuk sekali per perangkat ----------
function saya(): ?array {
    static $u = false;
    if ($u !== false) return $u;
    $t = $_COOKIE['pkl'] ?? '';
    if (!is_string($t) || strlen($t) !== 64) return $u = null;
    $h = hash('sha256', $t);
    $r = satu('SELECT a.*, s.terakhir, s.alat, s.dibuat FROM sesi s JOIN anggota a ON a.id=s.anggota WHERE s.token=?', [$h]);
    if ($r && $r['alat'] === 'monitor' && $r['dibuat'] < time() - 43200) return $u = null;
    if ($r && time() - $r['terakhir'] > 86400) {
        q('UPDATE sesi SET terakhir=? WHERE token=?', [time(), $h]);
        kue($t);
    }
    if ($r) unset($r['pin'], $r['terakhir']);
    return $u = $r;
}
function aman(): bool { return ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'; }
function kue(string $t, bool $hapus = false): void {
    setcookie('pkl', $t, ['expires' => $hapus ? 1 : time() + 34560000, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => aman()]);
}

// ---------- tampilan ----------
function e(mixed $s): string { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }
function ikon(string $n, string $k = ''): string { return '<svg class="i ' . $k . '" aria-hidden="true"><use href="/aset/ikon.svg#' . $n . '"/></svg>'; }
/** Alamat aset dengan versi di jalurnya, supaya modul yang saling impor ikut versi yang sama dan bisa disimpan selamanya. */
function versi(): string {
    static $v;
    if ($v) return $v;
    if (is_file(AKAR . '/versi.txt')) return $v = trim(file_get_contents(AKAR . '/versi.txt'));
    return $v = base_convert((string) max(array_map('filemtime', [...glob(AKAR . '/public/aset/css/*'), ...glob(AKAR . '/public/aset/js/*'), AKAR . '/public/aset/ikon.svg'])), 10, 36);
}
function aset(string $f): string { return '/a/' . versi() . '/' . $f; }
function j(mixed $d): string { return json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP); }

function tglSah(?string $t): bool { return $t && preg_match('/^(\d{4})-(\d\d)-(\d\d)$/', $t, $m) && checkdate((int) $m[2], (int) $m[3], (int) $m[1]); }
function jamSah(?string $t): bool { return (bool) preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', (string) $t); }
function tgl(?string $t, string $bentuk = 'panjang'): string {
    if (!tglSah($t)) return '';
    $d = strtotime($t);
    [$h, $b] = [HARI[(int) date('w', $d)], BULAN[(int) date('n', $d)]];
    return match ($bentuk) {
        'hari' => $h,
        'pendek' => date('j ', $d) . mb_substr($b, 0, 3),
        'kampus' => "$h, " . date('d ', $d) . mb_substr($b, 0, 3) . date(' Y', $d),
        'tanpa' => date('j ', $d) . $b . date(' Y', $d),
        default => "$h, " . date('j ', $d) . $b . date(' Y', $d),
    };
}
/** Hari kerja dalam rentang (Senin sampai Jumat, tanpa libur). */
function hariKerja(string $dari, string $sampai, bool $denganLibur = false): array {
    $o = []; $l = libur();
    for ($d = strtotime($dari); $d <= strtotime($sampai); $d = strtotime('+1 day', $d)) {
        $t = date('Y-m-d', $d);
        if (date('N', $d) < 6 && ($denganLibur || !isset($l[$t]))) $o[] = $t;
    }
    return $o;
}
function jamPulang(string $t): string { return date('N', strtotime($t)) == 5 ? setelan('pulang_jumat', '17:00') : setelan('pulang', '16:30'); }

/** Apa yang belum lengkap untuk satu anggota, sampai hari ini. */
function kekurangan(int $id): array {
    $hari = date('Y-m-d');
    $mulai = setelan('mulai'); $akhir = min($hari, setelan('selesai'));
    $ada = array_column(semua('SELECT * FROM hadir WHERE anggota=? AND tgl BETWEEN ? AND ?', [$id, $mulai, $akhir]), null, 'tgl');
    $k = ['absen' => [], 'keluar' => [], 'kegiatan' => [], 'ttd' => [], 'logbook' => []];
    foreach (hariKerja($mulai, $akhir) as $t) {
        $r = $ada[$t] ?? null;
        // Hari ini belum dihitung terlewat, dan logbook kosong mencakup hari yang belum diabsen.
        if ($t < $hari && (!$r || ($r['status'] === 'hadir' && trim($r['kegiatan']) === ''))) $k['logbook'][] = $t;
        if (!$r) { $k['absen'][] = $t; continue; }
        if ($r['status'] !== 'hadir') continue;
        if (!$r['masuk'] || (!$r['keluar'] && $t < $hari)) $k['keluar'][] = $t;
        if (trim($r['kegiatan']) === '' && $t < $hari) $k['kegiatan'][] = $t;
        if (!$r['ttd']) $k['ttd'][] = $t;
    }
    return $k;
}
