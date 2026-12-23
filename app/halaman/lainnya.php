<?php $judul='Lainnya'; ?>
<div class="hal tampilan-baru">
<?php foreach ([
 'Komunikasi'=>[['tim','chat','Chat Team'],['ai','sparkles','Asisten AI'],['wa','message-square','Bot WhatsApp'],['laporan','dislike','Laporan AI']],
 'Aplikasi'=>[['pengaturan','settings','Pengaturan'],['log','log','Log aktivitas'],['situs','pen','Edit halaman depan'],['','globe','Buka halaman depan']]
] as $bag=>$opsi): ?>
<h2><?= $bag ?></h2>
<?php foreach ($opsi as [$url,$ic,$teks]): ?>
<a class="opsi pintu" href="/<?= $url ?>"><?= ikon($ic) ?><span class="t"><?= $teks ?></span><?php if ($url==='tim'): ?><small data-hitung="tim"><?= belumDibaca($SAYA) ?: '' ?></small><?php endif ?><?= ikon('chevron-right') ?></a>
<?php endforeach; if($bag==='Komunikasi'): ?><button class="opsi pintu" data-klik="notif"><?= ikon('alarm-clock') ?>Notifikasi</button><?php endif; endforeach ?>
</div>
