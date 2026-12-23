# PKL UT Satui

Aplikasi absensi, logbook, galeri, catatan, berkas kampus, dan asisten AI untuk tim PKL (4 orang). PHP 8.3 tanpa framework, SQLite, JavaScript modul tanpa build. Berjalan di `pkl.foundid.cv` di VPS kecil, jadi jaga tetap ringan.

## Menjalankan
- Klik `Buka PKL UT.vbs`, atau `php -S localhost:8123 -t public public/index.php`.
- `Buka di HP.bat` membuka akses lewat WiFi yang sama (port 8130).
- Data ada di `data/` (tidak masuk git). Saat menguji, salin dulu lalu pakai `PKL_DATA=/folder/salinan`. Jangan menguji pada data asli.
- Gunakan `PKL_GEMINI_URL` dengan garis miring terakhir dan `GEMINI_API_KEY` tiruan untuk uji lokal. Arahkan `PKL_DENYUT` ke salinan juga.
- Migrasi 3 menambah jadwal, chat, laporan, proyek AI dan video. Aksi ada di `app/tim.php` dan `app/video.php`. Muat `aksi.php` sekali karena sudah memuat `video.php`.
- Jalankan `php alat/detak.php` dan `php alat/kerja-video.php` tiap menit. Jalankan `php alat/detak.php --alarm` sebagai layanan tetap untuk timer pendek. Pekerja video membutuhkan ffmpeg dan ffprobe berdampingan. Gunakan `PKL_FFMPEG` untuk jalur khusus.
- `inti.js` membaca versi tabel dari `/denyut` saat tab terlihat. Modul baru memakai `pantau()` untuk memperbarui data dan `sebelumPergi()` untuk menuntaskan penyimpanan.
- Halaman baru memakai `agenda.js`, `tim.js`, dan `lainnya.js`. Media chat memakai `tim=1` sampai disimpan ke galeri. Jangan menyertakan data sambungan bot di HTML atau cadangan unduhan.
- Sebelum pemasangan, minta izin pemilik dan baca `/root/AGENTS.md` di server.

## Peta
- `public/index.php` rute. `app/inti.php` database, sesi, tanggal. `app/aksi.php` semua aksi, dipakai web dan alat AI. `app/ai.php` Gemini. `app/dokumen.php` berkas kampus, Word, Excel. `app/benih.php` skema dan data awal.
- `app/halaman/*.php` isi halaman; `rangka.php` kerangkanya; `depan.php` halaman umum.
- `public/aset/js/inti.js` komponen (lembar, menu, kalender, pindah halaman). Tiap halaman punya modul sendiri.
- `css/app.css` dasar, `css/fitur.css` per fitur, `css/depan.css` halaman umum.
- `alat/editor/` sumber editor catatan. Hasil jadinya `public/aset/js/editor.js`: `npx esbuild editor.js --bundle --minify --format=esm --target=es2022 --alias:@codemirror/lang-html=./tanpa-html.js`.

## Logbook dokumen
`js/dokumen.js` adalah tampilan A4 yang bisa diketik (Kehadiran, Bimbingan, Seminar, Revisi). Bentuknya (rentang, kolom, huruf) disimpan per anggota di setelan `dok_<id>` dan dibaca `dokAtur()`, jadi cetak dan Word ikut sama. Simpan otomatis berulang digabung jadi satu log oleh `catat()`.

## Aturan
- Gaya: minimal, sedikit garis, gelap sebagai bawaan. Neo-brutalism hanya di halaman depan.
- HP diutamakan: teks tombol tidak boleh pecah dua baris, tidak ada elemen bawaan browser (tanggal, pilihan, sorot biru).
- Paraf, nilai, dan tanda tangan pembimbing atau penguji selalu dikosongkan. Tanda tangan anggota hanya ikut di barisnya sendiri, kecuali ia mengizinkan tim.
- Halaman umum tidak menampilkan NIM. Kegiatan yang menyangkut keamanan atau login disembunyikan dari umum.
- AI memakai Flash Lite, diulang otomatis sampai 3 kali saat server sibuk.

## Halaman depan dan panel bersama
`/situs` (semua anggota boleh) mengatur bagian yang tampil, isi per bagian, tulisan pembuka, dan profil tim. Disimpan di setelan `publik`, dibaca `publik()`. Bagian baru: tambah di `BAGIAN` (inti.php), `depan.php`, dan `situs.js`.

## Memori AI
- `keadaan()` menghitung kebiasaan dan kekurangan langsung dari data, tanpa AI.
- `belajar()` dipanggil browser 6 detik setelah percakapan: tiap 3 pesan baru dipelajari jadi fakta (`serap`), memori AI di atas 40 digabung jadi 20 (`padatkan`, yang lama disimpan 30 hari), percakapan panjang diringkas (`padatkanObrolan`). Memori yang ditulis pengguna tidak pernah diubah otomatis.

## Database
Perubahan bentuk tabel masuk ke `migrasi()` di inti.php sebagai langkah baru (`user_version`), karena data di VPS sudah terisi.

## VPS
- `pkl.foundid.cv`, `ssh mygeminiku`, `/srv/projects/pkl/{app,data,cadangan,tmp}`. `app` adalah klon repo ini, `data` adalah data asli dan **satu-satunya data utama**. Data di laptop hanya untuk mencoba.
- Memperbarui: push ke `main`, lalu klik `Perbarui VPS.bat` (menjalankan `pkl-update`; `pkl-update kembali` untuk membatalkan). Database dicadangkan dulu setiap kali.
- Susunan server ada di `alat/pasang/`. Kalau berkas itu berubah, pasang manual; `pkl-update` tidak menyentuhnya.

## Repo publik
Nama lengkap, NIM, logbook, dan kunci tidak boleh masuk kode. Data awal asli ada di `data/benih.json`; repo hanya berisi `app/contoh.json`.
