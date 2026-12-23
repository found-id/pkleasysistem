<?php $u = $GLOBALS['SAYA']; $kr = kekurangan((int) $u['id']); $nk = count(array_diff($kr['absen'], [date('Y-m-d')])); $nl = count($kr['logbook']);
$tema = in_array($_COOKIE['tema'] ?? '', ['terang', 'gelap'], true) ? $_COOKIE['tema'] : (isset($_COOKIE['tema']) ? 'auto' : 'gelap');
$nav = [['beranda', 'house', 'Beranda'], ['kalender', 'calendar', 'Kalender'], ['absensi', 'calendar-check', 'Absensi', $nk], ['logbook', 'book', 'Logbook', $nl], ['galeri', 'images', 'Galeri'], ['catatan', 'note', 'Catatan'], ['berkas', 'file-text', 'Berkas'], ['proyek', 'box', 'Proyek'], ['tim', 'chat', 'Chat Team', belumDibaca($u)], ['ai', 'sparkles', 'Asisten'], ['lainnya', 'menu', 'Lainnya']];
$tab = in_array($n, ['kalender','absensi','logbook']) ? ['kalender','absensi','logbook'] : (in_array($n, ['catatan','proyek','berkas']) ? ['catatan','proyek','berkas'] : []);
$aktif = $tab[0] ?? (in_array($n, ['beranda','galeri']) ? $n : 'lainnya');
$lencana = fn($k, $x) => '<span class="lencana' . ($x ? '' : ' sembunyi') . '" data-hitung="' . $k . '">' . ($x ?: '') . '</span>'; ?>
<!doctype html>
<html lang="id" data-tema="<?= $tema ?>">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content">
<title><?= e($judul) ?> · PKL UT</title><meta name="robots" content="noindex">
<meta name="theme-color" content="<?= $tema === 'terang' ? '#faf9f5' : '#262624' ?>"><link rel="icon" href="/aset/logo.svg"><link rel="manifest" href="/aset/app.webmanifest"><link rel="apple-touch-icon" href="/aset/logo-192.png">
<link rel="preload" href="<?= aset('font/inter.woff2') ?>" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="<?= aset('css/app.css') ?>"><link rel="stylesheet" href="<?= aset('css/fitur.css') ?>">
<link rel="modulepreload" href="<?= aset('js/inti.js') ?>"><script type="module" src="<?= aset('js/inti.js') ?>"></script>
</head>
<body data-h="<?= e($n) ?>">
<div class="app<?= ($_COOKIE['ciut'] ?? '') === '1' ? ' ciut' : '' ?>">
  <aside class="sisi">
    <div class="merek"><button class="ib" data-klik="ciut" aria-label="Ciutkan panel" data-tip="Ciutkan"><?= ikon('panel-left') ?></button></div>
    <button class="nav" data-klik="cari" aria-label="Cari"><?= ikon('search') ?><span class="t">Cari</span></button><div class="sela"></div>
    <?php foreach ($nav as $x): ?><a class="nav<?= $x[0] === $n ? ' on' : '' ?>" href="/<?= $x[0] ?>" data-nav="<?= $x[0] ?>" aria-label="<?= $x[2] ?>"><?= ikon($x[1]) ?><span class="t"><?= $x[2] ?></span><?= isset($x[3]) ? $lencana($x[0], $x[3]) : '' ?></a><?php endforeach ?>
    <div class="kaki"></div>
    <a class="nav<?= $n === 'log' ? ' on' : '' ?>" href="/log" data-nav="log" aria-label="Log aktivitas"><?= ikon('log') ?><span class="t">Log aktivitas</span></a>
    <a class="nav<?= $n === 'pengaturan' ? ' on' : '' ?>" href="/pengaturan" data-nav="pengaturan" aria-label="Pengaturan"><span class="wajah s" style="--w:<?= e($u['warna']) ?>;margin-left:-2px"><?= e(mb_substr($u['panggil'], 0, 1)) ?></span><span class="t"><?= e($u['panggil']) ?></span></a>
  </aside>
  <main class="utama">
    <header class="atas"><div class="bar-atas"><button class="ib" data-klik="tambah" aria-label="Tambah"><?= ikon('plus') ?></button><span class="jdl potong"><?= e($judul) ?></span><?= ikon('refresh','muat') ?><div class="alat"><?= $alat ?><button class="ib hanya-hp" data-klik="cari" aria-label="Cari"><?= ikon('search') ?></button><button class="ib" data-klik="ai" aria-label="Asisten AI" data-tip="Asisten AI (Ctrl J)"><?= ikon('sparkles') ?></button></div></div>
      <?php if ($tab): ?><nav class="subtab"><?php foreach ($tab as $t): ?><a href="/<?= $t ?>" class="<?= $n === $t ? 'on' : '' ?>"><?= ucfirst($t) ?></a><?php endforeach ?></nav><?php endif ?>
    </header>
    <div id="isi" class="<?= e($kelas) ?>"><?= $isi ?></div>
  </main>
  <aside class="panel-ai" aria-label="Asisten AI"><div class="dlm"></div></aside>
  <div class="aksi-hp"><button class="ib" data-klik="kamera" aria-label="Ambil foto"><?= ikon('camera') ?></button><button class="ib" data-klik="tambah" aria-label="Tambah di halaman ini"><?= ikon('plus') ?></button></div>
  <nav class="bawah" aria-label="Menu utama">
    <?php foreach (['beranda','kalender','catatan','galeri','lainnya'] as $t): ?>
      <a href="/<?= $t ?>" data-nav="<?= $t ?>" class="<?= $aktif === $t ? 'on' : '' ?>"><?= ikon(array_column($nav, 1, 0)[$t]) ?><?= ucfirst($t) ?></a>
    <?php endforeach ?>
  </nav>
</div>
<script type="application/json" id="data"><?= j($data) ?></script>
<script type="application/json" id="app-data"><?= j(['denyut' => json_decode((string) @file_get_contents(berkasDenyut())) ?: (object) [], 'saya' => ['id' => (int) $u['id'], 'panggil' => $u['panggil'], 'admin' => (bool) $u['admin'], 'ttd' => $u['ttd']], 'ai' => prefAi($u), 'jam' => [setelan('masuk'), setelan('pulang'), setelan('pulang_jumat')], 'mulai' => setelan('mulai'), 'selesai' => setelan('selesai'), 'libur' => (object) libur(), 'kategori' => KATEGORI, 'tim' => array_map(fn($x) => ['id' => (int) $x['id'], 'nama' => $x['nama'], 'panggil' => $x['panggil'], 'warna' => $x['warna']], semua('SELECT id,nama,panggil,warna FROM anggota ORDER BY id'))]) ?></script>
</body></html>
