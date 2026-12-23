<?php $judul = 'Log aktivitas'; $data = ['baris' => semua('SELECT l.id,l.waktu,l.aksi,l.urung,l.via,l.anggota,a.panggil,a.warna FROM log l LEFT JOIN anggota a ON a.id=l.anggota ORDER BY l.id DESC LIMIT 400')]; ?>
<section class="hal"><div class="geser saring" style="margin-bottom:12px"></div><div class="wadah"></div></section>
