// Unggah foto: dikompres di browser (WebP, sisi terpanjang 2048) sebelum dikirim, jadi server dan kuota tetap ringan.
// Yang tidak sanggup dibuka browser (HEIC iPhone, TIFF, foto raksasa) dikirim apa adanya dan diubah di server.
import { ambilBerkas, $, el, ikon, esc, api, pesan, lembar, saklar, pergi, segarkan, halaman, APP, simpanan, tunggu, sentuh } from "./inti.js";
export const besar = (n) => (n > 1073741824 ? (n / 1073741824).toFixed(1).replace(".", ",") + " GB" : n > 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");
/** Tanggal pengambilan dari EXIF; hanya membaca bagian awal berkas. */
async function tanggalFoto(f) {
  try {
    const v = new DataView(await f.slice(0, 262144).arrayBuffer()); if (v.getUint16(0) !== 0xffd8) return 0;
    for (let p = 2; p < v.byteLength - 12;) { const m = v.getUint16(p), n = v.getUint16(p + 2); if (m === 0xffe1 && v.getUint32(p + 4) === 0x45786966) { const t = p + 10, le = v.getUint16(t) === 0x4949, u2 = (o) => v.getUint16(t + o, le), u4 = (o) => v.getUint32(t + o, le); const cari = (d, tag) => { for (let i = 0, c = u2(d); i < c; i++) if (u2(d + 2 + i * 12) === tag) return d + 2 + i * 12; return 0; }; const x = cari(u4(4), 0x8769), e = x && cari(u4(x + 8), 0x9003); if (!e) return 0; let s = ""; for (let i = 0, o = u4(e + 8); i < 19; i++) s += String.fromCharCode(v.getUint8(t + o + i)); const r = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(s); return r ? Math.floor(new Date(+r[1], r[2] - 1, +r[3], +r[4], +r[5], +r[6]) / 1000) : 0; } if ((m & 0xff00) !== 0xff00 || m === 0xffda) return 0; p += 2 + n; }
  } catch {} return 0;
}
const keBlob = async (c, q) => { const jadi = (t) => new Promise((r) => c.toBlob(r, t, q)), b = await jadi("image/webp"); if (b?.type === "image/webp") return b; const j = await jadi("image/jpeg"); if (!j) throw new Error("kanvas"); return j; };
function lukis(s, w, h, sw, sh) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); if (!g) throw new Error("kanvas"); g.imageSmoothingQuality = "high"; g.drawImage(s, 0, 0, sw, sh, 0, 0, w, h); return c; }
/** Memori kanvas di iPhone terbatas dan tidak langsung dilepas, jadi dikosongkan sendiri. */
const bersih = (...x) => x.forEach((c) => { if (c?.close) c.close(); else if (c) c.width = c.height = 0; });
async function buka(b) {
  try { const x = await createImageBitmap(b); if (x.width) return [x, x.width, x.height]; } catch {}
  const u = URL.createObjectURL(b), i = new Image(); try { i.src = u; await i.decode(); if (!i.naturalWidth) throw 0; return [i, i.naturalWidth, i.naturalHeight]; } finally { setTimeout(() => URL.revokeObjectURL(u), 4000); }
}
/** Baca isi berkas dulu. Foto dari Google Foto atau iCloud kadang baru diunduh saat dibaca, jadi dicoba beberapa kali. */
async function baca(f) {
  for (let i = 0; ; i++) try { const b = await f.arrayBuffer(); if (!b.byteLength) throw 0; return new Blob([b], { type: f.type }); }
  catch { if (i === 3) throw new Error(`"${f.name}" tidak bisa dibuka. Kalau masih di awan, unduh dulu ke HP`); await tunggu([300, 900, 2000][i]); }
}
function kecilkan([b, W, H], sisi) {
  const s = Math.min(1, sisi / Math.max(W, H)), w = Math.max(1, Math.round(W * s)), h = Math.max(1, Math.round(H * s)); let k = b, kw = W, kh = H;
  // Perkecil bertahap supaya detail halus tetap tajam. Langkah pertama langsung ke ukuran aman untuk HP.
  while (kw / 2 > w * 1.2) { const n = lukis(k, Math.round(kw / 2), Math.round(kh / 2), kw, kh); bersih(k); k = n; kw = k.width; kh = k.height; }
  const c = lukis(k, w, h, kw, kh); bersih(k); return c;
}
export async function kompres(f) {
  const c = kecilkan(await buka(f), 2048), { width: w, height: h } = c; let q = 0.84, x = await keBlob(c, q); for (; x.size > 900000 && q > 0.7; ) x = await keBlob(c, (q -= 0.06));
  const t = Math.min(1, 520 / Math.min(w, h)), c2 = lukis(c, Math.round(w * t) || 1, Math.round(h * t) || 1, w, h), kecil = await keBlob(c2, 0.78);
  const c3 = lukis(c2, 1, 1, c2.width, c2.height), p = c3.getContext("2d").getImageData(0, 0, 1, 1).data, warna = "#" + [p[0], p[1], p[2]].map((n) => n.toString(16).padStart(2, "0")).join(""); bersih(c, c2, c3);
  return { blob: x, kecil, warna };
}
/** Kirim dengan percobaan ulang saat sinyal putus atau server sibuk. */
async function kirim(n, buat, sinyal, maks = 3) {
  for (let i = 0; ; i++) { const a = new AbortController(), t = setTimeout(() => a.abort(), 150000), henti = () => a.abort(); sinyal?.addEventListener("abort", henti); try { if (sinyal?.aborted) a.abort(); return await api(n, buat(), { signal: a.signal }); }
    catch (e) { if (sinyal?.aborted) throw e; const ulang = e.jaringan || e.name === "AbortError" || e.kode >= 500 || e.kode === 408 || e.kode === 429; if (!ulang || i >= maks) throw e.name === "AbortError" ? new Error("Sinyalnya terlalu lambat. Coba lagi") : e; if (!navigator.onLine) await Promise.race([new Promise((r) => addEventListener("online", r, { once: true })), tunggu(20000)]); await tunggu([700, 2000, 5000][i] || 8000); }
    finally { clearTimeout(t); sinyal?.removeEventListener("abort", henti); } }
}
const acak = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, "0")).join("");
export async function kirimFoto(f, o = {}) {
  const b = await baca(f), t = await tanggalFoto(b); let k = null; try { k = await kompres(b); } catch {}
  if (!k && b.size > 40 * 1048576) throw new Error(`"${f.name}" terlalu besar, maksimal 40 MB`);
  f.kunci ||= acak(); const isi = { warna: k?.warna || "", asli: f.size || b.size, diambil: t || Math.floor((f.lastModified || Date.now()) / 1000), kategori: o.kategori || "Kegiatan", album: o.album || "", publik: o.publik ? 1 : "", tim: o.tim ? 1 : "", kunci: f.kunci };
  return (await kirim("foto.unggah", () => { const d = new FormData(); d.append("foto", k ? k.blob : b, "f"); if (k) d.append("kecil", k.kecil, "k"); for (const [x, y] of Object.entries(isi)) d.append(x, y); return d; }, o.sinyal)).foto;
}
// ---------- video: dikirim per potong 4 MB, bisa dilanjutkan, lalu dikompres server di latar belakang ----------
export const videokah = (f) => f.type.startsWith("video/") || /\.(mp4|m4v|mov|qt|webm|mkv|3gpp?|3g2|avi|m?ts)$/i.test(f.name);
export const lama = (d) => { d = Math.round(d || 0); const j = Math.floor(d / 3600), m = Math.floor((d % 3600) / 60), s = String(d % 60).padStart(2, "0"); return j ? `${j}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`; };
const VMAKS = 4 * 1024 ** 3, batasi = (p, ms) => Promise.race([p, tunggu(ms).then(() => { throw 0; })]);
/** Durasi, ukuran, dan gambar sampul. Kalau browser tidak bisa membuka videonya, server yang mengurus. */
async function intipVideo(f) {
  const v = document.createElement("video"), u = URL.createObjectURL(f), acara = (n) => new Promise((r, x) => { v.addEventListener(n, r, { once: true }); v.addEventListener("error", x, { once: true }); }), h = {};
  v.muted = v.playsInline = true; v.preload = "auto";
  try {
    const siap = acara("loadedmetadata"); v.src = u; v.load(); await batasi(siap, 9000); if (isFinite(v.duration)) h.durasi = v.duration; h.w = v.videoWidth; h.h = v.videoHeight;
    if (h.w) { const p = acara("seeked"); v.currentTime = Math.min(1, (h.durasi || 1) / 3); await batasi(p, 7000); await tunggu(60); const s = Math.min(1, 520 / Math.min(h.w, h.h)), c = lukis(v, Math.round(h.w * s) || 1, Math.round(h.h * s) || 1, h.w, h.h), t = lukis(c, 1, 1, c.width, c.height), p1 = t.getContext("2d").getImageData(0, 0, 1, 1).data; h.kecil = await keBlob(c, 0.78); h.warna = "#" + [p1[0], p1[1], p1[2]].map((n) => n.toString(16).padStart(2, "0")).join(""); bersih(c, t); }
  } catch {} finally { v.removeAttribute("src"); v.load(); URL.revokeObjectURL(u); } return h;
}
const sidik = async (t) => { let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = (Math.imul(a, 33) ^ c) >>> 0; b = (Math.imul(b, 31) + c) >>> 0; } return "v" + a.toString(36).padStart(7, "0") + b.toString(36).padStart(7, "0"); };
export async function kirimVideo(f, o = {}) {
  if (f.size > VMAKS) throw new Error("Videonya terlalu besar, maksimal 4 GB"); const i = await intipVideo(f); if (i.durasi > 1800) throw new Error("Videonya lebih dari 30 menit. Potong dulu ya");
  // Kunci dibuat dari berkasnya sendiri, jadi memilih video yang sama setelah halaman tertutup akan melanjutkan yang tadi.
  const kunci = await sidik(`${f.name}|${f.size}|${f.lastModified}`), info = { nama: f.name, ukuran: f.size, durasi: i.durasi || 0, w: i.w || 0, h: i.h || 0, kunci, tim: o.tim ? 1 : 0, diambil: Math.floor((f.lastModified || Date.now()) / 1000), kategori: o.kategori || "Kegiatan", album: o.album || 0, publik: o.publik ? 1 : 0 };
  const m = await kirim("video.mulai", () => info, o.sinyal); if (m.foto) return m.foto; let p = m.sudah; o.maju?.(p / f.size);
  for (let putar = 0; putar < 4; putar++) {
    while (p < f.size) {
      const a = p, b = f.slice(a, a + m.potong), r = await kirim("video.potong", () => { const d = new FormData(); d.append("id", m.id); d.append("mulai", a); d.append("potong", b, "p"); return d; }, o.sinyal, 9);
      if (r.sudah === a) throw new Error("Unggahan video terhenti. Coba lagi"); p = r.sudah; o.maju?.(p / f.size);
    }
    const r = await kirim("video.selesai", () => { const d = new FormData(); d.append("id", m.id); d.append("kunci", kunci); d.append("tim", o.tim ? 1 : ""); d.append("warna", i.warna || ""); if (i.kecil) d.append("kecil", i.kecil, "k"); return d; }, o.sinyal, 6); if (r.foto) return r.foto; p = r.sudah;
  }
  throw new Error("Videonya belum terkirim utuh. Coba lagi");
}
/** Unggah satu gambar atau video, dipakai chat tim. tim=1 berarti tidak muncul di galeri. */
export async function unggahMedia(f, o = {}) { const x = { tim: 1, ...o }; if (videokah(f)) return kirimVideo(f, x); const r = await kirimFoto(f, x); x.maju?.(1); return r; }
/** Gambar untuk dilampirkan ke AI: JPEG kecil dalam bentuk data URL. */
export async function untukAi(f) {
  const b = await baca(f); try { const c = kecilkan(await buka(b), 1280), l = document.createElement("canvas"); l.width = c.width; l.height = c.height; const g = l.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, l.width, l.height); g.drawImage(c, 0, 0); const u = l.toDataURL("image/jpeg", 0.82); bersih(c, l); return u; }
  catch { return (await kirim("gambar.ubah", () => { const d = new FormData(); d.append("foto", b, "f"); return d; })).gambar; }
}
// Di HP cukup image/* supaya pemilih fotonya yang rapi, dan iPhone mengubah HEIC sendiri. {kamera} memotret, {rekam} merekam video.
export const pilihFoto = (o = {}) => ambilBerkas(o.rekam ? "video/*" : o.kamera ? "image/*" : sentuh() ? "image/*,video/*" : "image/*,video/*,.heic,.heif,.avif,.tif,.tiff,.bmp,.mkv,.mov,.3gp", (f) => siapkan(f, o), { ...o, kamera: o.kamera || o.rekam });
const gambarkah = (f) => f.type.startsWith("image/") || /\.(jpe?g|jfif|png|webp|gif|bmp|hei[cf]s?|avif|tiff?|dng)$/i.test(f.name) || (!f.type && !/\.\w+$/.test(f.name));
export function siapkan(fs, o = {}) {
  const semua = fs.length; fs = fs.filter((f) => gambarkah(f) || videokah(f)); if (!fs.length) return pesan("Pilih foto atau video", { ikon: "image" }); if (fs.length < semua) pesan(`${semua - fs.length} berkas bukan foto atau video, dilewati`, { ikon: "image" });
  let kat = o.kategori || "Kegiatan", jalan = true; const tot = fs.reduce((a, f) => a + f.size, 0), tampil = fs.slice(0, 6), nv = fs.filter(videokah).length, sebut = [fs.length - nv && `${fs.length - nv} foto`, nv && `${nv} video`].filter(Boolean).join(", ");
  const w = el(`<div class="tumpuk"><div class="pra">${tampil.map((f, i) => `<span>${ikon(videokah(f) ? "video" : "image", "k")}${i === 5 && fs.length > 6 ? `<b>+${fs.length - 6}</b>` : ""}</span>`).join("")}</div><div class="bidang"><span>Kategori</span><div class="geser">${APP.kategori.map((k) => `<button type="button" class="cip ${k === kat ? "on" : ""}" data-k="${k}">${k}</button>`).join("")}</div></div><div class="set" style="padding:0"><div>Tampil di halaman depan<small>Semua orang bisa melihatnya</small></div><button class="saklar" aria-label="Tampil di halaman depan" aria-checked="${o.publik ?? simpanan.ambil("unggahPublik", false)}"></button></div><p class="kecil pudar">${sebut}, ${besar(tot)}. Dikompres otomatis, tetap tajam.${nv ? " Video paling lama 30 menit." : ""}</p></div>`);
  // Pratinjau dibuat satu per satu dan kecil. Membuka banyak foto ukuran penuh sekaligus menghabiskan memori HP.
  const kotak = [...w.querySelectorAll(".pra span")]; (async () => { await tunggu(350); for (let i = 0; i < tampil.length && jalan; i++) try { if (videokah(tampil[i])) continue; const b = await createImageBitmap(tampil[i], { resizeWidth: 180, resizeQuality: "low" }), c = lukis(b, b.width, b.height, b.width, b.height); bersih(b); kotak[i].querySelector(".i")?.remove(); kotak[i].prepend(c); } catch {} })();
  const pb = saklar($(".saklar", w)); w.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) { kat = b.dataset.k; w.querySelectorAll("[data-k]").forEach((x) => x.classList.toggle("on", x === b)); } });
  const l = lembar({ judul: nv ? "Unggah foto dan video" : "Unggah foto", isi: w, lebar: 480, kaki: `<span class="sp hanya-pc"></span><button class="tb utm s">Unggah ${sebut}</button>`, saatTutup: () => (jalan = false) }); $(".s", l.el).onclick = () => { simpanan.taruh("unggahPublik", pb.nilai); l.tutup(); antre(fs, { kategori: kat, publik: pb.nilai, album: o.album }); };
}
let giliran = Promise.resolve();
const antre = (fs, o) => (giliran = giliran.then(() => unggahSemua(fs, o)).catch(() => {}));
async function unggahSemua(fs, o) {
  const p = el(`<div class="naikin"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle cx="18" cy="18" r="15" pathLength="100" stroke-dasharray="0 100"/></svg><span class="isi2"><b>Mengunggah</b><small>0 dari ${fs.length}</small></span></div>`); document.body.append(p); let n = 0, awal = 0, akhir = 0; const hasil = [], gagal = [], q = [...fs], jaga = (e) => e.preventDefault(); addEventListener("beforeunload", jaga);
  // Layar yang mati menghentikan unggahan di HP, jadi dijaga tetap menyala.
  let nyala; const jagaLayar = async () => { try { nyala = await navigator.wakeLock?.request("screen"); } catch {} }, lihat = () => document.visibilityState === "visible" && jagaLayar(); jagaLayar(); document.addEventListener("visibilitychange", lihat);
  const kerja = async () => { for (let f; (f = q.shift()); ) { try { const vid = videokah(f), r = vid ? await kirimVideo(f, { ...o, maju: (x) => { $("small", p).textContent = `Video ${Math.floor(x * 100)}%${fs.length > 1 ? `, ${n} dari ${fs.length} selesai` : ""}`; $("circle:last-child", p).setAttribute("stroke-dasharray", `${((n + x) / fs.length) * 100} 100`); } }) : await kirimFoto(f, o); hasil.push(r); if (!vid) { awal += f.size; akhir += +r.ukuran; } dispatchEvent(new CustomEvent("pkl:foto", { detail: r })); } catch (e) { gagal.push([f, e.message]); if (/penuh/.test(e.message)) for (const x of q.splice(0)) gagal.push([x, e.message]); } n = hasil.length + gagal.length; $("small", p).textContent = `${n} dari ${fs.length}`; $("circle:last-child", p).setAttribute("stroke-dasharray", `${(n / fs.length) * 100} 100`); } };
  // HP mengerjakan satu foto sekaligus supaya memorinya cukup.
  await Promise.all(sentuh() ? [kerja()] : [kerja(), kerja()]);
  removeEventListener("beforeunload", jaga); document.removeEventListener("visibilitychange", lihat); nyala?.release?.().catch(() => {}); await tunggu(350); p.classList.add("pergi"); setTimeout(() => p.remove(), 300);
  if (hasil.length) pesan(hasil.some((x) => x.jenis === "video") ? `${hasil.length === 1 ? "Video" : hasil.length + " berkas"} masuk${hasil.some((x) => !+x.siap) ? ", videonya sedang dikompres" : ""}` : `${hasil.length} foto masuk, ${besar(awal)} jadi ${besar(akhir)}`, { lama: 4200, ...(halaman() !== "galeri" ? { aksi: "Lihat", jalankan: () => pergi("/galeri") } : {}) });
  if (gagal.length) pesan(gagal.length > 1 ? `${gagal.length} berkas gagal. ${gagal[0][1]}` : gagal[0][1], { ikon: "triangle-alert", lama: 20000, aksi: "Ulangi", jalankan: () => antre(gagal.map((x) => x[0]), o) }); if (halaman() === "beranda") segarkan();
}
