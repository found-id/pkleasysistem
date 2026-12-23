<?php
// Semua aksi yang mengubah atau mengambil data. Dipakai bersama oleh halaman web dan asisten AI,
// jadi izin, validasi, dan log selalu sama.
declare(strict_types=1);
require_once __DIR__ . '/video.php';

function teks(array $in, string $k, int $maks = 500, string $bawaan = ''): string {
    $v = $in[$k] ?? $bawaan;
    return is_scalar($v) ? mb_substr(trim(str_replace("\r", '', (string) $v)), 0, $maks) : $bawaan;
}
function ids(array $in): array { return array_slice(array_values(array_unique(array_filter(array_map('intval', (array) ($in['ids'] ?? []))))), 0, 2000); }
function tanya(array $x): string { return implode(',', array_fill(0, count($x), '?')); }
function wajibAdmin(array $u): void { if (!$u['admin']) throw new Galat('Hanya admin yang bisa mengubah ini.'); }

/** Batas isi galeri, termasuk gambar kecil dan tempat sampah. */
const BATAS_GALERI = 3 * 1024 ** 3;
function ukuranGaleri(): int { return (int) nilai('SELECT sum(ukuran+ukecil) FROM foto'); }
function ruangGaleri(int $tambah, int $maks = 1 << 20): void {
    $tambah = min($tambah, $maks); if (ukuranGaleri() + $tambah <= BATAS_GALERI) return;
    // Isi tempat sampah dibuang dulu, mulai dari yang paling lama dihapus.
    foreach (semua('SELECT * FROM foto WHERE dihapus IS NOT NULL ORDER BY dihapus') as $f) { buangFoto([$f]); if (ukuranGaleri() + $tambah <= BATAS_GALERI) return; }
    throw new Galat('Galeri sudah penuh. Hapus beberapa foto lama dulu.');
}
/** Kenali gambar dari isinya, bukan dari nama berkasnya. */
function jenisGambar(string $f): string {
    $b = (string) file_get_contents($f, false, null, 0, 32); $m = substr($b, 8, 4);
    return match (true) {
        str_starts_with($b, "\xff\xd8\xff") => 'jpeg', str_starts_with($b, "\x89PNG") => 'png', str_starts_with($b, 'GIF8') => 'gif', str_starts_with($b, 'BM') => 'bmp',
        str_starts_with($b, 'RIFF') && $m === 'WEBP' => 'webp', str_starts_with($b, "II*\0") || str_starts_with($b, "MM\0*") => 'tiff',
        substr($b, 4, 4) === 'ftyp' => in_array($m, ['avif', 'avis'], true) ? 'avif' : (in_array($m, ['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1'], true) ? 'heic' : ''),
        default => '',
    };
}
/** Ubah gambar apa pun jadi WebP (atau JPEG) beserta gambar kecilnya. Mengembalikan [lebar, tinggi, waktu diambil]. */
function ubahGambar(string $dari, string $ke, ?string $kecil, int $sisi = 2048, string $jadi = 'webp'): array {
    $j = jenisGambar($dari); if ($j === '') throw new Galat('Berkas ini bukan gambar yang dikenali.');
    static $im; $im ??= PHP_OS_FAMILY === 'Linux' && is_file('/usr/bin/convert');
    if ($im) {
        // Satu per satu, dengan batas memori, supaya VPS tetap ringan.
        $kunci = fopen(DATA . '/ubah.lock', 'c'); flock($kunci, LOCK_EX); $e = 'escapeshellarg'; $src = $e("$j:{$dari}[0]");
        $batas = 'nice -n 10 timeout 60 /usr/bin/convert -limit memory 220MiB -limit map 400MiB -limit thread 1'; $hint = $j === 'jpeg' ? '-define jpeg:size=' . ($sisi * 2) . 'x' . ($sisi * 2) : '';
        exec("$batas $hint $src -auto-orient -resize " . $e("{$sisi}x{$sisi}>") . " -strip -quality 84 " . $e("$jadi:$ke") . ' 2>&1', $o, $x);
        if ($x || !($i = @getimagesize($ke))) { error_log("ubahGambar $j: " . mb_substr(implode(' ', $o), 0, 300)); flock($kunci, LOCK_UN); throw new Galat('Gambarnya tidak terbaca atau rusak.'); }
        if ($kecil) exec("$batas " . $e("$jadi:$ke") . " -resize '520x520^>' -quality 78 " . $e("webp:$kecil") . ' 2>&1');
        $wk = in_array($j, ['jpeg', 'heic', 'tiff'], true) ? strtotime(preg_replace('/^(\d{4}):(\d\d):(\d\d)/', '$1-$2-$3', trim((string) shell_exec("timeout 20 /usr/bin/identify -ping -format '%[EXIF:DateTimeOriginal]' $src 2>/dev/null")))) : 0;
        flock($kunci, LOCK_UN); return [$i[0], $i[1], (int) $wk];
    }
    // Di laptop tanpa ImageMagick: cukup yang didukung GD.
    $i = @getimagesize($dari); if ($i && $i[0] * $i[1] > 50_000_000) throw new Galat('Resolusi fotonya terlalu besar.');
    $g = @imagecreatefromstring((string) file_get_contents($dari)) ?: throw new Galat('Jenis gambar ini belum bisa dibaca di komputer ini.'); imagepalettetotruecolor($g);
    if ($j === 'jpeg' && function_exists('exif_read_data') && ($p = [3 => 180, 6 => -90, 8 => 90][@exif_read_data($dari)['Orientation'] ?? 0] ?? 0)) $g = imagerotate($g, $p, 0);
    $kec = fn($g, $s) => $s < 1 ? imagescale($g, max(1, (int) round(imagesx($g) * $s)), max(1, (int) round(imagesy($g) * $s)), IMG_BICUBIC) : $g;
    $g = $kec($g, $sisi / max(imagesx($g), imagesy($g))); $jadi === 'webp' ? imagewebp($g, $ke, 84) : imagejpeg($g, $ke, 84);
    if ($kecil) imagewebp($kec($g, 520 / min(imagesx($g), imagesy($g))), $kecil, 78);
    return [imagesx($g), imagesy($g), 0];
}
function namaMedia(string $eks): string { return bin2hex(random_bytes(12)) . '.' . $eks; }
function folderMedia(string $f): string { return DATA . '/media/' . substr($f, 0, 2) . '/'; }

/** Tabel yang dimiliki per anggota dan isinya sederhana. */
const DOK_FONT = ['times' => '"Times New Roman",Times,serif', 'arial' => 'Arial,Helvetica,sans-serif', 'calibri' => 'Calibri,Carlito,Arial,sans-serif'];
/** Bentuk dokumen logbook tiap anggota. Dipakai editor, cetak, dan Word supaya hasilnya sama. */
function dokAtur(int $id): array {
    return (json_decode((string) setelan("dok_$id", ''), true) ?: []) + ['judul' => '', 'dari' => '', 'sampai' => '', 'jam' => true, 'paraf' => true, 'ket' => false, 'depan' => false, 'kosong' => true, 'huruf' => 10, 'jarak' => 1, 'font' => 'times', 'kolom' => [], 'isi' => []];
}
const LEMBAR = [
    'bimbingan' => ['tgl' => 10, 'materi' => 1500, 'berikut' => 10],
    'seminar' => ['tgl' => 10, 'judul' => 400, 'penyaji' => 120, 'jurusan' => 120],
    'revisi' => ['tgl' => 10, 'materi' => 1500],
];
const SETELAN_UMUM = ['mulai', 'selesai', 'masuk', 'pulang', 'pulang_jumat', 'libur', 'tempat', 'periode', 'jurusan', 'dosen', 'dosen_nik', 'lapangan', 'lapangan_nrp', 'pimpinan',
    'kajur', 'kajur_nip', 'koordinator', 'koordinator_nip', 'gemini_key'];

/** Pilihan asisten: [bawaan, pilihan atau panjang teks]. */
const PREF_AI = [
    'panjang' => ['singkat', ['singkat', 'seimbang', 'mendalam']], 'gaya' => ['ramah', ['santai', 'ramah', 'profesional', 'inti']], 'kotak' => ['lengkap', ['lengkap', 'ringkas']],
    'memori' => [true, 1], 'belajar' => [true, 1], 'panggil' => ['', 30], 'instruksi' => ['', 1500],
];
function prefAi(array $u): array { return array_intersect_key(json_decode($u['ai'] ?: '{}', true) ?: [], PREF_AI) + array_map(fn($p) => $p[0], PREF_AI); }

function aksi(): array {
    static $a;
    return $a ??= aksiVideo() + [
        // ---------- absensi & logbook ----------
        'hadir.simpan' => function (array $in, array $u) {
            $t = teks($in, 'tgl', 10);
            if (!tglSah($t)) throw new Galat('Tanggalnya belum benar.');
            if ($t > date('Y-m-d')) throw new Galat('Tanggal itu belum terjadi.');
            if ($t < setelan('mulai') || $t > setelan('selesai')) throw new Galat('Tanggal itu di luar masa PKL.');
            $utk = (int) ($in['anggota'] ?? $u['id']) ?: $u['id'];
            $milik = $utk === (int) $u['id'] ? $u : satu('SELECT * FROM anggota WHERE id=?', [$utk]);
            if (!$milik) throw new Galat('Anggota tidak ditemukan.');
            $lama = satu('SELECT * FROM hadir WHERE anggota=? AND tgl=?', [$utk, $t]);
            $d = [];
            if (isset($in['status'])) {
                if (!in_array($in['status'], ['hadir', 'izin', 'sakit'], true)) throw new Galat('Statusnya belum benar.');
                $d['status'] = $in['status'];
            }
            foreach (['masuk', 'keluar'] as $k) if (isset($in[$k])) {
                $v = str_replace('.', ':', teks($in, $k, 5));
                if ($v !== '' && !jamSah($v)) throw new Galat('Format jam: 07:30.');
                $d[$k] = $v;
            }
            if (isset($in['kegiatan'])) $d['kegiatan'] = teks($in, 'kegiatan', 3000);
            if (isset($in['ket'])) $d['ket'] = teks($in, 'ket', 200);
            if (isset($in['publik'])) $d['publik'] = $in['publik'] ? 1 : 0;
            $st = $d['status'] ?? $lama['status'] ?? 'hadir';
            if ($st !== 'hadir') { $d['masuk'] = ''; $d['keluar'] = ''; }
            $m = $d['masuk'] ?? $lama['masuk'] ?? ''; $k = $d['keluar'] ?? $lama['keluar'] ?? '';
            if ($m && $k && $k <= $m) throw new Galat('Jam pulang harus setelah jam masuk.');
            // Tanda tangan ikut otomatis kalau diisi sendiri, atau kalau pemiliknya mengizinkan diisikan tim.
            $sendiri = $utk === (int) $u['id'];
            $d['ttd'] = $st === 'hadir' && ($sendiri || !empty($milik['ttd_tim'])) ? 1 : 0;
            $d += ['oleh' => $u['id'], 'diubah' => time()];
            if (!$lama) $d += ['anggota' => $utk, 'tgl' => $t];
            $id = simpan('hadir', $d, $lama ? (int) $lama['id'] : null);
            $apa = isset($d['kegiatan']) && !isset($in['masuk']) && !isset($in['keluar']) && !isset($in['status']) ? 'Logbook' : 'Absensi';
            $log = catat("$apa " . tgl($t, 'pendek') . ($sendiri ? '' : ' untuk ' . $milik['panggil']), 'hadir', $id, $lama, true);
            return ['baris' => satu('SELECT * FROM hadir WHERE id=?', [$id]), 'log' => $log];
        },
        'hadir.banyak' => function (array $in, array $u) {
            $n = 0; $log = [];
            db()->beginTransaction();
            foreach (array_slice((array) ($in['tgl'] ?? []), 0, 120) as $t) {
                if (!is_string($t) || !tglSah($t) || $t > date('Y-m-d') || nilai('SELECT 1 FROM hadir WHERE anggota=? AND tgl=?', [$u['id'], $t])) continue;
                $log[] = aksi()['hadir.simpan'](['tgl' => $t, 'status' => 'hadir', 'masuk' => setelan('masuk'), 'keluar' => $t === date('Y-m-d') && date('H:i') < jamPulang($t) ? '' : jamPulang($t)], $u)['log'];
                $n++;
            }
            db()->commit();
            return ['jumlah' => $n];
        },
        'hadir.ttd' => function (array $in, array $u) {
            $n = q("UPDATE hadir SET ttd=1 WHERE anggota=? AND status='hadir' AND ttd=0", [$u['id']])->rowCount();
            if ($n) catat("Menandatangani $n hari");
            return ['jumlah' => $n];
        },
        'hadir.hapus' => function (array $in, array $u) {
            $r = satu('SELECT * FROM hadir WHERE id=?', [(int) ($in['id'] ?? 0)]);
            if (!$r) return [];
            if ($r['anggota'] != $u['id'] && !$u['admin']) throw new Galat('Itu milik anggota lain.');
            q('DELETE FROM hadir WHERE id=?', [$r['id']]);
            return ['log' => catat('Mengosongkan ' . tgl($r['tgl'], 'pendek'), 'hadir', $r['id'], $r, true)];
        },
        'hadir.lihat' => fn(array $in, array $u) => ['baris' => semua('SELECT * FROM hadir WHERE tgl BETWEEN ? AND ? ORDER BY tgl', [teks($in, 'dari', 10), teks($in, 'sampai', 10)])],

        // ---------- bentuk dokumen logbook ----------
        'dok.simpan' => function (array $in, array $u) {
            $a = dokAtur((int) $u['id']);
            foreach (['jam', 'paraf', 'ket', 'depan', 'kosong'] as $k) if (isset($in[$k])) $a[$k] = (bool) $in[$k];
            foreach (['dari', 'sampai'] as $k) if (isset($in[$k])) { $v = teks($in, $k, 10); if ($v !== '' && !tglSah($v)) throw new Galat('Tanggalnya belum benar.'); $a[$k] = $v; }
            if ($a['dari'] && $a['sampai'] && $a['dari'] > $a['sampai']) throw new Galat('Tanggal akhir harus setelah tanggal awal.');
            if (isset($in['judul'])) $a['judul'] = teks($in, 'judul', 160);
            if (isset($in['huruf'])) $a['huruf'] = max(9, min(13, (int) $in['huruf']));
            if (isset($in['jarak'])) $a['jarak'] = max(0, min(2, (int) $in['jarak']));
            if (isset($in['font']) && isset(DOK_FONT[$in['font']])) $a['font'] = $in['font'];
            if (isset($in['kolom']) && is_array($in['kolom'])) {
                $a['kolom'] = [];
                foreach (array_slice($in['kolom'], 0, 2) as $k) if (is_array($k) && in_array($k['k'] ?? '', ['a', 'b'], true)) $a['kolom'][] = ['k' => $k['k'], 'n' => teks($k, 'n', 40) ?: 'Kolom baru'];
            }
            if (isset($in['sel']) && is_array($in['sel'])) {
                $t = teks($in['sel'], 't', 10); $k = teks($in['sel'], 'k', 1); $v = teks($in['sel'], 'v', 300);
                if (!tglSah($t) || !in_array($k, ['a', 'b'], true)) throw new Galat('Sel tidak dikenal.');
                if ($v === '') { unset($a['isi'][$t][$k]); if (empty($a['isi'][$t])) unset($a['isi'][$t]); } else $a['isi'][$t][$k] = $v;
            }
            setel('dok_' . (int) $u['id'], json_encode($a, JSON_UNESCAPED_UNICODE));
            return [];
        },

        // ---------- lembar kampus ----------
        'lembar.simpan' => function (array $in, array $u) {
            $t = teks($in, 'tabel', 20); $sk = LEMBAR[$t] ?? throw new Galat('Lembar tidak dikenal.');
            $id = (int) ($in['id'] ?? 0); $lama = $id ? satu("SELECT * FROM $t WHERE id=? AND anggota=?", [$id, $u['id']]) : null;
            if ($id && !$lama) throw new Galat('Data tidak ditemukan.');
            $d = [];
            foreach ($sk as $k => $m) if (isset($in[$k])) $d[$k] = teks($in, $k, $m);
            $g = $d + ($lama ?? []);
            if (!tglSah($g['tgl'] ?? '')) throw new Galat('Pilih tanggalnya dulu.');
            if (($g['berikut'] ?? '') !== '' && !tglSah($g['berikut'])) throw new Galat('Tanggal berikutnya belum benar.');
            if (trim($g['materi'] ?? $g['judul'] ?? '') === '') throw new Galat('Isinya masih kosong.');
            if (!$lama) $d['anggota'] = $u['id'];
            $id = simpan($t, $d, $lama ? $id : null);
            return ['baris' => satu("SELECT * FROM $t WHERE id=?", [$id]), 'log' => catat(ucfirst($t) . ' ' . tgl($g['tgl'], 'pendek'), $t, $id, $lama, true)];
        },
        'lembar.hapus' => function (array $in, array $u) {
            $t = teks($in, 'tabel', 20); if (!isset(LEMBAR[$t])) throw new Galat('Lembar tidak dikenal.');
            $r = satu("SELECT * FROM $t WHERE id=? AND anggota=?", [(int) ($in['id'] ?? 0), $u['id']]) ?? throw new Galat('Data tidak ditemukan.');
            q("DELETE FROM $t WHERE id=?", [$r['id']]);
            return ['log' => catat("Menghapus $t " . tgl($r['tgl'], 'pendek'), $t, $r['id'], $r, true)];
        },

        // ---------- galeri ----------
        'foto.daftar' => fn(array $in, array $u) => dataGaleri(),
        'foto.kegaleri' => function (array $in, array $u) {
            if (!$x = ids($in)) return []; $n = q('UPDATE foto SET tim=0 WHERE tim=1 AND dihapus IS NULL AND id IN (' . tanya($x) . ')', $x)->rowCount();
            if ($n) catat("Menyimpan $n lampiran chat ke galeri"); return ['jumlah' => $n];
        },
        'foto.unggah' => function (array $in, array $u) {
            $f = $_FILES['foto'] ?? null; $k = $_FILES['kecil'] ?? null;
            // Kiriman ulang setelah sinyal putus tidak membuat foto dobel.
            $kunci = preg_match('/^[\w-]{8,60}$/', (string) ($in['kunci'] ?? '')) ? $in['kunci'] : '';
            if ($kunci && ($ada = satu('SELECT * FROM foto WHERE kunci=? AND anggota=?', [$kunci, $u['id']]))) return ['foto' => $ada];
            if (!$f || $f['error']) throw new Galat(in_array($f['error'] ?? 0, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true) ? 'Fotonya terlalu besar, maksimal 40 MB.' : 'Fotonya belum terkirim utuh. Coba lagi.');
            ruangGaleri((int) $f['size']);
            $i = @getimagesize($f['tmp_name']); $w = $i[0] ?? 0; $h = $i[1] ?? 0;
            $eks = [IMAGETYPE_WEBP => 'webp', IMAGETYPE_JPEG => 'jpg'][$i[2] ?? 0] ?? '';
            $ki = $k && !$k['error'] && $k['size'] < 400_000 ? @getimagesize($k['tmp_name']) : null;
            // Biasanya browser sudah mengompres. Server hanya bekerja kalau browser tidak sanggup (HEIC, TIFF, foto raksasa).
            $siap = $eks && $ki && max($w, $h) <= 2560 && $f['size'] < 3 << 20;
            $nama = namaMedia($siap ? $eks : 'webp'); $dir = folderMedia($nama); if (!is_dir($dir)) mkdir($dir, 0770, true);
            if ($siap) { move_uploaded_file($f['tmp_name'], $dir . $nama); move_uploaded_file($k['tmp_name'], $dir . 'k_' . $nama); }
            else { [$w, $h, $wk] = ubahGambar($f['tmp_name'], $dir . $nama, $dir . 'k_' . $nama); if ($wk) $in['diambil'] = $wk; }
            $kat = teks($in, 'kategori', 30, 'Kegiatan');
            $waktu = (int) ($in['diambil'] ?? 0); if ($waktu < 946684800 || $waktu > time() + 86400) $waktu = time();
            $warna = preg_match('/^#[0-9a-f]{6}$/', $in['warna'] ?? '') ? $in['warna'] : '#8a867c';
            $id = simpan('foto', ['anggota' => $u['id'], 'file' => $nama, 'w' => $w, 'h' => $h, 'ukuran' => filesize($dir . $nama), 'asli' => max((int) ($in['asli'] ?? 0), $f['size']),
                'judul' => teks($in, 'judul', 160), 'kategori' => in_array($kat, KATEGORI, true) ? $kat : 'Lainnya', 'tim' => empty($in['tim']) ? 0 : 1, 'publik' => empty($in['publik']) ? 0 : 1, 'warna' => $warna, 'diambil' => $waktu, 'dibuat' => time(), 'kunci' => $kunci, 'ukecil' => (int) @filesize($dir . 'k_' . $nama)]);
            if ($al = (int) ($in['album'] ?? 0)) q('INSERT OR IGNORE INTO album_foto SELECT id,? FROM album WHERE id=?', [$id, $al]);
            if (!empty($in['tim'])) return ['foto' => satu('SELECT * FROM foto WHERE id=?', [$id])];
            // Beberapa foto yang diunggah berurutan cukup satu baris log.
            $l = satu('SELECT * FROM log ORDER BY id DESC LIMIT 1');
            if ($l && $l['tabel'] === 'foto+' && $l['anggota'] == $u['id'] && time() - $l['waktu'] < 180) q('UPDATE log SET baris=baris+1, waktu=?, aksi=? WHERE id=?', [time(), 'Mengunggah ' . ($l['baris'] + 1) . ' foto', $l['id']]);
            else catat('Mengunggah 1 foto', 'foto+', 1);
            return ['foto' => satu('SELECT * FROM foto WHERE id=?', [$id])];
        },
        // Untuk lampiran AI: gambar yang tidak bisa dibuka browser diubah jadi JPEG kecil, tidak disimpan.
        'gambar.ubah' => function (array $in, array $u) {
            $f = $_FILES['foto'] ?? null; if (!$f || $f['error']) throw new Galat('Gambarnya belum terkirim utuh. Coba lagi.');
            $t = tempnam(sys_get_temp_dir(), 'pkl'); try { ubahGambar($f['tmp_name'], $t, null, 1280, 'jpeg'); return ['gambar' => 'data:image/jpeg;base64,' . base64_encode((string) file_get_contents($t))]; } finally { @unlink($t); }
        },
        'foto.atur' => function (array $in, array $u) {
            if (!$x = ids($in)) throw new Galat('Pilih fotonya dulu.');
            $d = [];
            if (isset($in['kategori'])) { if (!in_array($in['kategori'], KATEGORI, true)) throw new Galat('Kategori tidak dikenal.'); $d['kategori'] = $in['kategori']; }
            foreach (['favorit', 'publik'] as $k) if (isset($in[$k])) $d[$k] = $in[$k] ? 1 : 0;
            if (isset($in['judul'])) $d['judul'] = teks($in, 'judul', 160);
            foreach ($d as $k => $v) q("UPDATE foto SET $k=? WHERE id IN (" . tanya($x) . ')', [$v, ...$x]);
            if ($d && !isset($in['favorit'])) catat('Mengatur ' . count($x) . ' foto');
            return [];
        },
        'foto.hapus' => function (array $in, array $u) {
            if (!$x = ids($in)) return [];
            $s = 'UPDATE foto SET dihapus=? WHERE id IN (' . tanya($x) . ')'; $p = [empty($in['pulih']) ? time() : null, ...$x];
            if (!$u['admin']) { $s .= ' AND anggota=?'; $p[] = $u['id']; }
            $n = q($s, $p)->rowCount();
            if (!$n) throw new Galat('Foto ini diunggah anggota lain.');
            catat((empty($in['pulih']) ? 'Menghapus ' : 'Memulihkan ') . "$n foto");
            return ['jumlah' => $n, 'terhapus' => array_map('intval', array_column(semua('SELECT id FROM foto WHERE dihapus IS NOT NULL'), 'id'))];
        },
        'foto.buang' => function (array $in, array $u) {
            $x = ids($in); if (!$x) return [];
            $r = semua('SELECT * FROM foto WHERE dihapus IS NOT NULL AND id IN (' . tanya($x) . ')' . ($u['admin'] ? '' : ' AND anggota=' . (int) $u['id']), $x);
            buangFoto($r);
            if ($r) catat('Menghapus permanen ' . count($r) . ' foto');
            return ['jumlah' => count($r)];
        },
        'album.simpan' => function (array $in, array $u) {
            $n = teks($in, 'nama', 80); $id = (int) ($in['id'] ?? 0);
            if ($n === '' && !$id) throw new Galat('Beri nama albumnya.');
            if ($n !== '') { $id = simpan('album', $id ? ['nama' => $n] : ['nama' => $n, 'dibuat' => time()], $id ?: null); catat("Album \"$n\""); }
            foreach (ids($in) as $f) q('INSERT OR IGNORE INTO album_foto(album,foto) VALUES(?,?)', [$id, $f]);
            return ['id' => $id];
        },
        'album.lepas' => function (array $in, array $u) { $x = ids($in); if ($x) q('DELETE FROM album_foto WHERE album=? AND foto IN (' . tanya($x) . ')', [(int) ($in['id'] ?? 0), ...$x]); return []; },
        'album.hapus' => function (array $in, array $u) {
            $id = (int) ($in['id'] ?? 0); $n = nilai('SELECT nama FROM album WHERE id=?', [$id]);
            q('DELETE FROM album_foto WHERE album=?', [$id]); q('DELETE FROM album WHERE id=?', [$id]);
            catat("Menghapus album \"$n\" (fotonya tetap ada)"); return [];
        },

        // ---------- catatan ----------
        'catatan.daftar' => fn(array $in, array $u) => ['baris' => semua('SELECT id,induk,folder,judul,urut,sematkan,rev,diubah FROM catatan WHERE dihapus IS NULL ORDER BY folder DESC, urut, judul COLLATE NOCASE')],
        'catatan.baca' => fn(array $in, array $u) => ['catatan' => satu('SELECT c.*, a.panggil AS oleh_nama FROM catatan c LEFT JOIN anggota a ON a.id=c.oleh WHERE c.id=? AND c.folder=0 AND c.dihapus IS NULL', [(int) ($in['id'] ?? 0)]) ?? throw new Galat('Catatannya sudah tidak ada.')],
        'catatan.buat' => function (array $in, array $u) {
            $ind = (int) ($in['induk'] ?? 0); if ($ind && !nilai('SELECT 1 FROM catatan WHERE id=? AND folder=1 AND dihapus IS NULL', [$ind])) $ind = 0;
            $f = empty($in['folder']) ? 0 : 1; $j = teks($in, 'judul', 160) ?: ($f ? 'Folder baru' : 'Tanpa judul');
            $id = simpan('catatan', ['induk' => $ind, 'folder' => $f, 'judul' => $j, 'isi' => mb_substr((string) ($in['isi'] ?? ''), 0, 400000), 'oleh' => $u['id'], 'diubah' => time()]);
            catat(($f ? 'Folder' : 'Catatan') . " baru \"$j\"", 'catatan', $id);
            return ['id' => $id];
        },
        'catatan.simpan' => function (array $in, array $u) {
            $id = (int) ($in['id'] ?? 0); $c = satu('SELECT * FROM catatan WHERE id=? AND dihapus IS NULL', [$id]) ?? throw new Galat('Catatannya sudah tidak ada.');
            $d = [];
            if (isset($in['judul'])) $d['judul'] = teks($in, 'judul', 160) ?: 'Tanpa judul';
            if (isset($in['isi'])) {
                if (isset($in['rev']) && (int) $in['rev'] !== (int) $c['rev']) return ['bentrok' => true, 'catatan' => $c];
                $d['isi'] = mb_substr(str_replace("\r", '', (string) $in['isi']), 0, 400000);
                if ($d['isi'] !== $c['isi']) {
                    $d['rev'] = $c['rev'] + 1;
                    $v = satu('SELECT waktu,oleh FROM versi WHERE catatan=? ORDER BY id DESC LIMIT 1', [$id]);
                    if (trim($c['isi']) !== '' && (!$v || time() - $v['waktu'] > 600 || $c['oleh'] != $u['id'])) {
                        simpan('versi', ['catatan' => $id, 'judul' => $c['judul'], 'isi' => $c['isi'], 'oleh' => $c['oleh'], 'waktu' => time()]);
                        q('DELETE FROM versi WHERE catatan=? AND id NOT IN (SELECT id FROM versi WHERE catatan=? ORDER BY id DESC LIMIT 30)', [$id, $id]);
                    }
                    if (!nilai('SELECT 1 FROM log WHERE tabel=? AND baris=? AND anggota=? AND waktu>?', ['catatan', $id, $u['id'], time() - 900])) catat('Menulis "' . ($d['judul'] ?? $c['judul']) . '"', 'catatan', $id);
                }
            }
            if (isset($in['sematkan'])) $d['sematkan'] = $in['sematkan'] ? 1 : 0;
            if (isset($in['induk'])) {
                $k = $ind = (int) $in['induk'];
                while ($k) { if ($k === $id) throw new Galat('Folder tidak bisa dipindah ke dalam dirinya sendiri.'); $k = (int) nilai('SELECT induk FROM catatan WHERE id=?', [$k]); }
                if ($ind && !nilai('SELECT 1 FROM catatan WHERE id=? AND folder=1', [$ind])) throw new Galat('Foldernya tidak ada.');
                $d['induk'] = $ind;
            }
            if (isset($d['isi']) || isset($d['judul'])) $d += ['oleh' => $u['id'], 'diubah' => time()];
            if ($d) simpan('catatan', $d, $id);
            return ['rev' => $d['rev'] ?? $c['rev']];
        },
        'catatan.hapus' => function (array $in, array $u) {
            $id = (int) ($in['id'] ?? 0); $c = satu('SELECT * FROM catatan WHERE id=?', [$id]) ?? throw new Galat('Catatannya tidak ada.');
            $pulih = !empty($in['pulih']); $semua = [$id]; for ($i = 0; $i < count($semua); $i++) foreach (semua('SELECT id FROM catatan WHERE induk=?' . ($pulih ? ' AND dihapus=' . (int) $c['dihapus'] : ' AND dihapus IS NULL'), [$semua[$i]]) as $r) $semua[] = (int) $r['id'];
            q('UPDATE catatan SET dihapus=? WHERE id IN (' . tanya($semua) . ')', [$pulih ? null : time(), ...$semua]);
            if ($pulih && $c['induk'] && !nilai('SELECT 1 FROM catatan WHERE id=? AND dihapus IS NULL', [$c['induk']])) q('UPDATE catatan SET induk=0 WHERE id=?', [$id]);
            catat(($pulih ? 'Memulihkan "' : 'Menghapus "') . $c['judul'] . '"', 'catatan', $id);
            return ['jumlah' => count($semua)];
        },
        'catatan.sampah' => fn(array $in, array $u) => ['baris' => semua('SELECT id,judul,folder,dihapus FROM catatan WHERE dihapus IS NOT NULL ORDER BY dihapus DESC LIMIT 60')],
        'catatan.versi' => fn(array $in, array $u) => ['baris' => semua('SELECT v.id,v.judul,v.isi,v.waktu,a.panggil FROM versi v LEFT JOIN anggota a ON a.id=v.oleh WHERE v.catatan=? ORDER BY v.id DESC', [(int) ($in['id'] ?? 0)])],
        'catatan.cari' => function (array $in, array $u) {
            $c = '%' . addcslashes(teks($in, 'cari', 80), '%_\\') . '%';
            return ['baris' => semua("SELECT id,judul,substr(isi,max(1,instr(lower(isi),lower(?))-40),140) AS cuplik FROM catatan WHERE dihapus IS NULL AND folder=0 AND (judul LIKE ? ESCAPE '\\' OR isi LIKE ? ESCAPE '\\') ORDER BY diubah DESC LIMIT 20", [teks($in, 'cari', 80), $c, $c])];
        },

        // ---------- proyek ----------
        'proyek.simpan' => function (array $in, array $u) {
            $id = (int) ($in['id'] ?? 0); $lama = $id ? satu('SELECT * FROM proyek WHERE id=?', [$id]) : null; $d = [];
            foreach (['nama' => 80, 'ket' => 600, 'tag' => 120, 'url' => 400, 'lokal' => 400, 'repo' => 400, 'folder' => 400, 'status' => 30] as $k => $m) if (isset($in[$k])) $d[$k] = teks($in, $k, $m);
            foreach (['url', 'lokal', 'repo'] as $k) if (!empty($d[$k]) && !preg_match('~^https?://~i', $d[$k])) $d[$k] = 'https://' . preg_replace('~^[a-z]+:/*~i', '', $d[$k]);
            if (isset($in['publik'])) $d['publik'] = $in['publik'] ? 1 : 0;
            if (isset($in['warna'])) { $d['warna'] = strtolower(teks($in, 'warna', 7)); if (!preg_match('/^(#[0-9a-f]{6})?$/', $d['warna'])) throw new Galat('Warnanya belum benar.'); }
            if (isset($in['utama'])) $d['utama'] = $in['utama'] ? 1 : 0;
            if (($d['nama'] ?? $lama['nama'] ?? '') === '') throw new Galat('Beri nama proyeknya.');
            if (!$lama) $d['urut'] = (int) nilai('SELECT max(urut)+1 FROM proyek');
            if (!empty($d['utama'])) {
                db()->beginTransaction();
                q('UPDATE proyek SET utama=0 WHERE utama<>0');
            }
            $id = simpan('proyek', $d, $lama ? $id : null);
            if (!empty($d['utama'])) db()->commit();
            return ['baris' => satu('SELECT * FROM proyek WHERE id=?', [$id]), 'log' => catat('Proyek "' . ($d['nama'] ?? $lama['nama']) . '"', 'proyek', $id, $lama, (bool) $lama)];
        },
        'proyek.salin' => function (array $in, array $u) {
            $r = satu('SELECT * FROM proyek WHERE id=?', [(int) ($in['id'] ?? 0)]) ?? throw new Galat('Proyeknya tidak ada.');
            unset($r['id']); $r['nama'] = mb_substr($r['nama'], 0, 70) . ' (salinan)'; $r['publik'] = 0; $r['utama'] = 0; $id = simpan('proyek', $r); catat("Menyalin proyek \"{$r['nama']}\"");
            return ['baris' => satu('SELECT * FROM proyek WHERE id=?', [$id])];
        },
        'proyek.daftar' => fn(array $in, array $u) => ['baris' => semua('SELECT * FROM proyek ORDER BY urut,id'), 'tampil' => proyekTampil()],
        'proyek.tampilan' => function (array $in, array $u) {
            $t = proyekTampil(); foreach (['gaya' => ['istimewa', 'rata'], 'warna' => ['sendiri', 'sama']] as $k => $p) if (isset($in[$k])) { if (!in_array($in[$k], $p, true)) throw new Galat('Pilihan itu tidak dikenal.'); $t[$k] = $in[$k]; }
            setel('proyek_tampil', json_encode($t)); return ['tampil' => $t];
        },
        'proyek.urut' => function (array $in, array $u) { foreach (ids($in) as $n => $id) q('UPDATE proyek SET urut=? WHERE id=?', [$n, $id]); return []; },
        'proyek.hapus' => function (array $in, array $u) {
            $r = satu('SELECT * FROM proyek WHERE id=?', [(int) ($in['id'] ?? 0)]) ?? throw new Galat('Proyeknya tidak ada.');
            q('DELETE FROM proyek WHERE id=?', [$r['id']]);
            return ['log' => catat("Menghapus proyek \"{$r['nama']}\"", 'proyek', $r['id'], $r, true)];
        },

        // ---------- profil & setelan ----------
        'saya.simpan' => function (array $in, array $u) {
            $d = [];
            foreach (['panggil' => 20, 'judul' => 400, 'sem_tgl' => 10, 'sem_jam' => 5, 'sem_selesai' => 5, 'sem_tempat' => 120, 'penguji1' => 120, 'penguji1_nik' => 40, 'penguji2' => 120, 'penguji2_nik' => 40] as $k => $m) if (isset($in[$k])) $d[$k] = teks($in, $k, $m);
            if (!empty($d['sem_tgl']) && !tglSah($d['sem_tgl'])) throw new Galat('Tanggal seminarnya belum benar.');
            foreach (['sem_jam', 'sem_selesai'] as $k) if (!empty($d[$k]) && !jamSah($d[$k])) throw new Galat('Format jam: 09:00.');
            if (isset($d['panggil']) && $d['panggil'] === '') unset($d['panggil']);
            if (isset($in['ttd_tim'])) $d['ttd_tim'] = $in['ttd_tim'] ? 1 : 0;
            if ($d) { simpan('anggota', $d, (int) $u['id']); catat('Memperbarui data diri'); }
            return [];
        },
        // ---------- gaya & ingatan asisten ----------
        'asisten.atur' => function (array $in, array $u) {
            $a = prefAi($u);
            foreach (PREF_AI as $k => $p) if (isset($in[$k])) {
                if (is_array($p[1])) { if (!in_array($in[$k], $p[1], true)) throw new Galat('Pilihan itu tidak dikenal.'); $a[$k] = $in[$k]; }
                else $a[$k] = is_bool($p[0]) ? (bool) $in[$k] : teks($in, $k, $p[1]);
            }
            simpan('anggota', ['ai' => json_encode($a, JSON_UNESCAPED_UNICODE)], (int) $u['id']);
            return ['atur' => $a];
        },
        'ingatan.daftar' => fn(array $in, array $u) => ['baris' => semua('SELECT id,isi,waktu,asal FROM ingatan WHERE anggota=? AND arsip=0 ORDER BY id DESC', [$u['id']]), 'arsip' => (int) nilai('SELECT count(*) FROM ingatan WHERE anggota=? AND arsip>0', [$u['id']]), 'ringkasan' => $u['ringkasan'], 'atur' => prefAi($u)],
        'ingatan.simpan' => function (array $in, array $u) {
            $t = teks($in, 'isi', 300); if ($t === '') throw new Galat('Tulis dulu yang perlu diingat.');
            // Hal yang sama cukup diperbarui, bukan ditulis dua kali.
            $asal = ($in['asal'] ?? '') === 'ai' ? 'ai' : 'saya'; $rapi = fn($x) => trim(preg_replace('/[^\p{L}\p{N}]+/u', ' ', mb_strtolower($x)));
            foreach (semua('SELECT id,isi,asal FROM ingatan WHERE anggota=? AND arsip=0', [$u['id']]) as $x) {
                similar_text($rapi($x['isi']), $rapi($t), $mirip);
                if ($mirip >= ($asal === 'ai' ? 88 : 99.9) && preg_replace('/\D+/', ' ', $x['isi']) === preg_replace('/\D+/', ' ', $t)) { if ($asal === 'saya' || $x['asal'] === 'ai') simpan('ingatan', ['isi' => $t, 'waktu' => time(), 'asal' => $asal], (int) $x['id']); return ['id' => (int) $x['id'], 'sama' => true]; }
            }
            if (nilai('SELECT count(*) FROM ingatan WHERE anggota=? AND arsip=0', [$u['id']]) >= 120) throw new Galat('Memori sudah penuh. Hapus yang lama dulu.');
            return ['id' => simpan('ingatan', ['anggota' => $u['id'], 'isi' => $t, 'waktu' => time(), 'asal' => $asal])];
        },
        // Kembalikan memori ke keadaan sebelum dirapikan otomatis.
        'ingatan.kembali' => function (array $in, array $u) {
            $w = (int) nilai('SELECT max(arsip) FROM ingatan WHERE anggota=?', [$u['id']]); if (!$w) throw new Galat('Tidak ada yang bisa dikembalikan.');
            db()->beginTransaction(); q("DELETE FROM ingatan WHERE anggota=? AND arsip=0 AND asal='ai' AND waktu=?", [$u['id'], $w]); q('UPDATE ingatan SET arsip=0 WHERE anggota=? AND arsip=?', [$u['id'], $w]); db()->commit(); return [];
        },
        'ingatan.hapus' => function (array $in, array $u) { q('DELETE FROM ingatan WHERE id=? AND anggota=?', [(int) ($in['id'] ?? 0), $u['id']]); return []; },
        'saya.ttd' => function (array $in, array $u) {
            $g = (string) ($in['gambar'] ?? '');
            if ($g === '') { simpan('anggota', ['ttd' => ''], (int) $u['id']); catat('Menghapus tanda tangan'); return ['ttd' => '']; }
            if (!preg_match('~^data:image/png;base64,~', $g) || strlen($g) > 700_000) throw new Galat('Gambar tanda tangannya belum benar.');
            $b = base64_decode(substr($g, 22), true); $i = $b ? @getimagesizefromstring($b) : null;
            if (!$i || $i[2] !== IMAGETYPE_PNG || $i[0] > 1600) throw new Galat('Gambar tanda tangannya belum benar.');
            if (!is_dir(DATA . '/ttd')) mkdir(DATA . '/ttd', 0770, true);
            $n = $u['id'] . '-' . bin2hex(random_bytes(8)) . '.png'; file_put_contents(DATA . "/ttd/$n", $b);
            if ($u['ttd'] && is_file(DATA . '/ttd/' . basename($u['ttd']))) unlink(DATA . '/ttd/' . basename($u['ttd']));
            simpan('anggota', ['ttd' => $n], (int) $u['id']); catat('Memperbarui tanda tangan');
            return ['ttd' => $n];
        },
        'saya.pin' => function (array $in, array $u) {
            $b = teks($in, 'baru', 12);
            if (!password_verify(teks($in, 'lama', 12), (string) nilai('SELECT pin FROM anggota WHERE id=?', [$u['id']]))) throw new Galat('PIN lamanya belum cocok.');
            if (!preg_match('/^\d{6}$/', $b)) throw new Galat('PIN baru harus 6 angka.');
            simpan('anggota', ['pin' => password_hash($b, PASSWORD_DEFAULT)], (int) $u['id']);
            q('DELETE FROM sesi WHERE anggota=? AND token<>?', [$u['id'], hash('sha256', $_COOKIE['pkl'] ?? '')]);
            catat('Mengganti PIN'); return [];
        },
        'setelan.simpan' => function (array $in, array $u) {
            wajibAdmin($u); $n = [];
            foreach (SETELAN_UMUM as $k) if (isset($in[$k])) {
                $v = $k === 'libur' ? null : teks($in, $k, 300);
                if ($k === 'libur') { $l = []; foreach ((array) $in[$k] as $t => $nama) if (tglSah((string) $t)) $l[$t] = mb_substr((string) $nama, 0, 80); ksort($l); $v = json_encode((object) $l, JSON_UNESCAPED_UNICODE); }
                if (in_array($k, ['mulai', 'selesai'], true) && !tglSah($v)) throw new Galat('Tanggalnya belum benar.');
                if (in_array($k, ['masuk', 'pulang', 'pulang_jumat'], true) && !jamSah($v)) throw new Galat('Format jam: 07:30.');
                if ($k === 'gemini_key' && $v !== '' && !preg_match('/^[\w.\-]{20,200}$/', $v)) throw new Galat('Kunci Gemini itu sepertinya belum lengkap.');
                setel($k, $v); $n[] = $k;
            }
            if ($n) catat('Mengubah setelan: ' . implode(', ', $n)); return [];
        },

        // ---------- halaman depan (boleh diatur semua anggota) ----------
        'publik.simpan' => function (array $in, array $u) {
            $p = publik(); $n = [];
            foreach (BAGIAN as $k) if (isset($in['bagian'][$k]) && $p['bagian'][$k] !== (bool) $in['bagian'][$k]) { $p['bagian'][$k] = (bool) $in['bagian'][$k]; $n[] = ($in['bagian'][$k] ? 'menampilkan ' : 'menyembunyikan ') . $k; }
            foreach (['jk' => 12, 'jf' => 13] as $k => $m) if (isset($in[$k])) { $p[$k] = max(2, min($m, (int) $in[$k])); $n[] = 'jumlah ' . ($k === 'jk' ? 'kegiatan' : 'foto'); }
            if (in_array($in['gaya'] ?? '', ['neo', 'bersih'], true)) { $p['gaya'] = $in['gaya']; $n[] = 'gaya'; }
            foreach (['judul' => 80, 'teks' => 320] as $k => $m) if (isset($in[$k])) { $p[$k] = teks($in, $k, $m); $n[] = $k; }
            if (isset($in['tim']) && is_array($in['tim'])) {
                $t = (array) $p['tim'];
                foreach ($in['tim'] as $id => $x) if (is_array($x) && nilai('SELECT 1 FROM anggota WHERE id=?', [(int) $id])) {
                    $l = teks($x, 'tautan', 200); if ($l !== '' && !preg_match('~^https?://~i', $l)) $l = 'https://' . preg_replace('~^[a-z]+:/*~i', '', $l);
                    if ($l !== '' && !filter_var($l, FILTER_VALIDATE_URL)) throw new Galat('Tautannya belum benar.');
                    $t[(int) $id] = ['bio' => teks($x, 'bio', 140), 'tautan' => $l];
                }
                $p['tim'] = (object) $t; $n[] = 'profil tim';
            }
            if ($n) { setel('publik', json_encode($p, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)); catat('Halaman depan: ' . implode(', ', $n)); }
            return ['atur' => $p];
        },
        'publik.isi' => function (array $in, array $u) {
            $t = ['kegiatan' => 'hadir', 'foto' => 'foto', 'proyek' => 'proyek'][$in['jenis'] ?? ''] ?? throw new Galat('Bagian tidak dikenal.');
            $id = array_slice(array_values(array_filter(array_map('intval', (array) ($in['ids'] ?? [])))), 0, 800); if (!$id) return [];
            $v = empty($in['publik']) ? 0 : 1; $n = q("UPDATE $t SET publik=? WHERE id IN (" . implode(',', array_fill(0, count($id), '?')) . ')', [$v, ...$id])->rowCount();
            catat('Halaman depan: ' . ($v ? 'menampilkan' : 'menyembunyikan') . " $n $in[jenis]"); return ['jumlah' => $n];
        },

        // ---------- log ----------
        'log.urung' => function (array $in, array $u) {
            $l = satu('SELECT * FROM log WHERE id=?', [(int) ($in['id'] ?? 0)]);
            if (!$l || !$l['urung']) throw new Galat('Perubahan ini tidak bisa diurungkan.');
            if (!in_array($l['tabel'], ['hadir', 'proyek', 'jadwal', ...array_keys(LEMBAR)], true)) throw new Galat('Perubahan ini tidak bisa diurungkan.');
            if ($l['anggota'] != $u['id'] && !$u['admin']) throw new Galat('Hanya yang mengubah atau admin yang bisa mengurungkan.');
            if (nilai('SELECT 1 FROM log WHERE tabel=? AND baris=? AND id>? AND urung=1', [$l['tabel'], $l['baris'], $l['id']])) throw new Galat('Ada perubahan yang lebih baru. Urungkan itu dulu.');
            db()->beginTransaction();
            q("DELETE FROM {$l['tabel']} WHERE id=?", [$l['baris']]);
            if ($l['sebelum']) { $x = json_decode($l['sebelum'], true); if ($l['tabel'] === 'jadwal' && !$x['beres']) $x['bunyi'] = bunyiBerikut($x, time()); simpan($l['tabel'], $x); }
            q('UPDATE log SET urung=0 WHERE id=?', [$l['id']]);
            catat('Mengurungkan: ' . $l['aksi']);
            db()->commit();
            return [];
        },

        // ---------- pencarian cepat ----------
        'cari' => function (array $in, array $u) {
            $t = teks($in, 'cari', 60); if ($t === '') return ['hasil' => []];
            $c = '%' . addcslashes($t, '%_\\') . '%'; $h = [];
            foreach (semua("SELECT id,judul FROM catatan WHERE dihapus IS NULL AND folder=0 AND (judul LIKE ? ESCAPE '\\' OR isi LIKE ? ESCAPE '\\') ORDER BY diubah DESC LIMIT 6", [$c, $c]) as $r) $h[] = ['ikon' => 'note', 'judul' => $r['judul'], 'ket' => 'Catatan', 'url' => '/catatan?id=' . $r['id']];
            foreach (semua("SELECT tgl,kegiatan FROM hadir WHERE anggota=? AND kegiatan LIKE ? ESCAPE '\\' ORDER BY tgl DESC LIMIT 6", [$u['id'], $c]) as $r) $h[] = ['ikon' => 'book', 'judul' => mb_strimwidth($r['kegiatan'], 0, 70, '…'), 'ket' => tgl($r['tgl'], 'pendek'), 'url' => '/logbook?tgl=' . $r['tgl']];
            foreach (semua("SELECT nama FROM proyek WHERE nama LIKE ? ESCAPE '\\' LIMIT 4", [$c]) as $r) $h[] = ['ikon' => 'box', 'judul' => $r['nama'], 'ket' => 'Proyek', 'url' => '/proyek'];
            foreach (semua("SELECT * FROM jadwal WHERE judul LIKE ? ESCAPE '\\' ORDER BY mulai DESC LIMIT 5", [$c]) as $r) if (bolehJadwal($r, $u)) $h[] = ['ikon' => 'calendar', 'judul' => $r['judul'], 'ket' => kapan((int) $r['mulai']), 'url' => '/kalender?tgl=' . date('Y-m-d', (int) $r['mulai'])];
            foreach (semua("SELECT id,isi,waktu FROM tim_pesan WHERE dihapus=0 AND isi LIKE ? ESCAPE '\\' ORDER BY id DESC LIMIT 5", [$c]) as $r) $h[] = ['ikon' => 'chat', 'judul' => mb_strimwidth(strtr($r['isi'], "\n", ' '), 0, 70, '…'), 'ket' => 'Chat tim', 'url' => '/tim?p=' . $r['id']];
            return ['hasil' => $h];
        },
    ] + aksiTim() + ['jadwal.bunyikan' => fn(array $in, array $u) => ['jumlah' => bunyikan()]];
}
/** Tampilan halaman proyek: yang istimewa lebih besar atau semua rata, warna sendiri-sendiri atau sama. */
function proyekTampil(): array { return array_intersect_key(json_decode((string) setelan('proyek_tampil', ''), true) ?: [], ['gaya' => 1, 'warna' => 1]) + ['gaya' => 'istimewa', 'warna' => 'sendiri']; }
/** Isi halaman galeri. Media yang hanya ada di chat tim (tim=1) tidak ikut. */
function dataGaleri(): array {
    return ['foto' => semua('SELECT id,anggota,file,w,h,ukuran,asli,judul,kategori,favorit,publik,warna,diambil,dibuat,dihapus,jenis,durasi,siap FROM foto WHERE tim=0 ORDER BY diambil DESC, id DESC'),
        'album' => semua('SELECT id,nama FROM album ORDER BY nama COLLATE NOCASE'), 'isi' => array_map(fn($x) => [(int) $x['album'], (int) $x['foto']], semua('SELECT album,foto FROM album_foto'))];
}
function buangFoto(array $r): void {
    foreach ($r as $f) {
        foreach (['', 'k_'] as $a) @unlink(folderMedia($f['file']) . $a . $f['file']); if (($f['jenis'] ?? '') === 'video') buangSisaVideo($f['file']);
        q('DELETE FROM album_foto WHERE foto=?', [$f['id']]); q('DELETE FROM foto WHERE id=?', [$f['id']]);
    }
}
/** Bersih-bersih ringan, paling sering sekali sehari, supaya penyimpanan tidak membengkak. */
function rapikan(): void {
    if ((int) setelan('rapikan', '0') > time() - 86400) return;
    setel('rapikan', (string) time());
    buangFoto(semua('SELECT * FROM foto WHERE dihapus < ?', [time() - 30 * 86400]));
    q('DELETE FROM versi WHERE catatan IN (SELECT id FROM catatan WHERE dihapus < ?)', [time() - 60 * 86400]);
    q('DELETE FROM catatan WHERE dihapus < ?', [time() - 60 * 86400]);
    q('DELETE FROM coba WHERE waktu < ?', [time() - 86400]);
    q('DELETE FROM sesi WHERE terakhir < ?', [time() - 400 * 86400]);
    q('DELETE FROM log WHERE id <= (SELECT max(id) FROM log) - 5000');
}
