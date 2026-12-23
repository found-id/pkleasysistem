<?php $judul = 'Beranda'; $u = $SAYA; $kini = date('Y-m-d'); $k = kekurangan((int) $u['id']); $hr = satu('SELECT * FROM hadir WHERE anggota=? AND tgl=?', [$u['id'], $kini]);
$jam = (int) date('G'); $sapa = $jam < 11 ? 'pagi' : ($jam < 15 ? 'siang' : ($jam < 18 ? 'sore' : 'malam'));
$semuaHari = hariKerja(setelan('mulai'), setelan('selesai')); $lewat = count(array_filter($semuaHari, fn($t) => $t <= $kini)); $sisa = count($semuaHari) - $lewat;
$kerja = in_array($kini, $semuaHari, true); $hadir = (int) nilai("SELECT count(*) FROM hadir WHERE anggota=? AND status='hadir'", [$u['id']]);
$nf = (int) nilai('SELECT count(*) FROM foto WHERE dihapus IS NULL'); $nb = (int) nilai('SELECT count(*) FROM bimbingan WHERE anggota=?', [$u['id']]);
$tim = semua('SELECT a.panggil,a.warna,h.status,h.masuk,h.keluar FROM anggota a LEFT JOIN hadir h ON h.anggota=a.id AND h.tgl=? ORDER BY a.id', [$kini]);
$foto = semua('SELECT id,file,judul FROM foto WHERE dihapus IS NULL ORDER BY diambil DESC LIMIT 6'); $prj = semua('SELECT id,nama,url FROM proyek ORDER BY urut,id LIMIT 6');
$ctt = semua('SELECT id,judul FROM catatan WHERE folder=0 AND dihapus IS NULL ORDER BY sematkan DESC, diubah DESC LIMIT 4');
$b1 = !$kerja && !$hr ? 'Libur, santai dulu.' : (!$hr ? 'Hari ini belum absen.' : ($hr['status'] !== 'hadir' ? 'Hari ini tercatat ' . $hr['status'] . '.' : ($hr['keluar'] ? 'Absensimu lengkap.' : 'Kamu masuk jam ' . $hr['masuk'] . '.')));
$na = count(array_diff($k['absen'], [$kini])); $b2 = $na ? "Ada $na hari yang belum diabsen." : (count($k['kegiatan']) ? count($k['kegiatan']) . ' logbook masih kosong.' : 'Semua catatanmu lengkap.');
$aksi = !$hr ? ($kerja ? ['masuk', 'log-in', 'Absen masuk'] : null) : ($hr['status'] === 'hadir' && !$hr['keluar'] ? ['keluar', 'log-out', 'Absen pulang'] : null);
$nl = count($k['logbook']); $data = ['hari' => $hr]; ?>
<section class="hal bnd masuk">
  <div class="sapa2" style="--n:0"><h1>Selamat <?= $sapa ?>, <?= e(prefAi($u)['panggil'] ?: $u['panggil']) ?></h1><p><?= e(preg_replace('/ \d{4}$/', '', tgl($kini))) ?>. <?= e($b1) ?><br><?= e($b2) ?></p></div>
  <div class="tanya-w" style="--n:1"></div>
  <div class="aksi-w" style="--n:2">
    <?php if ($aksi): ?><button class="pil utm" data-absen="<?= $aksi[0] ?>"><?= ikon($aksi[1]) ?><?= $aksi[2] ?></button><?php elseif ($hr): ?><button class="pil beres" data-hari><?= ikon('check') ?>Sudah absen</button><?php endif ?>
    <button class="pil" data-hari><?= ikon('pen') ?>Tulis logbook</button><button class="pil" data-foto><?= ikon('image-plus') ?>Unggah foto</button><button class="pil" data-catatan><?= ikon('file-plus') ?>Catatan baru</button><a class="pil" href="/berkas"><?= ikon('printer') ?>Cetak berkas</a>
  </div>
  <div class="angka-w" style="--n:3">
    <a href="/absensi"><span class="kt ok"><?= ikon('calendar-check') ?></span><span><small>Kehadiran</small><b><?= $hadir ?></b><em>dari <?= $lewat ?> hari kerja</em></span></a>
    <a href="/absensi"><span class="kt <?= $na ? 'bhy' : 'ok' ?>"><?= ikon('calendar') ?></span><span><small>Belum absen</small><b><?= $na ?></b><em><?= $na ? 'terakhir ' . tgl(array_values(array_diff($k['absen'], [$kini]))[$na - 1], 'pendek') : 'aman' ?></em></span></a>
    <a href="/logbook"><span class="kt <?= $nl ? 'aws' : '' ?>"><?= ikon('book') ?></span><span><small>Logbook kosong</small><b><?= $nl ?></b><em><?= $nl ? 'hari perlu diisi' : 'terisi semua' ?></em></span></a>
    <a href="/berkas"><span class="kt"><?= ikon('hourglass') ?></span><span><small>Sisa PKL</small><b><?= $sisa ?></b><em>hari kerja lagi</em></span></a>
    <a href="/galeri"><span class="kt aws"><?= ikon('images') ?></span><span><small>Foto</small><b><?= $nf ?></b><em>di galeri tim</em></span></a>
    <a href="/berkas?b=konsultasi"><span class="kt"><?= ikon('graduation-cap') ?></span><span><small>Bimbingan</small><b><?= $nb ?></b><em>kali tercatat</em></span></a>
  </div>
  <div class="baw" style="--n:4"><h2>Tim hari ini</h2><a href="/absensi?tampil=tim">Lihat</a></div>
  <div class="tim-w" style="--n:4"><?php foreach ($tim as $t): ?><div><span class="wajah" style="--w:<?= e($t['warna']) ?>"><?= e(mb_substr($t['panggil'], 0, 1)) ?></span><span><b><?= e($t['panggil']) ?></b><small class="angka"><?= !$t['status'] ? ($kerja ? 'Belum absen' : 'Libur') : ($t['status'] !== 'hadir' ? ucfirst($t['status']) : $t['masuk'] . ' – ' . ($t['keluar'] ?: 'sekarang')) ?></small></span></div><?php endforeach ?></div>
  <?php if ($foto): ?><div class="baw" style="--n:5"><h2>Foto terbaru</h2><a href="/galeri">Galeri</a></div><div class="strip" style="--n:5"><?php foreach ($foto as $f): ?><a href="/galeri?foto=<?= $f['id'] ?>"><img src="/m/k_<?= e($f['file']) ?>" alt="<?= e($f['judul']) ?>" loading="lazy"></a><?php endforeach ?></div><?php endif ?>
  <div class="baw" style="--n:6"><h2>Akses cepat</h2><a href="/proyek">Atur</a></div>
  <div class="cepat" style="--n:6"><?php foreach ($ctt as $c): ?><a class="cip2" href="/catatan?id=<?= $c['id'] ?>"><?= ikon('note', 'k') ?><span class="potong"><?= e($c['judul']) ?></span></a><?php endforeach ?><?php foreach ($prj as $p): ?><a class="cip2" href="<?= e($p['url'] ?: '/proyek') ?>"<?= $p['url'] ? ' target="_blank" rel="noopener"' : '' ?>><?= ikon('box', 'k') ?><span class="potong"><?= e($p['nama']) ?></span></a><?php endforeach ?></div>
</section>
