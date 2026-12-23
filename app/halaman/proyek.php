<?php $judul = 'Proyek'; $data = ['baris' => semua('SELECT * FROM proyek ORDER BY urut,id'), 'laptop' => PHP_OS_FAMILY === 'Windows']; $alat = '<button class="ib" data-baru aria-label="Tambah proyek" data-tip="Tambah proyek">' . ikon('plus') . '</button>'; ?>
<section class="hal"><div class="prj"></div></section>
