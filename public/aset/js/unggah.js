// Unggah foto: dikompres di browser (WebP, sisi terpanjang 2048) sebelum dikirim, jadi server dan kuota tetap ringan.
import { ambilBerkas, $, el, ikon, esc, api, pesan, lembar, saklar, pergi, segarkan, halaman, APP, tunggu } from "./inti.js";
export const besar = (n) => (n > 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");
/** Tanggal pengambilan dari EXIF; hanya membaca bagian awal berkas. */
async function tanggalFoto(f) {
  try {
    const v = new DataView(await f.slice(0, 262144).arrayBuffer()); if (v.getUint16(0) !== 0xffd8) return 0;
    for (let p = 2; p < v.byteLength - 12;) { const m = v.getUint16(p), n = v.getUint16(p + 2); if (m === 0xffe1 && v.getUint32(p + 4) === 0x45786966) { const t = p + 10, le = v.getUint16(t) === 0x4949, u2 = (o) => v.getUint16(t + o, le), u4 = (o) => v.getUint32(t + o, le); const cari = (d, tag) => { for (let i = 0, c = u2(d); i < c; i++) if (u2(d + 2 + i * 12) === tag) return d + 2 + i * 12; return 0; }; const x = cari(u4(4), 0x8769), e = x && cari(u4(x + 8), 0x9003); if (!e) return 0; let s = ""; for (let i = 0, o = u4(e + 8); i < 19; i++) s += String.fromCharCode(v.getUint8(t + o + i)); const r = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(s); return r ? Math.floor(new Date(+r[1], r[2] - 1, +r[3], +r[4], +r[5], +r[6]) / 1000) : 0; } if ((m & 0xff00) !== 0xff00 || m === 0xffda) return 0; p += 2 + n; }
  } catch {} return 0;
}
const keBlob = (c, q) => new Promise((r) => c.toBlob((b) => (b && b.type === "image/webp" ? r(b) : c.toBlob(r, "image/jpeg", q)), "image/webp", q));
function lukis(s, w, h, sw, sh, sx = 0, sy = 0) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(s, sx, sy, sw, sh, 0, 0, w, h); return c; }
export async function kompres(f) {
  const b = await createImageBitmap(f, { imageOrientation: "from-image" }), W = b.width, H = b.height, s = Math.min(1, 2048 / Math.max(W, H)); let w = Math.round(W * s), h = Math.round(H * s), k = b, kw = W, kh = H;
  // Perkecil bertahap supaya detail halus tetap tajam.
  while (kw / 2 > w * 1.2) { k = lukis(k, Math.round(kw / 2), Math.round(kh / 2), kw, kh); kw = k.width; kh = k.height; }
  const c = lukis(k, w, h, kw, kh); let q = 0.84, x = await keBlob(c, q); for (; x.size > 900000 && q > 0.7; ) x = await keBlob(c, (q -= 0.06));
  const t = Math.min(1, 520 / Math.min(w, h)), c2 = lukis(c, Math.round(w * t), Math.round(h * t), w, h), kecil = await keBlob(c2, 0.78);
  const p = lukis(c2, 1, 1, c2.width, c2.height).getContext("2d").getImageData(0, 0, 1, 1).data, warna = "#" + [p[0], p[1], p[2]].map((n) => n.toString(16).padStart(2, "0")).join(""); b.close?.();
  // Kalau aslinya sudah kecil dan lebih ringan, pakai aslinya.
  const asli = s === 1 && f.size < x.size && /webp|jpeg/.test(f.type) && f.type !== "image/jpeg"; return { blob: asli ? f : x, kecil, warna, w, h };
}
export async function kirimFoto(f, o = {}) {
  const [t, k] = await Promise.all([tanggalFoto(f), kompres(f).catch(() => null)]); if (!k) throw new Error(`"${f.name}" tidak bisa dibaca browser ini`);
  const d = new FormData(); d.append("foto", k.blob, "f"); d.append("kecil", k.kecil, "k"); for (const [a, b] of Object.entries({ warna: k.warna, asli: f.size, diambil: t || Math.floor((f.lastModified || Date.now()) / 1000), kategori: o.kategori || "Kegiatan", album: o.album || "", publik: o.publik ? 1 : "" })) d.append(a, b);
  return (await api("foto.unggah", d)).foto;
}
export const pilihFoto = (o = {}) => ambilBerkas("image/*", (f) => siapkan(f, o), o);
export function siapkan(fs, o = {}) {
  fs = fs.filter((f) => f.type.startsWith("image/") || /\.hei[cf]$/i.test(f.name)); if (!fs.length) return pesan("Pilih berkas gambar", { ikon: "image" }); let kat = o.kategori || "Kegiatan"; const url = fs.slice(0, 12).map((f) => URL.createObjectURL(f)), tot = fs.reduce((a, f) => a + f.size, 0);
  const w = el(`<div class="tumpuk"><div class="pra">${url.map((u, i) => `<span><img src="${u}" alt="">${i === 11 && fs.length > 12 ? `<b>+${fs.length - 12}</b>` : ""}</span>`).join("")}</div><div class="bidang"><span>Kategori</span><div class="geser">${APP.kategori.map((k) => `<button type="button" class="cip ${k === kat ? "on" : ""}" data-k="${k}">${k}</button>`).join("")}</div></div><div class="set" style="padding:0"><div>Tampil di halaman depan<small>Semua orang bisa melihatnya</small></div><button class="saklar" aria-label="Tampil di halaman depan" aria-checked="true"></button></div><p class="kecil pudar">${fs.length} foto, ${besar(tot)}. Dikompres otomatis, tetap tajam.</p></div>`);
  const pb = saklar($(".saklar", w)); w.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) { kat = b.dataset.k; w.querySelectorAll("[data-k]").forEach((x) => x.classList.toggle("on", x === b)); } });
  const l = lembar({ judul: "Unggah foto", isi: w, lebar: 480, kaki: `<span class="sp hanya-pc"></span><button class="tb utm s">Unggah ${fs.length} foto</button>`, saatTutup: () => setTimeout(() => url.forEach(URL.revokeObjectURL), 500) }); $(".s", l.el).onclick = () => { l.tutup(); antre(fs, { kategori: kat, publik: pb.nilai, album: o.album }); };
}
async function antre(fs, o) {
  const p = el(`<div class="naikin"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle cx="18" cy="18" r="15" pathLength="100" stroke-dasharray="0 100"/></svg><span class="isi2"><b>Mengunggah</b><small>0 dari ${fs.length}</small></span></div>`); document.body.append(p); let n = 0, awal = 0, akhir = 0, gagal = []; const hasil = [], q = [...fs], jaga = (e) => e.preventDefault(); addEventListener("beforeunload", jaga);
  const kerja = async () => { for (let f; (f = q.shift()); ) { try { const r = await kirimFoto(f, o); hasil.push(r); awal += f.size; akhir += r.ukuran; dispatchEvent(new CustomEvent("pkl:foto", { detail: r })); } catch (e) { gagal.push(e.message); } n++; $("small", p).textContent = `${n} dari ${fs.length}`; $("circle:last-child", p).setAttribute("stroke-dasharray", `${(n / fs.length) * 100} 100`); } }; await Promise.all([kerja(), kerja()]);
  removeEventListener("beforeunload", jaga); await tunggu(350); p.classList.add("pergi"); setTimeout(() => p.remove(), 300); if (hasil.length) pesan(`${hasil.length} foto masuk, ${besar(awal)} jadi ${besar(akhir)}`, { lama: 4200, ...(halaman() !== "galeri" ? { aksi: "Lihat", jalankan: () => pergi("/galeri") } : {}) }); if (gagal.length) pesan(`${gagal.length} gagal: ${gagal[0]}`, { ikon: "triangle-alert", lama: 6000 }); if (halaman() === "beranda") segarkan();
}
