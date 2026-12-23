<?php
// Struktur database dan data awal. Isi aslinya ada di data/benih.json (tidak masuk git); tanpa berkas itu dipakai app/contoh.json.
function tanam(PDO $db): void {
    $db->exec(<<<'S'
    CREATE TABLE IF NOT EXISTS anggota(id INTEGER PRIMARY KEY, nama TEXT, nim TEXT, panggil TEXT, warna TEXT, pin TEXT, admin INT DEFAULT 0,
      ttd TEXT DEFAULT '', ttd_tim INT DEFAULT 0, judul TEXT DEFAULT '', sem_tgl TEXT DEFAULT '', sem_jam TEXT DEFAULT '', sem_selesai TEXT DEFAULT '', sem_tempat TEXT DEFAULT '',
      penguji1 TEXT DEFAULT '', penguji1_nik TEXT DEFAULT '', penguji2 TEXT DEFAULT '', penguji2_nik TEXT DEFAULT '', ai TEXT DEFAULT '{}', ringkasan TEXT DEFAULT '');
    CREATE TABLE IF NOT EXISTS ingatan(id INTEGER PRIMARY KEY, anggota INT, isi TEXT, waktu INT);
    CREATE TABLE IF NOT EXISTS sesi(token TEXT PRIMARY KEY, anggota INT, dibuat INT, terakhir INT, alat TEXT) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS coba(ip TEXT, waktu INT);
    CREATE TABLE IF NOT EXISTS hadir(id INTEGER PRIMARY KEY, anggota INT, tgl TEXT, status TEXT DEFAULT 'hadir', masuk TEXT DEFAULT '', keluar TEXT DEFAULT '',
      kegiatan TEXT DEFAULT '', ket TEXT DEFAULT '', ttd INT DEFAULT 0, publik INT DEFAULT 1, oleh INT, diubah INT, UNIQUE(anggota,tgl));
    CREATE INDEX IF NOT EXISTS i_hadir ON hadir(tgl);
    CREATE TABLE IF NOT EXISTS foto(id INTEGER PRIMARY KEY, anggota INT, file TEXT, w INT, h INT, ukuran INT, asli INT, judul TEXT DEFAULT '', kategori TEXT DEFAULT 'Kegiatan',
      favorit INT DEFAULT 0, publik INT DEFAULT 1, warna TEXT DEFAULT '', diambil INT, dibuat INT, dihapus INT);
    CREATE INDEX IF NOT EXISTS i_foto ON foto(diambil); CREATE UNIQUE INDEX IF NOT EXISTS i_file ON foto(file);
    CREATE TABLE IF NOT EXISTS album(id INTEGER PRIMARY KEY, nama TEXT, dibuat INT);
    CREATE TABLE IF NOT EXISTS album_foto(album INT, foto INT, PRIMARY KEY(album,foto)) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS catatan(id INTEGER PRIMARY KEY, induk INT DEFAULT 0, folder INT DEFAULT 0, judul TEXT, isi TEXT DEFAULT '', urut INT DEFAULT 0, sematkan INT DEFAULT 0,
      rev INT DEFAULT 1, oleh INT, diubah INT, dihapus INT);
    CREATE TABLE IF NOT EXISTS versi(id INTEGER PRIMARY KEY, catatan INT, judul TEXT, isi TEXT, oleh INT, waktu INT);
    CREATE INDEX IF NOT EXISTS i_versi ON versi(catatan,waktu);
    CREATE TABLE IF NOT EXISTS bimbingan(id INTEGER PRIMARY KEY, anggota INT, tgl TEXT, materi TEXT, berikut TEXT DEFAULT '');
    CREATE TABLE IF NOT EXISTS seminar(id INTEGER PRIMARY KEY, anggota INT, tgl TEXT, judul TEXT, penyaji TEXT DEFAULT '', jurusan TEXT DEFAULT 'Teknologi Informasi');
    CREATE TABLE IF NOT EXISTS revisi(id INTEGER PRIMARY KEY, anggota INT, tgl TEXT, materi TEXT);
    CREATE TABLE IF NOT EXISTS proyek(id INTEGER PRIMARY KEY, nama TEXT, ket TEXT DEFAULT '', tag TEXT DEFAULT '', url TEXT DEFAULT '', lokal TEXT DEFAULT '', repo TEXT DEFAULT '',
      folder TEXT DEFAULT '', status TEXT DEFAULT 'Berjalan', publik INT DEFAULT 1, urut INT DEFAULT 0);
    CREATE TABLE IF NOT EXISTS obrolan(id INTEGER PRIMARY KEY, anggota INT, judul TEXT, diubah INT);
    CREATE TABLE IF NOT EXISTS pesan(id INTEGER PRIMARY KEY, obrolan INT, isi TEXT, alat TEXT DEFAULT '', waktu INT);
    CREATE INDEX IF NOT EXISTS i_pesan ON pesan(obrolan);
    CREATE TABLE IF NOT EXISTS log(id INTEGER PRIMARY KEY, anggota INT, waktu INT, aksi TEXT, tabel TEXT, baris INT, sebelum TEXT, urung INT DEFAULT 0, via TEXT);
    CREATE TABLE IF NOT EXISTS setelan(k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID;
    S);
    $db->beginTransaction();
    $ins = function (string $t, array $d) use ($db) {
        $db->prepare("INSERT INTO $t(" . implode(',', array_keys($d)) . ') VALUES(' . implode(',', array_fill(0, count($d), '?')) . ')')->execute(array_values($d));
        return (int) $db->lastInsertId();
    };
    $pin = [];
    $B = json_decode(file_get_contents(is_file(DATA . '/benih.json') ? DATA . '/benih.json' : __DIR__ . '/contoh.json'), true);
    foreach ($B['orang'] as $i => [$n, $nim, $p, $w, $uji, $jdl]) {
        $k = $B['pin'] ?? str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $pin[] = str_pad($n, 20) . $k;
        $ins('anggota', ['nama' => $n, 'nim' => $nim, 'panggil' => $p, 'warna' => $w, 'pin' => password_hash($k, PASSWORD_DEFAULT), 'admin' => $i ? 0 : 1, 'penguji1' => $uji, 'judul' => $jdl]);
    }
    file_put_contents(DATA . '/PIN-AWAL.txt', "PIN awal (bisa diganti di Pengaturan)\r\n\r\n" . implode("\r\n", $pin) . "\r\n");
    foreach ($B['setelan'] as $k => $v) $ins('setelan', ['k' => $k, 'v' => $v]);
    foreach ($B['logbook'] as [$t, $m, $k, $isi])
        $ins('hadir', ['anggota' => 1, 'tgl' => $t, 'masuk' => $m, 'keluar' => $k, 'kegiatan' => $isi, 'ttd' => 1, 'oleh' => 1, 'diubah' => time(), 'publik' => preg_match('/keamanan|token|password|login|PIN /i', $isi) ? 0 : 1]);
    foreach ($B['proyek'] as $i => $p) $ins('proyek', array_combine(['nama', 'ket', 'tag', 'url', 'lokal', 'repo', 'folder'], $p) + ['urut' => $i, 'publik' => $i ? 0 : 1]);
    $f = $ins('catatan', ['folder' => 1, 'judul' => 'PKL UT', 'oleh' => 1, 'diubah' => time()]);
    $ins('catatan', ['judul' => 'Mulai di sini', 'sematkan' => 1, 'oleh' => 1, 'diubah' => time(), 'isi' => "Catatan ini dipakai **bersama** oleh satu tim. Semua perubahan tersimpan sendiri.\n\n## Cara cepat\n- Ketik `/` di baris kosong untuk memilih blok\n- Pilih teks untuk menebalkan, menyorot, atau minta bantuan AI\n- Seret atau tempel gambar langsung ke catatan\n\n## Yang perlu disiapkan\n- [ ] Tanda tangan tiap anggota di Pengaturan\n- [ ] Nama dan NRP pembimbing lapangan\n- [ ] Judul laporan masing-masing\n\n> Pindahkan catatan ke folder dengan menyeretnya di daftar sebelah kiri."]);
    $ins('catatan', ['induk' => $f, 'judul' => 'Info PKL', 'oleh' => 1, 'diubah' => time(), 'isi' => $B['info']]);
    $db->commit();
}
