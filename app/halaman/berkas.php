<?php require_once AKAR . '/app/dokumen.php'; $judul = 'Berkas'; $b = judulBerkas($_GET['b'] ?? '') ? $_GET['b'] : '';
$r = []; foreach (array_keys(LEMBAR) as $t) $r[$t] = semua("SELECT * FROM $t WHERE anggota=? ORDER BY tgl,id", [$SAYA['id']]);
$d = array_intersect_key($SAYA, array_flip(['judul', 'sem_tgl', 'sem_jam', 'sem_selesai', 'sem_tempat', 'penguji1', 'penguji1_nik', 'penguji2', 'penguji2_nik']));
$data = ['b' => $b, 'lembar' => $r, 'data' => $d, 'berkas' => BERKAS]; ?>
<section class="hal penuh"><div class="brk"><div class="brk-daftar"><?php foreach (BERKAS as $g => $x): ?><h2><?= e($g) ?></h2><?php foreach ($x as $k => $v): ?><button class="opsi" data-b="<?= $k ?>"><?= ikon($k === 'satpam' ? 'table' : 'file-text') ?><span class="t"><?= e($v[0]) ?><small><?= e($v[1]) ?></small></span><?= ikon('chevron-right', 'k hanya-hp') ?></button><?php endforeach; endforeach ?></div><div class="brk-lihat"></div></div></section>
