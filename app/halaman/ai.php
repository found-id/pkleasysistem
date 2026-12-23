<?php $judul = 'Asisten'; $id = (int) ($_GET['id'] ?? 0); $o = $id ? satu('SELECT id,judul FROM obrolan WHERE id=? AND anggota=?', [$id, $SAYA['id']]) : null; $data = ['id' => (int) ($o['id'] ?? 0), 'judul' => $o['judul'] ?? '']; ?>
<section class="hal penuh"><div class="hal-ai"><div class="rw"></div><div class="ai-w"></div></div></section>
