# PKL UT Satui

Aplikasi absensi, logbook, galeri, catatan, berkas kampus, dan asisten AI untuk tim PKL. PHP 8.3, SQLite, dan JavaScript biasa. Tidak perlu npm atau composer.

## Menjalankan di laptop

1. Pasang [Laragon](https://laragon.org) atau PHP 8.3 (aktifkan `pdo_sqlite`, `gd`, `mbstring`, `curl`).
2. `git clone https://github.com/found-id/pkleasysistem.git`
3. Klik dua kali `Buka PKL UT.vbs`, atau jalankan `php -S localhost:8123 -t public public/index.php`.
4. Buka http://localhost:8123. Data contoh dibuat otomatis, PIN semuanya `123456`.

Data di laptopmu terpisah dari situs asli, jadi bebas dicoba.

## Mengubah tampilan

| Mau mengubah | Buka |
| --- | --- |
| Halaman depan (umum) | `app/halaman/depan.php`, `public/aset/css/depan.css` |
| Halaman di dalam aplikasi | `app/halaman/<nama>.php` dan `public/aset/js/` |
| Warna, huruf, ukuran dasar | `public/aset/css/app.css` |
| Tampilan per fitur | `public/aset/css/fitur.css` |

Simpan, lalu muat ulang browser. Cek juga di ukuran HP (F12, lalu Ctrl+Shift+M).

## Mengirim perubahan

```bash
git pull
git add .
git commit -m "Ganti warna tombol di beranda"
git push
```

Setelah itu pemilik VPS mengklik `Perbarui VPS.bat`. Kalau kodenya rusak, situs otomatis tetap memakai versi lama. `Perbarui VPS.bat kembali` membalikkan pembaruan terakhir.

## Jangan dimasukkan ke repo

Repo ini publik. Folder `data/` (database, foto, tanda tangan, PIN, kunci AI) sudah diabaikan git. Jangan menulis kunci atau data pribadi di dalam kode.
