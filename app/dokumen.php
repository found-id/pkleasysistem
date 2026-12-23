<?php
// Berkas PKL dengan format kampus (KUMPULAN LAMPIRAN-LAMPIRAN BERKAS PKL), terisi dari data aplikasi.
// Paraf, nilai, dan tanda tangan pembimbing/penguji sengaja dikosongkan: itu diisi orangnya sendiri.
declare(strict_types=1);

const BERKAS = [
    'Utama' => [
        'presensi' => ['Presensi Kehadiran & Logbook', 'Lampiran 5'],
        'satpam' => ['Absensi Kantor (Satpam)', 'Format UT Satui'],
    ],
    'Bimbingan' => [
        'konsultasi' => ['Lembar Konsultasi Bimbingan', 'Lampiran 3'],
        'presensi-bimbingan' => ['Lembar Presensi Bimbingan', 'Lampiran 4'],
    ],
    'Penilaian & seminar' => [
        'penilaian' => ['Penilaian Praktek Kerja Lapangan', 'Lampiran 6'],
        'ikut-seminar' => ['Form Peserta Mengikuti Seminar', 'Lampiran 7'],
    ],
    'Saat maju seminar' => [
        'persetujuan' => ['Persetujuan Pembimbing', 'Lampiran 8'],
        'undangan' => ['Undangan Seminar PKL', 'Lampiran 9'],
        'hadir-penguji' => ['Daftar Hadir Penguji & Pembimbing', 'Lampiran 10'],
        'hadir-peserta' => ['Daftar Hadir Peserta Seminar', 'Lampiran 11'],
        'nilai-pembimbing' => ['Lembar Penilaian Pembimbing', 'Lampiran 12'],
        'nilai-penguji' => ['Lembar Penilaian Penguji', 'Lampiran 13'],
        'rekap' => ['Rekapitulasi Nilai', 'Lampiran 14'],
        'berita-acara' => ['Berita Acara Seminar', 'Lampiran 15'],
    ],
    'Laporan & revisi' => [
        'pengesahan' => ['Lembar Pengesahan', 'Lampiran 18'],
        'keaslian' => ['Pernyataan Keaslian Laporan', 'Lampiran 19'],
        'nilai-dosen' => ['Penilaian oleh Dosen Penguji', 'Lampiran 20'],
        'revisi' => ['Kartu Kontrol Revisi', 'Lampiran 21'],
    ],
];
function judulBerkas(string $b): ?string { foreach (BERKAS as $g) if (isset($g[$b])) return $g[$b][0]; return null; }

function titik(string $s, int $n = 40): string { return trim($s) !== '' ? e($s) : str_repeat('.', $n); }
function kop(): string { return '<p class="kop"><img src="/aset/kop.png" width="640" alt="Politeknik Negeri Tanah Laut"></p>'; }
function identitas(array $d, int $lebar = 170): string {
    $h = '<table class="id">';
    foreach ($d as $k => $v) $h .= '<tr><td width="' . $lebar . '">' . e($k) . '</td><td width="12">:</td><td>' . $v . '</td></tr>';
    return $h . '</table>';
}
/** Blok tanda tangan: tiap kolom [baris atas, nama, baris bawah]. */
function ttdBlok(array $kol): string {
    $h = '<table class="tt"><tr>';
    foreach ($kol as $k) $h .= '<td width="' . intdiv(100, count($kol)) . '%">' . ($k ? $k[0] . '<br><br><br><br><br>' . (trim($k[1]) !== '' ? '<u>' . e($k[1]) . '</u>' : str_repeat('.', 42)) . '<br>' . ($k[2] ?? '') : '&nbsp;') . '</td>';
    return $h . '</tr></table>';
}
function barisKosong(int $n, int $kol, string $kelas = 'tinggi'): string { return str_repeat("<tr class=\"$kelas\">" . str_repeat('<td>&nbsp;</td>', $kol) . '</tr>', max(0, $n)); }
function tabelNilai(array $u, bool $abu = false): string {
    $h = ''; $n = 1;
    foreach ($u as $k => $b) $h .= '<tr><td class="c">' . $n++ . "</td><td>$k</td><td class=\"c\">$b%</td><td></td><td></td></tr>";
    return $h;
}
const SKALA = '<table class="skala"><tr><td><b><i>Cara pemberian nilai:</i></b><br>Nilai diberikan berdasarkan acuan relatif sebagai berikut:<br>&bull; Nilai &ge; 80 : A<br>&bull; Nilai 75 &le; Nilai &lt; 80 : B+<br>&bull; Nilai 70 &le; Nilai &lt; 75 : B<br>&bull; Nilai 65 &le; Nilai &lt; 70 : C+<br>&bull; Nilai 60 &le; Nilai &lt; 65 : C<br>&bull; Nilai 50 &le; Nilai &lt; 60 : D</td></tr></table>';

function berkas(string $b, array $a, string $bulan = ''): string {
    $s = fn(string $k) => (string) setelan($k, '');
    $dasar = ['Nama Mahasiswa' => e($a['nama']), 'NIM' => e($a['nim']), 'Jurusan' => e($s('jurusan')), 'Tempat PKL' => e($s('tempat')), 'Waktu/Lama PKL' => e($s('periode'))];
    $mhs = ['Nama' => e($a['nama']), 'NIM' => e($a['nim']), 'Jurusan' => e($s('jurusan'))];
    $jdl = titik($a['judul'], 90); $th = date('Y', strtotime($a['sem_tgl'] ?: $s('selesai')));
    $semTgl = $a['sem_tgl'] ? tgl($a['sem_tgl']) : ''; $semTanpa = $a['sem_tgl'] ? tgl($a['sem_tgl'], 'tanpa') : '..................... ' . $th;
    $jam = $a['sem_jam'] ? str_replace(':', '.', $a['sem_jam'] . ($a['sem_selesai'] ? ' – ' . $a['sem_selesai'] : '')) . ' WITA' : '';
    $nik = fn(string $l, string $v) => $l . ' ' . titik($v, 28);
    $rentang = function () use ($s, $bulan) {
        [$x, $y] = [$s('mulai'), $s('selesai')];
        if (preg_match('/^\d{4}-\d\d$/', $bulan)) { $x = max($x, "$bulan-01"); $y = min($y, date('Y-m-t', strtotime("$bulan-01"))); }
        return [$x, $y];
    };
    switch ($b) {
        case 'presensi':
            $at = dokAtur((int) $a['id']); [$x, $y] = $rentang(); $l = libur(); if ($at['dari']) $x = max($x, $at['dari']); if ($at['sampai']) $y = min($y, $at['sampai']); if (!$at['depan']) $y = min($y, date('Y-m-d'));
            $ada = array_column(semua('SELECT * FROM hadir WHERE anggota=? AND tgl BETWEEN ? AND ?', [$a['id'], $x, $y]), null, 'tgl');
            $hari = array_unique([...hariKerja($x, $y, true), ...array_keys($ada)]); sort($hari); if (!$at['kosong']) $hari = array_values(array_filter($hari, fn($t) => isset($ada[$t]) || isset($l[$t])));
            $h = '<style>.lg,.lg td,.lg th{font-family:' . DOK_FONT[$at['font']] . ';font-size:' . $at['huruf'] . 'pt}.lg td{padding:' . [2, 4, 8][$at['jarak']] . 'pt 5pt}</style><h1>' . e($at['judul'] ?: 'PRESENSI KEHADIRAN PRAKTEK KERJA LAPANGAN (PKL)') . '</h1>' . identitas($dasar, 130)
                . '<table class="t lg"><thead><tr><th rowspan="2" width="28">No</th>' . ($at['jam'] ? '<th colspan="3">Waktu</th>' : '<th rowspan="2" width="92">Hari / Tanggal</th>') . '<th rowspan="2">Kegiatan</th>' . ($at['ket'] ? '<th rowspan="2" width="86">Keterangan</th>' : '') . implode('', array_map(fn($c) => '<th rowspan="2" width="80">' . e($c['n']) . '</th>', $at['kolom'])) . ($at['paraf'] ? '<th rowspan="2" width="78">Paraf Pembimbing PKL</th>' : '') . '</tr><tr>' . ($at['jam'] ? '<th width="92">Hari / Tanggal</th><th width="48">Jam Masuk</th><th width="48">Jam Keluar</th>' : '') . '</tr></thead><tbody>';
            foreach ($hari as $i => $t) {
                $r = $ada[$t] ?? null; $k = $r['kegiatan'] ?? '';
                if (!$r && isset($l[$t])) $k = 'Libur Nasional (' . $l[$t] . ')';
                if ($r && $r['status'] !== 'hadir') $k = ucfirst($r['status']) . ($r['ket'] ? ' (' . $r['ket'] . ')' : '') . ($k ? '. ' . $k : '');
                $h .= '<tr><td class="c">' . ($i + 1) . '</td><td>' . tgl($t, 'kampus') . '</td>' . ($at['jam'] ? '<td class="c">' . str_replace(':', '.', $r['masuk'] ?? '') . '</td><td class="c">' . str_replace(':', '.', $r['keluar'] ?? '') . '</td>' : '') . '<td>' . nl2br(e($k)) . '</td>' . ($at['ket'] ? '<td>' . e($r['ket'] ?? '') . '</td>' : '') . implode('', array_map(fn($c) => '<td>' . nl2br(e($at['isi'][$t][$c['k']] ?? '')) . '</td>', $at['kolom'])) . ($at['paraf'] ? '<td></td>' : '') . '</tr>';
            }
            return $h . '</tbody></table>' . ttdBlok([null, ['Satui, .................... ' . date('Y', strtotime($y)) . '<br>Mengetahui<br>Pembimbing Lapangan,', $s('lapangan'), 'NRP. ' . e($s('lapangan_nrp'))]]);
        case 'satpam':
            [$x, $y] = $rentang(); $y = $bulan ? $y : min($y, date('Y-m-d')); $org = semua('SELECT * FROM anggota ORDER BY id'); $ada = [];
            foreach (semua('SELECT * FROM hadir WHERE tgl BETWEEN ? AND ?', [$x, $y]) as $r) $ada[$r['tgl']][$r['anggota']] = $r;
            $h = '<h1>ABSENSI PKL<br>' . e(mb_strtoupper($s('tempat'))) . '</h1><table class="t"><thead><tr><th rowspan="2" width="26">No</th><th rowspan="2">Nama</th><th rowspan="2" width="82">NIM</th><th colspan="2">Waktu</th><th rowspan="2" width="50">Hari</th><th rowspan="2" width="76">Tanggal</th><th rowspan="2" width="70">Tanda Tangan</th><th rowspan="2" width="70">Keterangan</th></tr><tr><th width="42">IN</th><th width="42">OUT</th></tr></thead><tbody>'; $bl = '';
            foreach (hariKerja($x, $y, true) as $t) {
                $n = BULAN[(int) substr($t, 5, 2)]; if ($n !== $bl) { $bl = $n; $h .= '<tr class="bln"><td colspan="9"><b>' . mb_strtoupper($n) . '</b></td></tr>'; }
                $lb = libur()[$t] ?? '';
                foreach ($org as $i => $o) {
                    $r = $ada[$t][$o['id']] ?? null;
                    $tt = $r && $r['ttd'] && $o['ttd'] ? '<img src="/ttd/' . e($o['ttd']) . '" height="22" alt="">' : '';
                    $h .= '<tr class="' . ($i === count($org) - 1 ? 'akhir' : '') . '"><td class="c">' . ($i + 1) . '</td><td style="white-space:nowrap">' . e($o['nama']) . '</td><td class="c">' . e($o['nim']) . '</td><td class="c">' . ($r['masuk'] ?? '') . '</td><td class="c">' . ($r['keluar'] ?? '') . '</td><td class="c">' . tgl($t, 'hari') . '</td><td class="c">' . date('d/m/Y', strtotime($t)) . '</td><td class="c">' . $tt . '</td><td>' . e($r ? ($r['status'] !== 'hadir' ? trim(ucfirst($r['status']) . ' ' . $r['ket']) : $r['ket']) : ($lb ? 'Libur' : '')) . '</td></tr>';
                }
            }
            return $h . '</tbody></table>';
        case 'konsultasi': case 'presensi-bimbingan':
            $k = $b === 'konsultasi'; $r = semua('SELECT * FROM bimbingan WHERE anggota=? ORDER BY tgl,id', [$a['id']]);
            $h = kop() . '<h1>LEMBAR ' . ($k ? 'KONSULTASI' : 'PRESENSI') . ' BIMBINGAN</h1>' . identitas($mhs + ['Dosen Pembimbing PKL' => e($s('dosen'))])
                . '<table class="t"><thead><tr><th width="28">No</th><th width="105">Hari/Tanggal</th><th>Materi</th><th width="100">Tanggal kesepakatan konsultasi berikutnya</th><th width="92">Tanda Tangan Pembimbing</th></tr></thead><tbody>';
            foreach ($r as $i => $x) $h .= '<tr class="tinggi"><td class="c">' . ($i + 1) . '</td><td>' . tgl($x['tgl'], 'kampus') . '</td><td>' . nl2br(e($x['materi'])) . '</td><td>' . tgl($x['berikut'], 'kampus') . '</td><td></td></tr>';
            return $h . barisKosong(7 - count($r), 5) . '</tbody></table><p><i>NB : Di pegang oleh ' . ($k ? 'Mahasiswa' : 'Dosen Pembimbing') . '</i></p>';
        case 'penilaian':
            $but = [['Perilaku menerima terhadap lingkungan', 'Memahami dengan cepat situasi akhirnya', 'Keluwesan penampilan dalam bergaul dengan orang lain', 'Keyakinan diri (tidak ragu-ragu dalam bersikap &amp; bertindak)'], ['Tepat waktu dalam kehadiran dan kepulangan', 'Berbusana sesuai dengan yang ditentukan', 'Kepatuhan terhadap tugas yang diberikan', 'Sopan dalam bergaul di lingkungan kerja', 'Dapat dipercaya'], ['Aktif dalam kerja tim', 'Memiliki ide yang relevan', 'Mampu mengemukakan pendapat', 'Memiliki inisiatif dan kemandirian'], ['Jumlah kesalahan yang dilakukan', 'Kerapian hasil pekerjaan', 'Ketepatan dengan jadwal kerja']];
            $ket = ''; foreach ($but as $i => $x) $ket .= 'Butir ' . ($i + 1) . ' : Dapat dinilai antara lain:<br>' . implode('', array_map(fn($z) => "&nbsp;&nbsp;&nbsp;&nbsp;&bull; $z<br>", $x));
            return kop() . '<h1>PENILAIAN PRAKTEK KERJA LAPANGAN</h1>' . identitas($dasar, 130)
                . '<table class="t rapat"><thead><tr><th rowspan="2" width="28">No</th><th rowspan="2">Unsur Yang Dinilai</th><th rowspan="2" width="60">Bobot</th><th rowspan="2" width="70">Skor</th><th>Nilai</th></tr><tr><th width="110">Bobot x Skor</th></tr></thead><tbody><tr><td class="c">(1)</td><td class="c">(2)</td><td class="c">(3)</td><td class="c">(4)</td><td class="c">(5)</td></tr>'
                . tabelNilai(['Disiplin' => 15, 'Komunikasi' => 10, 'Kerja Tim' => 15, 'Kerja Mandiri' => 10, 'Penampilan' => 10, 'Sikap/Etika' => 20, 'Pengetahuan' => 20]) . '<tr><td colspan="2" class="c">TOTAL</td><td class="c">100%</td><td></td><td></td></tr></tbody></table>'
                . '<table class="id kecil"><tr><td valign="top"><i>Keterangan:</i><br>' . $ket . '</td><td width="230" valign="top">' . SKALA . '</td></tr></table>'
                . ttdBlok([['<br>Mengetahui,<br>Pimpinan/Direktur', $s('pimpinan')], ['Satui, .................... ' . date('Y', strtotime($s('selesai'))) . '<br><br>Pembimbing Lapangan,', $s('lapangan'), $s('lapangan_nrp') ? 'NRP. ' . e($s('lapangan_nrp')) : '']]);
        case 'ikut-seminar':
            $r = semua('SELECT * FROM seminar WHERE anggota=? ORDER BY tgl,id', [$a['id']]); $h = kop() . '<h1>FORM PESERTA MENGIKUTI SEMINAR PKL<br>POLITEKNIK NEGERI TANAH LAUT</h1>' . identitas($mhs, 90)
                . '<table class="t"><thead><tr><th width="28">No.</th><th width="82">Tanggal Seminar</th><th>Judul Seminar</th><th width="110">Nama Penyaji</th><th width="90">Jurusan Penyaji</th><th width="78">Paraf Pembimbing</th></tr></thead><tbody>';
            foreach ($r as $i => $x) $h .= '<tr class="sedang"><td class="c">' . ($i + 1) . '</td><td>' . tgl($x['tgl'], 'tanpa') . '</td><td>' . e($x['judul']) . '</td><td>' . e($x['penyaji']) . '</td><td>' . e($x['jurusan']) . '</td><td></td></tr>';
            return $h . barisKosong(10 - count($r), 6, 'sedang') . '</tbody></table>' . ttdBlok([null, ['Mengetahui,<br>Ketua Jurusan Komputer dan Bisnis', $s('kajur'), $nik('NIK/NIP.', $s('kajur_nip'))]]);
        case 'persetujuan':
            return '<h1>SURAT PERNYATAAN DOSEN PEMBIMBING</h1><div class="lega"><p>Yang bertandatangan di bawah ini:</p>' . identitas(['Nama' => e($s('dosen')), 'NIK' => titik($s('dosen_nik'))], 90)
                . '<p>Dengan ini menyatakan bahwa mahasiswa bimbingan Praktek Kerja Lapangan (PKL) saya, atas nama :</p><p>&nbsp;&nbsp;&nbsp;&nbsp;1. Nama / NIM : ' . e($a['nama'] . ' / ' . $a['nim']) . '</p>'
                . '<p>telah menyelesaikan penulisan dan penyusunan laporan PKL di ' . e($s('tempat')) . ' dan siap untuk di seminarkan pada tanggal ' . ($a['sem_tgl'] ? $semTanpa : '..............................') . '.</p><p>Demikian surat pernyataan ini dibuat untuk digunakan sebagaimana mestinya.</p></div>'
                . ttdBlok([null, ["Pelaihari, ..................... $th<br>Yang membuat pernyataan,", $s('dosen')]]);
        case 'undangan':
            return kop() . '<p align="right">Pelaihari, ........................ ' . $th . '</p>' . identitas(['Nomor' => 'PL &nbsp;&nbsp;&nbsp;&nbsp;/KM/', 'Lampiran' => '1 (satu) berkas', 'Hal' => '<i>Undangan untuk Menguji Seminar PKL</i>'], 80)
                . '<p>Kepada<br>Yth.<br>&nbsp;&nbsp;&nbsp;&nbsp;(1) ' . titik($a['penguji1']) . ' (Penguji 1)<br>&nbsp;&nbsp;&nbsp;&nbsp;(2) ' . titik($a['penguji2']) . ' (Penguji 2)<br>&nbsp;&nbsp;&nbsp;&nbsp;(3) ' . e($s('dosen')) . ' (Pembimbing PKL)<br>Di –<br>&nbsp;&nbsp;&nbsp;&nbsp;Tempat</p><div class="lega"><p>Dengan hormat,</p>'
                . '<p class="in">Sehubungan dengan telah selesainya kegiatan Praktek Kerja Lapangan (PKL) oleh Mahasiswa/i, maka kami mengundang Bapak/Ibu untuk menguji dalam seminar hasil PKL.</p>'
                . identitas(['Hari/ tanggal' => titik($semTgl), 'Waktu' => titik($jam), 'Tempat' => titik($a['sem_tempat']), 'Penyaji' => e($a['nama'])], 110)
                . '<p class="in">Sebagai bahan untuk menguji, mahasiswa yang bersangkutan akan menyerahkan 1 (satu) eksemplar laporan hasil PKL yang akan diseminarkan, maksimal 2 hari sebelum pelaksanaan seminar.</p><p class="in">Atas perhatian dan kerjasamanya, kami ucapkan terima kasih.</p></div>'
                . ttdBlok([null, ['Ketua Jurusan', $s('kajur'), $nik('NIK.', $s('kajur_nip'))]]);
        case 'hadir-penguji':
            $h = '<h1><u>DAFTAR HADIR PENGUJI DAN PEMBIMBING</u></h1><div class="lega">' . identitas(['Acara' => 'Seminar Hasil Praktek Kerja Lapangan', 'Hari/Tanggal' => e($semTgl), 'Tempat' => e($a['sem_tempat']), 'Waktu' => e($jam), 'Nama/NIM' => e($a['nama'] . ' / ' . $a['nim'])], 110) . '</div><table class="t"><thead><tr><th width="34">No.</th><th>NAMA</th><th width="130">NIK</th><th width="90">TTD</th><th width="100">Keterangan</th></tr></thead><tbody>';
            foreach ([[$s('dosen'), $s('dosen_nik'), 'Pembimbing'], [$a['penguji1'], $a['penguji1_nik'], 'Penguji 1'], [$a['penguji2'], $a['penguji2_nik'], 'Penguji 2']] as $i => $x) $h .= '<tr class="tinggi"><td class="c">' . ($i + 1) . '.</td><td>' . e($x[0]) . '</td><td>' . e($x[1]) . '</td><td></td><td>' . $x[2] . '</td></tr>';
            return $h . '</tbody></table>' . ttdBlok([null, ['Mengetahui,<br>Pembimbing', $s('dosen')]]);
        case 'hadir-peserta':
            $h = '<h1><u>DAFTAR KEHADIRAN PESERTA SEMINAR PKL</u></h1>' . identitas(['Acara' => 'Seminar Hasil Praktek Kerja Lapangan', 'Hari/Tanggal' => e($semTgl), 'Tempat' => e($a['sem_tempat'])], 130) . '<table class="t"><thead><tr><th width="34">No.</th><th>NAMA</th><th width="150">NIM</th><th width="120">TANDA TANGAN</th></tr></thead><tbody>';
            for ($i = 1; $i <= 15; $i++) $h .= "<tr class=\"sedang\"><td class=\"c\">$i</td><td></td><td></td><td></td></tr>";
            return $h . '</tbody></table>' . ttdBlok([null, ['Mengetahui,<br>Pembimbing', $s('dosen'), 'NIP. ' . e($s('dosen_nik'))]]);
        case 'nilai-pembimbing': case 'nilai-penguji':
            $p = $b === 'nilai-pembimbing'; $u = $p ? ['Penguasaan teori' => 20, 'Kemampuan analisis dan pemecahan masalah' => 25, 'Keaktifan Bimbingan' => 15, 'Kemampuan Penulisan Laporan' => 20, 'Sikap / Etika' => 20] : ['Penyajian presentasi' => 10, 'Pemahaman materi' => 15, 'Hasil yang dicapai' => 40, 'Objektifitas menanggapi pertanyaan' => 20, 'Penulisan laporan' => 15];
            $h = '<h1><u>LEMBAR PENILAIAN ' . ($p ? 'PEMBIMBING' : 'PENGUJI') . '<br>SEMINAR PRAKTEK KERJA LAPANGAN</u></h1><p>Identitas mahasiswa</p>' . identitas($mhs + ['Judul Laporan' => $jdl, 'Penilaian' => ''], 110) . '<table class="t"><thead><tr><th>Komponen</th><th width="70">Bobot</th><th width="80">Nilai</th><th width="100">Bobot x Nilai</th></tr></thead><tbody>';
            foreach ($u as $k => $v) $h .= "<tr class=\"sedang\"><td>$k</td><td class=\"c\">$v%</td><td></td><td></td></tr>";
            return $h . '<tr class="sedang"><td class="c">Total</td><td class="c">100%</td><td></td><td></td></tr><tr class="sedang"><td class="c">Nilai Akhir</td><td colspan="3"></td></tr></tbody></table><p>Ket : Range Nilai 0 - 100</p>' . ttdBlok([null, ["Pelaihari, $semTanpa<br>" . ($p ? 'Pembimbing,' : 'Penguji I / II,'), $p ? $s('dosen') : '', 'NIK. ' . ($p ? e($s('dosen_nik')) : '')]]);
        case 'rekap':
            $h = '<h1><u>LEMBAR REKAPITULASI NILAI PRAKTEK KERJA LAPANGAN</u></h1>' . identitas($mhs + ['Judul Laporan' => $jdl], 110) . '<table class="t rapat"><thead><tr><th rowspan="2" width="28">No.</th><th colspan="4">Tim Penguji</th><th rowspan="2" width="68">Nilai PKL di Perguruan Tinggi</th><th rowspan="2" width="72">Nilai akhir PKL di Perguruan Tinggi (50%)</th><th rowspan="2" width="76">Nilai PKL di Perusahaan/ Institusi (50%)</th><th rowspan="2" width="48">Nilai Akhir</th><th rowspan="2" width="60">Nilai Mutu</th></tr><tr><th>Nama</th><th width="74">Jabatan</th><th width="42">Nilai</th><th width="46">Bobot</th></tr></thead><tbody>';
            foreach ([[$s('dosen'), 'Pembimbing', 30], [$a['penguji1'], 'Penguji 1', 10], [$a['penguji2'], 'Penguji 2', 10]] as $i => $x) $h .= '<tr class="sedang"><td class="c"><b>' . ($i + 1) . '.</b></td><td>' . e($x[0]) . "</td><td class=\"c\"><b>$x[1]</b></td><td></td><td class=\"c\"><b>$x[2]%</b></td><td></td>" . ($i ? '' : '<td rowspan="4"></td><td rowspan="4"></td><td rowspan="4"></td><td rowspan="4" class="c"><b>A/B+/B/ C+/C/D+/D</b></td>') . '</tr>';
            return $h . '<tr class="sedang"><td colspan="5" class="c"><b>Total</b></td><td></td></tr></tbody></table>' . ttdBlok([['Penanggung jawab<br>Ketua Jurusan', $s('kajur'), $nik('NIK.', $s('kajur_nip'))], ["Pelaihari, $semTanpa<br>Pembimbing,", $s('dosen'), $nik('NIK.', $s('dosen_nik'))]]);
        case 'berita-acara':
            return '<h1><u>BERITA ACARA</u></h1><div class="lega"><p>Telah dilaksanakan seminar Praktek Kerja Lapangan bagi mahasiswa berikut:</p>' . identitas($mhs + ['Judul Laporan' => $jdl], 110)
                . '<p>Pada hari ' . ($a['sem_tgl'] ? tgl($a['sem_tgl'], 'hari') . ', tanggal ' . $semTanpa : '...................., tanggal ..............................') . ' dari jam ' . titik(str_replace(':', '.', $a['sem_jam']), 14) . ' hingga jam ' . titik(str_replace(':', '.', $a['sem_selesai']), 14) . ' WITA.</p><p>Berdasarkan hasil rapat hari ini, yang bersangkutan (beri tanda: &radic;)</p>'
                . '<p>&nbsp;&nbsp;&#9633; Dinyatakan tidak lulus/mengulang seminar Praktek Kerja Lapangan dengan nilai <i>(huruf)</i> ................<br>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<i>(Mahasiswa dinyatakan lulus dengan nilai sekurang-kurangnya C)</i></p><p>&nbsp;&nbsp;&#9633; Dinyatakan lulus seminar Praktek Kerja Lapangan dengan nilai <i>(huruf)</i> ................</p></div><p align="right">Pelaihari, ' . $semTanpa . '</p>'
                . ttdBlok([['Penanggung Jawab,<br>Ketua Jurusan', $s('kajur'), $nik('NIK', $s('kajur_nip'))], ['<br>Pembimbing', $s('dosen'), $nik('NIK', $s('dosen_nik'))]]);
        case 'pengesahan':
            return '<h1>LEMBAR PENGESAHAN</h1><p align="center">' . $jdl . '</p><p align="center">Disusun Oleh :</p><p align="center">' . e($a['nama']) . '<br>NIM ' . e($a['nim']) . '</p><p align="center">Laporan ini telah diseminarkan dan disetujui pada ' . $semTanpa . '</p><p align="center">Disetujui Oleh :</p><div class="tengah">'
                . ttdBlok([['Dosen Pembimbing', $s('dosen'), $nik('NIP', $s('dosen_nik'))], ['Pembimbing Lapangan', $s('lapangan'), $nik('NRP', $s('lapangan_nrp'))]])
                . ttdBlok($a['penguji2'] ? [['Dosen Penguji I', $a['penguji1'], $nik('NIP', $a['penguji1_nik'])], ['Dosen Penguji II', $a['penguji2'], $nik('NIP', $a['penguji2_nik'])]] : [['Dosen Penguji', $a['penguji1'], $nik('NIP', $a['penguji1_nik'])]])
                . ttdBlok([['Mengetahui,<br>Koordinator Program Studi<br>Teknologi Informasi', $s('koordinator'), $nik('NIP', $s('koordinator_nip'))]]) . '</div>';
        case 'keaslian':
            return '<h1>PERNYATAAN KEASLIAN<br>LAPORAN PKL</h1><div class="lega"><p class="in">Dengan ini Saya menyatakan bahwa isi sebagian maupun keseluruhan Laporan PKL Saya dengan Judul &ldquo;' . $jdl . '&rdquo; adalah benar-benar hasil karya intelektual mandiri dan bukan merupakan karya pihak lain yang Saya akui sebagai karya sendiri. Semua referensi yang dikutip, rujukan dan data Perusahaan/Instansi tempat PKL yang didapat telah ditulis pada daftar pustaka dan atas izin pihak Perusahaan/Instansi tempat PKL. Apabila pernyataan ini tidak benar, Saya bersedia menerima sanksi sesuai peraturan yang berlaku.</p></div>'
                . ttdBlok([null, ["Pelaihari, .................... $th<br><br><i>Materai &amp; tanda tangan</i>", $a['nama'], e($a['nim'])]]);
        case 'nilai-dosen':
            $h = kop() . '<h1>PENILAIAN PRAKTEK KERJA LAPANGAN<br><span class="n">(DIISI OLEH DOSEN PENGUJI)</span></h1>' . identitas(['Nama Mahasiswa' => e($a['nama']), 'NIM' => e($a['nim']), 'Program Studi' => 'D-3 Teknologi Informasi', 'Tempat PKL' => e($s('tempat')), 'Waktu/Lama PKL' => e($s('periode'))], 130) . '<table class="t"><thead><tr><th rowspan="2" width="28">No</th><th rowspan="2">Unsur Yang Dinilai</th><th rowspan="2" width="54">Bobot</th><th rowspan="2" width="54">Skor</th><th width="90">Nilai Angka</th><th rowspan="2" width="78">Nilai Huruf</th></tr><tr><th>Bobot x Skor</th></tr></thead><tbody>';
            $n = 1; foreach (['Penyajian presentasi' => 10, 'Pemahaman materi' => 15, 'Hasil yang dicapai' => 40, 'Objektifitas menanggapi pertanyaan' => 20, 'Penulisan laporan' => 15] as $k => $v) $h .= '<tr><td class="c">' . $n++ . "</td><td>$k</td><td class=\"c\">$v%</td><td></td><td></td><td></td></tr>";
            return $h . '<tr><td colspan="2" class="c"><b>TOTAL</b></td><td class="c">100%</td><td></td><td></td><td></td></tr></tbody></table><table class="id kecil"><tr><td>&nbsp;</td><td width="240">' . SKALA . '</td></tr></table>' . ttdBlok([['<br>Koordinator PKL,', ''], ["Pelaihari, $semTanpa<br>Dosen Penguji,", $a['penguji1']]]);
        case 'revisi':
            $r = semua('SELECT * FROM revisi WHERE anggota=? ORDER BY tgl,id', [$a['id']]); $h = kop() . '<h1>LEMBAR REVISI</h1>' . identitas(['Nama' => e($a['nama']), 'NIM' => e($a['nim']), 'Judul Proyek PKL' => $jdl], 130) . '<table class="t"><thead><tr><th width="28">No</th><th width="110">Hari/Tanggal</th><th>Materi yang Direvisi</th><th width="110">Tanda Tangan</th></tr></thead><tbody>';
            foreach ($r as $i => $x) $h .= '<tr class="tinggi"><td class="c">' . ($i + 1) . '</td><td>' . tgl($x['tgl'], 'kampus') . '</td><td>' . nl2br(e($x['materi'])) . '</td><td></td></tr>';
            return $h . barisKosong(5 - count($r), 4) . '</tbody></table>' . ttdBlok([null, ['Pembimbing', $s('dosen'), $nik('NIP', $s('dosen_nik'))]]);
    }
    throw new Galat('Berkas tidak dikenal.');
}
function gayaBerkas(): string {
    return 'body{font-family:"Times New Roman",Times,serif;font-size:11pt;line-height:1.25;color:#000;background:#fff;margin:0}h1{font-size:12pt;text-align:center;margin:10pt 0 12pt;font-weight:bold}h1 .n{font-weight:normal}p{margin:0 0 6pt}.kop{text-align:center;margin:0 0 6pt}.kop img{width:100%;height:auto}table{border-collapse:collapse;width:100%}.id{margin:0 0 10pt}.id td{padding:1pt 3pt 1pt 0;vertical-align:top}.t{margin:0 0 6pt}.t th,.t td{border:.6pt solid #000;padding:4pt 5pt;vertical-align:middle;font-size:10pt}.t th{text-align:center;font-weight:bold}.t.rapat td,.t.rapat th{padding:2pt 4pt}.rapat th{background:#ddd}.c{text-align:center}.tinggi td{height:34pt}.sedang td{height:21pt}.akhir td{border-bottom:1.4pt solid #000}.bln td{background:#eee;text-align:center}.tt{margin-top:18pt;page-break-inside:avoid}.tt td{padding:0 6pt;vertical-align:top}.tengah .tt td{text-align:center}.tengah .tt{margin-top:10pt}.lega p,.lega td{line-height:1.7}.in{text-indent:28pt;text-align:justify}.kecil{font-size:8.5pt}.skala td{border:.6pt solid #000;padding:4pt 6pt;font-size:9pt}tr{page-break-inside:avoid}';
}
/** Halaman A4 mandiri untuk pratinjau dan cetak. */
function halamanCetak(string $b, array $a, string $bulan): string {
    return '<!doctype html><html lang="id"><head><meta charset="utf-8"><title>' . e(judulBerkas($b) . ' - ' . ($b === 'satpam' ? 'Tim PKL' : $a['nama'])) . '</title><style>' . gayaBerkas()
        . '@page{size:A4' . ($b === 'rekap' ? ' landscape' : '') . ';margin:18mm 18mm 16mm}@media screen{html{background:#fff}body{width:' . ($b === 'rekap' ? '261mm' : '174mm') . ';padding:18mm;box-sizing:content-box}}@media print{*{-webkit-print-color-adjust:exact;print-color-adjust:exact}thead{display:table-header-group}}</style></head><body>' . berkas($b, $a, $bulan) . '</body></html>';
}
/** Word: MHTML supaya kop dan tanda tangan ikut tersimpan di dalam satu berkas .doc. */
function kirimWord(string $b, array $a, string $bulan): void {
    $h = berkas($b, $a, $bulan); $g = [];
    $h = preg_replace_callback('~src="(/(?:aset|ttd)/[^"?]+)"~', function ($m) use (&$g) { $g[$m[1]] = 'file:///C:/pkl' . $m[1]; return 'src="' . $g[$m[1]] . '"'; }, $h);
    $k = $b === 'rekap' ? 'size:841.9pt 595.3pt;mso-page-orientation:landscape' : 'size:595.3pt 841.9pt';
    $h = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]--><style>@page S{' . $k . ';margin:51pt 51pt 45pt}div.S{page:S}' . gayaBerkas() . '</style></head><body><div class="S">' . $h . '</div></body></html>';
    $x = "=_pkl_" . bin2hex(random_bytes(6));
    $o = "MIME-Version: 1.0\r\nContent-Type: multipart/related; boundary=\"$x\"; type=\"text/html\"\r\n\r\n--$x\r\nContent-Location: file:///C:/pkl/berkas.htm\r\nContent-Transfer-Encoding: base64\r\nContent-Type: text/html; charset=\"utf-8\"\r\n\r\n" . chunk_split(base64_encode($h));
    foreach ($g as $f => $l) { $p = str_starts_with($f, '/ttd/') ? DATA . $f : AKAR . "/public$f"; if (is_file($p)) $o .= "--$x\r\nContent-Location: $l\r\nContent-Transfer-Encoding: base64\r\nContent-Type: image/png\r\n\r\n" . chunk_split(base64_encode(file_get_contents($p))); }
    header('Content-Type: application/msword'); header('Content-Disposition: attachment; filename="' . $b . '-' . ($b === 'satpam' ? 'tim' : strtolower($a['panggil'])) . '.doc"');
    echo $o . "--$x--";
}
/** Excel absensi satpam, susunan kolomnya sama dengan "ABSENSI PKL DI UT.xlsx", dengan gambar tanda tangan. */
function kirimExcel(string $bulan): void {
    $x = setelan('mulai'); $y = min(setelan('selesai'), date('Y-m-d'));
    if (preg_match('/^\d{4}-\d\d$/', $bulan)) { $x = max($x, "$bulan-01"); $y = min($y, date('Y-m-t', strtotime("$bulan-01"))); }
    $org = semua('SELECT * FROM anggota ORDER BY id'); $ada = []; foreach (semua('SELECT * FROM hadir WHERE tgl BETWEEN ? AND ?', [$x, $y]) as $r) $ada[$r['tgl']][$r['anggota']] = $r;
    $n = 0; $brs = ''; $gab = ['A1:A2', 'B1:B2', 'C1:C2', 'D1:E1', 'F1:F2', 'G1:G2', 'H1:H2', 'I1:I2']; $gbr = ''; $gi = 0;
    $sel = fn(int $k, string $v, int $s) => '<c r="' . chr(65 + $k) . '§" s="' . $s . '" t="inlineStr"><is><t xml:space="preserve">' . htmlspecialchars($v, ENT_XML1 | ENT_QUOTES) . '</t></is></c>';
    $tulis = function (array $v, int $s, int $t = 24, array $lain = []) use (&$n, &$brs, $sel) { $n++; $c = ''; foreach ($v as $k => $z) $c .= is_int($z) ? '<c r="' . chr(65 + $k) . '§" s="' . ($lain[$k] ?? $s) . '"><v>' . $z . '</v></c>' : $sel($k, $z, $lain[$k] ?? $s); $brs .= str_replace('§', (string) $n, "<row r=\"$n\" ht=\"$t\" customHeight=\"1\">$c</row>"); };
    $tulis(['No', 'Nama', 'NIM', 'Waktu', '', 'Hari', 'Tanggal', 'Tanda Tangan', 'Keterangan'], 1); $tulis(['', '', '', 'IN', 'OUT', '', '', '', ''], 1); $bl = '';
    foreach (hariKerja($x, $y, true) as $t) {
        $b = mb_strtoupper(BULAN[(int) substr($t, 5, 2)]); if ($b !== $bl) { $tulis([$bl = $b, '', '', '', '', '', '', '', ''], 2); $gab[] = "A$n:I$n"; }
        foreach ($org as $i => $o) {
            $r = $ada[$t][$o['id']] ?? null; $lb = libur()[$t] ?? '';
            $tulis([$i + 1, $o['nama'], $o['nim'], $r['masuk'] ?? '', $r['keluar'] ?? '', tgl($t, 'hari'), (int) round((strtotime("$t UTC") / 86400) + 25569), '', $r ? ($r['status'] !== 'hadir' ? trim(ucfirst($r['status']) . ' ' . $r['ket']) : $r['ket']) : ($lb ? 'Libur' : '')], 3, 30, [1 => 4, 6 => 5]);
            if ($r && $r['ttd'] && $o['ttd'] && is_file(DATA . '/ttd/' . $o['ttd'])) {
                $gi++; $sz = getimagesize(DATA . '/ttd/' . $o['ttd']); $hh = 330000; $ww = min(1150000, (int) ($hh * $sz[0] / $sz[1])); $hh = (int) ($ww * $sz[1] / $sz[0]);
                $gbr .= '<xdr:oneCellAnchor><xdr:from><xdr:col>7</xdr:col><xdr:colOff>90000</xdr:colOff><xdr:row>' . ($n - 1) . '</xdr:row><xdr:rowOff>25000</xdr:rowOff></xdr:from><xdr:ext cx="' . $ww . '" cy="' . $hh . '"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="' . ($gi + 1) . '" name="ttd' . $gi . '"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId' . $o['id'] . '"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' . $ww . '" cy="' . $hh . '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>';
            }
        }
        $n++;
    }
    $f = tempnam(sys_get_temp_dir(), 'pkl'); $z = new ZipArchive; $z->open($f, ZipArchive::OVERWRITE); $H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'; $R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'; $P = 'http://schemas.openxmlformats.org/package/2006/relationships'; $M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    $z->addFromString('[Content_Types].xml', $H . '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' . ($gi ? '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>' : '') . '</Types>');
    $z->addFromString('_rels/.rels', "$H<Relationships xmlns=\"$P\"><Relationship Id=\"rId1\" Type=\"$R/officeDocument\" Target=\"xl/workbook.xml\"/></Relationships>");
    $z->addFromString('xl/workbook.xml', "$H<workbook xmlns=\"$M\" xmlns:r=\"$R\"><sheets><sheet name=\"Absensi PKL\" sheetId=\"1\" r:id=\"rId1\"/></sheets><definedNames><definedName name=\"_xlnm.Print_Titles\" localSheetId=\"0\">'Absensi PKL'!\$1:\$2</definedName></definedNames></workbook>");
    $z->addFromString('xl/_rels/workbook.xml.rels', "$H<Relationships xmlns=\"$P\"><Relationship Id=\"rId1\" Type=\"$R/worksheet\" Target=\"worksheets/sheet1.xml\"/><Relationship Id=\"rId2\" Type=\"$R/styles\" Target=\"styles.xml\"/></Relationships>");
    $xf = fn(int $fo, int $fi, string $al, int $nf = 0) => "<xf numFmtId=\"$nf\" fontId=\"$fo\" fillId=\"$fi\" borderId=\"1\" xfId=\"0\" applyNumberFormat=\"1\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><alignment horizontal=\"$al\" vertical=\"center\" wrapText=\"1\"/></xf>";
    $z->addFromString('xl/styles.xml', "$H<styleSheet xmlns=\"$M\"><numFmts count=\"1\"><numFmt numFmtId=\"164\" formatCode=\"dd/mm/yyyy\"/></numFmts><fonts count=\"2\"><font><sz val=\"12\"/><name val=\"Times New Roman\"/></font><font><b/><sz val=\"12\"/><name val=\"Times New Roman\"/></font></fonts><fills count=\"3\"><fill><patternFill patternType=\"none\"/></fill><fill><patternFill patternType=\"gray125\"/></fill><fill><patternFill patternType=\"solid\"><fgColor rgb=\"FFFFD966\"/></patternFill></fill></fills><borders count=\"2\"><border/><border><left style=\"thin\"/><right style=\"thin\"/><top style=\"thin\"/><bottom style=\"thin\"/></border></borders><cellStyleXfs count=\"1\"><xf/></cellStyleXfs><cellXfs count=\"6\"><xf xfId=\"0\"/>" . $xf(1, 0, 'center') . $xf(1, 2, 'center') . $xf(0, 0, 'center') . $xf(0, 0, 'left') . $xf(0, 0, 'center', 164) . '</cellXfs></styleSheet>');
    $lb = ''; foreach ([5, 25, 17, 9, 9, 11, 14, 18, 18] as $i => $w) $lb .= '<col min="' . ($i + 1) . '" max="' . ($i + 1) . "\" width=\"$w\" customWidth=\"1\"/>";
    $z->addFromString('xl/worksheets/sheet1.xml', "$H<worksheet xmlns=\"$M\" xmlns:r=\"$R\"><sheetPr><pageSetUpPr fitToPage=\"1\"/></sheetPr><sheetViews><sheetView workbookViewId=\"0\"><pane ySplit=\"2\" topLeftCell=\"A3\" activePane=\"bottomLeft\" state=\"frozen\"/></sheetView></sheetViews><cols>$lb</cols><sheetData>$brs</sheetData><mergeCells count=\"" . count($gab) . '">' . implode('', array_map(fn($g) => "<mergeCell ref=\"$g\"/>", $gab)) . '</mergeCells><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/>' . ($gi ? '<drawing r:id="rId1"/>' : '') . '</worksheet>');
    if ($gi) {
        $z->addFromString('xl/worksheets/_rels/sheet1.xml.rels', "$H<Relationships xmlns=\"$P\"><Relationship Id=\"rId1\" Type=\"$R/drawing\" Target=\"../drawings/drawing1.xml\"/></Relationships>");
        $z->addFromString('xl/drawings/drawing1.xml', "$H<xdr:wsDr xmlns:xdr=\"http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing\" xmlns:a=\"http://schemas.openxmlformats.org/drawingml/2006/main\" xmlns:r=\"$R\">$gbr</xdr:wsDr>"); $rl = '';
        foreach ($org as $o) if ($o['ttd'] && is_file($q = DATA . '/ttd/' . $o['ttd'])) { $z->addFile($q, "xl/media/ttd{$o['id']}.png"); $rl .= "<Relationship Id=\"rId{$o['id']}\" Type=\"$R/image\" Target=\"../media/ttd{$o['id']}.png\"/>"; }
        $z->addFromString('xl/drawings/_rels/drawing1.xml.rels', "$H<Relationships xmlns=\"$P\">$rl</Relationships>");
    }
    $z->close(); header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); header('Content-Disposition: attachment; filename="Absensi PKL UT' . ($bulan ? " $bulan" : '') . '.xlsx"'); header('Content-Length: ' . filesize($f)); readfile($f); unlink($f);
}
