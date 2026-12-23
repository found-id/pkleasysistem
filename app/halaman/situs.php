<?php $judul = 'Halaman depan'; $kelas = 'gal-situs';
$data = ['atur' => publik(), 'kegiatan' => semua("SELECT h.id,h.tgl,h.publik,h.kegiatan,a.panggil,a.warna FROM hadir h JOIN anggota a ON a.id=h.anggota WHERE h.kegiatan<>'' ORDER BY h.tgl DESC,h.anggota"),
    'foto' => semua('SELECT id,file,judul,warna,publik FROM foto WHERE tim=0 AND siap=1 AND dihapus IS NULL ORDER BY favorit DESC,diambil DESC'), 'proyek' => semua('SELECT id,nama,ket,publik FROM proyek ORDER BY urut,id')];
$alat = '<a class="ib" href="/" target="_blank" aria-label="Buka halaman depan" data-tip="Buka halaman depan">' . ikon('external-link') . '</a>'; ?>
<section class="hal sit"><div class="sit-a masuk"></div><aside class="sit-p" aria-label="Pratinjau"></aside></section>
