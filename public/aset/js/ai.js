// Asisten AI: panel samping, halaman penuh, opsi gaya, memori, lampiran.
import { keluhan,persetujuan } from "./lainnya.js";
import { tanyaTeks, terima as sinkron, ambilBerkas, $, $$, el, esc, ikon, api, coba, pesan, md, menu, melayang, lembar, segmen, saklar, pergi, tutupAi, bukaAi, urungkan, segarkan, halaman, saatPergi, simpanan, APP, tunda, tgl, lalu, sentuh, hp, yakin } from "./inti.js";

const ALAT = { cek_kekurangan: "Mengecek yang belum lengkap", lihat_hari: "Membaca logbook", isi_hari: "Mengisi absensi", catat_lembar: "Mencatat ke berkas", lihat_lembar: "Membaca berkas", ubah_data_saya: "Memperbarui data", cari_catatan: "Mencari catatan", baca_catatan: "Membaca catatan", tulis_catatan: "Menulis catatan", cari_foto: "Mencari foto", atur_foto: "Mengatur foto", lihat_proyek: "Membaca proyek", simpan_proyek: "Menyimpan proyek", ingat: "Mengingat", lupakan: "Melupakan", buka_halaman: "Membuka halaman" };
const GAYA = [["santai", "Santai", "coffee", "Seperti teman ngobrol"], ["ramah", "Ramah", "heart", "Hangat dan menyemangati"], ["profesional", "Profesional", "briefcase", "Rapi dan formal"], ["inti", "To the point", "zap", "Langsung ke inti"]];
const PANJANG = { singkat: "Inti saja, 1–3 kalimat", seimbang: "Secukupnya, tidak bertele-tele", mendalam: "Lengkap dengan alasan dan contoh" };
export let atur = APP.ai || {};
const simpanAtur = (d) => { Object.assign(atur, d); dispatchEvent(new Event("pkl:atur")); return coba(() => api("asisten.atur", d)); };
const tawaran = () => { const c = window.pklCatatan?.(); if (halaman() === "catatan" && c) return [["file-text", `Ringkas catatan "${c.judul}"`], ["list-checks", "Ambil daftar tugas dari catatan yang terbuka"], ["lightbulb", "Apa yang kurang jelas atau bisa diperbaiki?"]];
  return { galeri: [["images", "Kelompokkan foto terbaru ke kategori yang cocok"], ["search", "Cari foto minggu lalu"]], berkas: [["file-text", "Berkas apa yang belum lengkap?"], ["graduation-cap", "Aku habis bimbingan, bantu catat"], ["users", "Catat seminar yang aku ikuti"]], logbook: [["pen", "Bantu isi logbook hari ini"], ["search", "Hari apa saja yang logbooknya kosong?"], ["lightbulb", "Ringkas kegiatanku bulan ini"]] }[halaman()] || [["circle-check", "Apa yang belum aku isi?"], ["pen", "Bantu tulis logbook hari ini"], ["users", "Siapa yang absensinya belum lengkap?"]]; };

const kecilkan = async (f) => (await import("./unggah.js")).untukAi(f);

export function kotakAi(o) {
  const k = el(`<form class="kotak-ai"><div class="lampir geser"></div><textarea rows="1" placeholder="Tanya atau minta sesuatu…" aria-label="Pesan untuk AI" enterkeyhint="send"></textarea><div class="ktk"><button type="button" class="ib tam" aria-label="Lampirkan">${ikon("plus")}</button><span class="ktx"></span><span class="isi2"></span><button type="button" class="ib ops" aria-label="Opsi asisten">${ikon("slider")}</button><button class="krm" aria-label="Kirim" disabled>${ikon("arrow-up")}</button></div></form>`);
  const t = $("textarea", k), krm = $(".krm", k), lmp = $(".lampir", k), ktx = $(".ktx", k); let gambar = [], pakaiKtx = true, sibuk = false;
  const segar = () => { krm.disabled = !sibuk && !t.value.trim() && !gambar.length; k.classList.toggle("ringkas", atur.kotak === "ringkas"); };
  const konteks = () => { const c = halaman() === "catatan" && window.pklCatatan?.(); ktx.innerHTML = c ? `<button type="button" class="cip ${pakaiKtx ? "" : "mati"}" aria-pressed="${pakaiKtx}">${ikon("scan-text", "k")}<span class="potong">${esc(c.judul)}</span></button>` : ""; };
  const gambarLampir = () => { lmp.innerHTML = gambar.map((g, i) => `<button type="button" data-i="${i}" aria-label="Lepas gambar"><img src="${g}" alt="">${ikon("x", "k")}</button>`).join(""); segar(); };
  const tambah = async (fs) => { if (fs.length + gambar.length > 4) pesan("Paling banyak 4 gambar sekali kirim", { ikon: "image" }); lmp.classList.add("muat"); for (const f of fs) if (gambar.length < 4) { await coba(async () => gambar.push(await kecilkan(f))); gambarLampir(); } lmp.classList.remove("muat"); };
  ktx.onclick = () => { pakaiKtx = !pakaiKtx; konteks(); }; lmp.onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) { gambar.splice(+b.dataset.i, 1); gambarLampir(); } };
  const tinggi = () => { if (CSS.supports("field-sizing", "content")) return; t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight, 210) + "px"; }; t.oninput = () => { segar(); tinggi(); }; t.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && !sentuh()) { e.preventDefault(); k.requestSubmit(); } };
  t.onpaste = (e) => { const f = [...e.clipboardData.files].filter((x) => x.type.startsWith("image/")); if (f.length) { e.preventDefault(); tambah(f); } };
  k.onsubmit = (e) => { e.preventDefault(); if (sibuk) return o.henti?.(); const v = t.value.trim(); if (!v && !gambar.length) return; const c = pakaiKtx && halaman() === "catatan" && window.pklCatatan?.(); const g = gambar; t.value = ""; tinggi(); gambar = []; gambarLampir(); o.kirim(v || "Jelaskan gambar ini.", { gambar: g, catatan: c?.id || 0 }); };
  $(".tam", k).onclick = (e) => menu(e.currentTarget, [{ ikon: "image", teks: "Gambar atau tangkapan layar", jalankan: () => { ambilBerkas("image/*", tambah); } }, { ikon: "calendar-check", teks: "Isi logbook hari ini", jalankan: () => api_isi("Hari ini aku ") }, { ikon: "graduation-cap", teks: "Catat bimbingan", jalankan: () => api_isi("Catat bimbingan hari ini, materinya ") }, { ikon: "users", teks: "Catat seminar yang diikuti", jalankan: () => api_isi("Catat seminar yang aku ikuti, judulnya ") }]);
  $(".ops", k).onclick = (e) => opsi(e.currentTarget);
  const api_isi = (s) => { t.value = s; segar(); tinggi(); t.focus(); t.setSelectionRange(s.length, s.length); };
  const dengar = () => { segar(); konteks(); }; addEventListener("pkl:atur", dengar); addEventListener("pkl:halaman", dengar); addEventListener("pkl:catatan", dengar); konteks(); segar();
  return { el: k, isi: api_isi, fokus: () => t.focus(), sibuk(s) { sibuk = s; krm.innerHTML = ikon(s ? "square" : "arrow-up"); krm.classList.toggle("henti", s); krm.setAttribute("aria-label", s ? "Hentikan" : "Kirim"); segar(); }, lepas() { removeEventListener("pkl:atur", dengar); removeEventListener("pkl:halaman", dengar); removeEventListener("pkl:catatan", dengar); } };
}
const segPanjang = `<div class="segmen penuh" data-s="panjang"><button type="button" data-v="singkat">${ikon("singkat", "k")}Singkat</button><button type="button" data-v="seimbang">${ikon("seimbang", "k")}Seimbang</button><button type="button" data-v="mendalam">${ikon("book", "k")}Mendalam</button></div>`;
function opsi(j) {
  const w = el(`<div class="ops-ai">${segPanjang}<p class="ket">${PANJANG[atur.panjang]}</p><h3>Gaya bicara</h3><div class="gaya">${GAYA.map(([v, n, i]) => `<button type="button" class="opsi ${atur.gaya === v ? "on" : ""}" data-g="${v}">${ikon(i)}<span>${n}</span></button>`).join("")}</div><h3>Kotak ketik</h3><div class="segmen penuh" data-s="kotak"><button type="button" data-v="lengkap">${ikon("panel-bottom", "k")}Lengkap</button><button type="button" data-v="ringkas">${ikon("rectangle-horizontal", "k")}Ringkas</button></div><h3>Ingatan</h3><div class="opsi sk"><span class="t">Pakai memori</span><button class="saklar" data-k="memori" aria-label="Pakai memori" aria-checked="${!!atur.memori}"></button></div><div class="opsi sk"><span class="t">Belajar dari percakapan</span><button class="saklar" data-k="belajar" aria-label="Belajar dari percakapan" aria-checked="${!!atur.belajar}"></button></div><button type="button" class="opsi" data-memori><span class="t">Memori, kepribadian, ringkasan</span>${ikon("chevron-right", "k")}</button></div>`);
  const m = melayang(j, w, { kanan: true, kelas: "pop-ai" });
  segmen($('[data-s="panjang"]', w), atur.panjang, (v) => { simpanAtur({ panjang: v }); $(".ket", w).textContent = PANJANG[v]; }); segmen($('[data-s="kotak"]', w), atur.kotak, (v) => simpanAtur({ kotak: v })); for (const s of $$(".saklar", w)) saklar(s, (v) => simpanAtur({ [s.dataset.k]: v }));
  w.addEventListener("click", (e) => { const g = e.target.closest("[data-g]"); if (g) { $$("[data-g]", w).forEach((x) => x.classList.toggle("on", x === g)); simpanAtur({ gaya: g.dataset.g }); } if (e.target.closest("[data-memori]")) { m.tutup(); setTimeout(() => memori(), 80); } });
}
let tBelajar; /** Setelah jeda, server diam-diam mempelajari percakapan dan merapikan memori. */
const belajarNanti = () => { clearTimeout(tBelajar); if (atur.belajar) tBelajar = setTimeout(() => api("ai.belajar").then((x) => x.rapi && pesan(`Memori dirapikan, ${x.rapi} catatan digabung`, { ikon: "brain" })).catch(() => {}), 6000); };
export async function memori(tab = "memori") {
  const d = await coba(() => api("ingatan.daftar")); if (!d) return; let baris = d.baris;
  const w = el(`<div class="memori"><div class="tabs"><button type="button" data-t="memori">${ikon("brain", "k")}Memori<span class="lencana2">${baris.length}</span></button><button type="button" data-t="kepribadian">${ikon("user-cog", "k")}Kepribadian</button><button type="button" data-t="ringkasan">${ikon("scroll-text", "k")}Ringkasan</button></div><div class="tisi"></div></div>`), isi = $(".tisi", w); lembar({ judul: "Memori & gaya asisten", isi: w, lebar: 640 });
  const simpanTeks = tunda((k, v) => simpanAtur({ [k]: v }), 500);
  const tampil = (t) => {
    $$("[data-t]", w).forEach((b) => b.classList.toggle("on", b.dataset.t === t)); isi.className = "tisi"; void isi.offsetWidth; isi.classList.add("ganti");
    if (t === "memori") {
      isi.innerHTML = `<form class="bar"><input placeholder="Tambah hal yang perlu diingat" maxlength="300"><button class="tb utm">Simpan</button></form><p class="pudar kecil mem-k">Bertambah sendiri dari percakapan, dan digabung otomatis kalau sudah banyak. Yang kamu tulis sendiri tidak diubah.${d.arsip ? ' <button type="button" class="taut" data-kembali>Batalkan perapian terakhir</button>' : ""}</p><div class="dm">${baris.map((b) => `<div class="daf"><span class="t">${esc(b.isi)}${b.asal === "saya" ? "<small>Ditulis sendiri</small>" : ""}</span><button type="button" class="ib" data-x="${b.id}" aria-label="Lupakan">${ikon("x", "k")}</button></div>`).join("") || '<p class="pudar" style="padding:18px 0">Belum ada memori. AI akan menyimpan hal penting dari obrolan, atau tulis sendiri di atas.</p>'}</div>`;
      $("form", isi).onsubmit = (e) => { e.preventDefault(); const i = $("input", isi); coba(async () => { const r = await api("ingatan.simpan", { isi: i.value }); baris = [{ id: r.id, isi: i.value.trim(), asal: "saya" }, ...baris.filter((x) => x.id !== r.id)]; $(".lencana2", w).textContent = baris.length; tampil("memori"); }); };
      const kb = $("[data-kembali]", isi); if (kb) kb.onclick = () => coba(async () => { await api("ingatan.kembali"); Object.assign(d, await api("ingatan.daftar")); baris = d.baris; $(".lencana2", w).textContent = baris.length; tampil("memori"); pesan("Memori lama dikembalikan"); }, kb);
      $(".dm", isi).onclick = (e) => { const b = e.target.closest("[data-x]"); if (b) coba(async () => { await api("ingatan.hapus", { id: +b.dataset.x }); baris = baris.filter((x) => x.id != b.dataset.x); $(".lencana2", w).textContent = baris.length; tampil("memori"); }); };
    } else if (t === "kepribadian") {
      isi.innerHTML = `<div class="kpr">${GAYA.map(([v, n, i, k]) => `<button type="button" data-g="${v}" class="${atur.gaya === v ? "on" : ""}">${ikon(i)}<b>${n}</b><small>${k}</small></button>`).join("")}</div><h3>Panjang jawaban</h3>${segPanjang}<h3>Panggil aku</h3><input data-k="panggil" maxlength="30" placeholder="Nama panggilan (opsional)" value="${esc(atur.panggil)}"><h3>Instruksi sendiri</h3><textarea data-k="instruksi" rows="4" maxlength="1500" placeholder="mis. Kalau soal kode, langsung kasih contoh. Jangan pakai emoji.">${esc(atur.instruksi)}</textarea>`;
      segmen($(".segmen", isi), atur.panjang, (v) => simpanAtur({ panjang: v })); $(".kpr", isi).onclick = (e) => { const b = e.target.closest("[data-g]"); if (b) { $$("[data-g]", isi).forEach((x) => x.classList.toggle("on", x === b)); simpanAtur({ gaya: b.dataset.g }); } }; $$("[data-k]", isi).forEach((i) => (i.oninput = () => simpanTeks(i.dataset.k, i.value)));
    } else { isi.innerHTML = `<p class="redup">${d.ringkasan ? esc(d.ringkasan) : "Ringkasan singkat dari percakapanmu, supaya AI tahu konteks tanpa membaca semuanya lagi."}</p><button type="button" class="tb ai" style="margin-top:16px">${ikon("refresh", "k")}${d.ringkasan ? "Perbarui" : "Buat ringkasan"}</button>`; $("button", isi).onclick = (e) => { const b = e.currentTarget; b.firstChild.classList.add("putar"); coba(async () => { d.ringkasan = (await api("ai.ringkas")).teks; tampil("ringkasan"); }, b).then(() => b.firstChild?.classList.remove("putar")); }; }
  };
  $(".tabs", w).onclick = (e) => { const b = e.target.closest("[data-t]"); if (b) tampil(b.dataset.t); }; tampil(tab);
}

export class Asisten {
  constructor(induk, o = {}) {
    this.o = o; this.id = 0; this.judul = "";
    this.el = el(`<div class="ai"><header><button class="ib" data-a="riwayat" aria-label="Riwayat percakapan" data-tip="Riwayat">${ikon("panel-left")}</button><b class="potong jdl">Percakapan baru</b><button class="ib" data-a="baru" aria-label="Percakapan baru" data-tip="Percakapan baru">${ikon("chatbaru")}</button>${o.panel ? `<button class="ib" data-a="penuh" aria-label="Layar penuh" data-tip="Layar penuh">${ikon("besarkan")}</button><button class="ib" data-a="tutup" aria-label="Tutup" data-tip="Tutup">${ikon("x")}</button>` : ""}</header><div class="alir"><div class="dl"></div></div></div>`);
    this.alir = $(".alir", this.el); this.dl = $(".dl", this.el); this.kotak = kotakAi({ kirim: (t, x) => this.kirim(t, x), henti: () => {this.henti=true;if(this.id)coba(()=>api("ai.henti",{id:this.id}))} }); this.el.append(this.kotak.el, el('<p class="hati">AI bisa keliru, cek lagi hal penting.</p>')); induk.replaceChildren(this.el);
    $("header", this.el).onclick = (e) => { const a = e.target.closest("[data-a]")?.dataset.a; if (a === "tutup") tutupAi(); if (a === "baru") this.baru(); if (a === "penuh") { const id = this.id; tutupAi(); setTimeout(() => pergi("/ai" + (id ? "?id=" + id : "")), 60); } if (a === "riwayat") this.o.riwayat && matchMedia("(min-width: 821px)").matches ? this.o.riwayat() : this.riwayat(e.target.closest("[data-a]")); };
    this.dl.addEventListener("click", (e) => this.klik(e)); this.lengket = true; this.alir.addEventListener("scroll", () => ((this.lengket = this.alir.scrollHeight - this.alir.scrollTop - this.alir.clientHeight < 60), this.turun && (this.turun.hidden = this.lengket)), { passive: true });
    this.naik = () => this.bawah(); addEventListener("pkl:ketik", this.naik); this.turun = el(`<button type="button" class="ke-bawah" aria-label="Ke pesan terbaru" hidden>${ikon("chevron-down")}</button>`); this.turun.onclick = () => { this.lengket = true; this.alir.scrollTo({ top: this.alir.scrollHeight, behavior: "smooth" }); }; this.kotak.el.before(this.turun);
    this.ganti = () => !this.id && !this.jalan && this.awal(); addEventListener("pkl:halaman", this.ganti); addEventListener("pkl:catatan", this.ganti); this.awal();
  }
  lepas() { this.reset(); this.kotak.lepas(); removeEventListener("pkl:ketik", this.naik); removeEventListener("pkl:halaman", this.ganti); removeEventListener("pkl:catatan", this.ganti); }
  fokus() { this.kotak.fokus(); } isiKotak(t) { this.kotak.isi(t); }
  setJudul(t) { this.judul = t; $(".jdl", this.el).textContent = t || "Percakapan baru"; }
  awal() { this.dl.innerHTML = `<div class="awal masuk"><h1>${ikon("sparkles")}Ada yang bisa dibantu?</h1>${tawaran().map(([i, t], n) => `<button class="cip" data-tanya="${esc(t)}" style="--n:${n + 1}">${ikon(i, "k")}<span class="potong">${esc(t)}</span></button>`).join("")}</div>`; }
  reset(){
    clearTimeout(this.cek);this.urutan=(this.urutan||0)+1;this.batal?.abort();this.jalan=false;this.kotak.sibuk(false);
  }
  baru(ruang=0,nama="") { this.reset(); this.ruang=ruang; this.id=0; this.setJudul(nama); this.awal(); this.o.ganti?.(0); if(!sentuh())this.fokus() }
  riwayat(){
    const isi=el('<div class="daftar-ai"></div>'), l=lembar({judul:"Percakapan",isi,kelas:"laci-ai"});
    riwayat(this,isi,l.tutup);
  }
  async muat(id, judul) { this.reset(); const n=this.urutan; this.jalan=true; this.kotak.sibuk(true);
    const d=await coba(()=>api("ai.baca",{id}));
    if(n!==this.urutan)return;
    this.jalan=!!d?.kerja; this.kotak.sibuk(this.jalan);
    if(!d){if(navigator.onLine===false)this.cek=setTimeout(()=>this.muat(id,judul),3500);return}
    if(d.kerja)this.cek=setTimeout(()=>this.muat(id,judul),2200);
     this.id = id; if (judul) this.setJudul(judul); this.dl.innerHTML = ""; let j; for (const p of d.pesan) { if (p.dari === "saya") { this.dl.append(this.gelembung(p.teks)); j = null; } else { if (!j) { j = el('<div class="jw"></div>'); this.dl.append(j); } for (const k of p.kartu) j.append(this.kartu(k)); if (p.teks) { const m = el(`<div class="md">${md(p.teks)}</div>`); m.mentah = p.teks; j.append(m); } } } $$(".jw", this.dl).forEach((x) => this.alat(x)); if(d.kerja)this.dl.append(el('<p class="redup">AI sedang menjawab…</p>')); this.lengket = true; this.bawah(); this.o.ganti?.(id); }
  bawah() { if (this.lengket) this.alir.scrollTop = this.alir.scrollHeight; }
  gelembung(t, g = []) { return el(`<div class="sy">${g.length ? `<div class="sy-g">${g.map((x) => `<img src="${x}" alt="">`).join("")}</div>` : ""}${esc(t)}</div>`); }
  kartu(k) { const w=el(`<div class="kr"><div class="bar">${ikon(k.ikon || "check", "k")}<b class="potong">${esc(k.judul)}</b></div>${k.isi ? `<p>${esc(k.isi)}</p>` : ""}<div class="aks">${k.url ? `<a class="tb kcl polos" href="${esc(k.url)}">Buka</a>` : ""}${k.log ? `<button class="tb kcl polos" data-urung="${k.log}">Urungkan</button>` : ""}</div></div>`); if(k.setuju)w.append(persetujuan(k));return w; }
  alat(j) { if ($(".md", j)) j.append(el(`<div class="jw-alat"><button class="ib" data-salin aria-label="Salin" data-tip="Salin">${ikon("copy", "k")}</button><button class="ib" data-lapor aria-label="Laporkan jawaban">${ikon("dislike","k")}</button><button class="ib" data-ulangi aria-label="Ulangi" data-tip="Jawab ulang">${ikon("ulang", "k")}</button></div>`)); }
  klik(e) {
    const q = e.target.closest("[data-tanya]"), u = e.target.closest("[data-urung]"), s = e.target.closest("[data-salin]"), r = e.target.closest("[data-ulangi]");
    if(e.target.closest("[data-lapor]")){const j=e.target.closest(".jw");keluhan($$(".md",j).map(x=>x.mentah).join("\n"),s_sebelum(j));}
    if (q) this.kirim(q.dataset.tanya, { catatan: halaman() === "catatan" ? window.pklCatatan?.()?.id : 0 }); if (u) coba(async () => { await api("log.urung", { id: +u.dataset.urung }); u.replaceWith(el('<span class="tb kcl polos">Dikembalikan</span>')); this.segarHal(); }, u);
    if (s) navigator.clipboard?.writeText($$(".md", s.closest(".jw")).map((x) => x.mentah).join("\n\n")).then(() => pesan("Tersalin")); if (r) { const y = s_sebelum(r.closest(".jw")); if (y) this.kirim(y); }
  }
  segarHal() { if (["beranda", "absensi", "logbook", "berkas", "proyek", "galeri"].includes(halaman())) segarkan(); dispatchEvent(new Event("pkl:data")); }
  async kirim(t, x = {}) {
    if (this.jalan) return; this.reset(); const n=this.urutan; this.henti=false; let selesai=false; if (!this.id && !$(".sy", this.dl)) this.dl.innerHTML = ""; this.jalan = true; this.kotak.sibuk(true); if (!this.judul) this.setJudul(t.slice(0, 60));
    this.dl.append(this.gelembung(t, x.gambar)); const j = el('<div class="jw"></div>'), kerja = el('<div class="kerja-alat"><span class="titik3"><i></i><i></i><i></i></span><span class="nm"></span></div>'); j.append(kerja); this.dl.append(j); this.lengket = true; this.bawah();
    let m = null, teks = "", ubah = false, buka = null, f = 0; const gambar = () => { f = 0; if (m) { m.innerHTML = md(teks); m.mentah = teks; } this.bawah(); }; this.batal = new AbortController();
    const terima = (jn, d) => {
      if(n!==this.urutan)return;
      if(jn==="selesai"||jn==="galat")selesai=true;
      if(jn==="denyut")sinkron(d);
      if (jn === "obrolan") { this.id = d.id; if(this.henti)coba(()=>api("ai.henti",{id:d.id})); this.o.ganti?.(d.id, true); }
      else if (jn === "teks") { if (!m) { m = el('<div class="md"></div>'); kerja.before(m); } teks += d; $(".nm", kerja).textContent = ""; f ||= requestAnimationFrame(gambar); }
      else if (jn === "ulang") { m?.remove(); m = null; teks = ""; $(".nm", kerja).textContent = `Server AI sibuk, mencoba lagi (${d.ke}/${d.dari})`; }
      else if (jn === "alat") { if (f) { cancelAnimationFrame(f); gambar(); } m = null; teks = ""; $(".nm", kerja).textContent = ALAT[d] || "Bekerja"; }
      else if (jn === "kartu") { if (d.buka) buka = d.buka; else { kerja.before(this.kartu(d)); ubah = true; } this.bawah(); }
      else if (jn === "galat") { kerja.before(el(`<div class="galat-ai">${ikon("triangle-alert", "k")}<span>${esc(d)}</span>${/belum aktif|ditolak/.test(d) ? '<a class="tb kcl" href="/pengaturan">Pengaturan</a>' : '<button class="tb kcl" data-ulangi>Coba lagi</button>'}</div>`)); }
    };
    try {
      const r = await fetch("/api/ai.kirim", { method: "POST", headers: { "X-PKL": "1", "Content-Type": "application/json" }, body: JSON.stringify({ teks: t, obrolan: this.id, ruang:this.ruang, halaman: halaman(), gambar: x.gambar || [], catatan: x.catatan || 0 }), signal: this.batal.signal });
      if (!r.ok || !r.body) throw new Error((await r.json().catch(() => ({}))).galat || "Ada yang salah. Coba lagi."); const b = r.body.pipeThrough(new TextDecoderStream()).getReader(); let s = "";
      for (;;) { const { done, value } = await b.read(); if (done) break; s += value; let p; while ((p = s.indexOf("\n\n")) >= 0) { const c = /^event: (\w+)\ndata: ([\s\S]*)$/.exec(s.slice(0, p)); s = s.slice(p + 2); if (c) terima(c[1], JSON.parse(c[2])); } }
    } catch (e) { if (e.name !== "AbortError") terima("galat", e.message === "Failed to fetch" ? "Tidak ada koneksi. Coba lagi." : e.message); }
    if(n!==this.urutan)return;
    if(!selesai && this.id){this.cek=setTimeout(()=>this.muat(this.id,this.judul),1500);return}
    if (f) { cancelAnimationFrame(f); gambar(); } kerja.remove(); this.alat(j); belajarNanti(); this.jalan = false; this.kotak.sibuk(false); this.bawah(); if (ubah) this.segarHal(); if (buka && this.o.panel) pergi(buka); else if (buka) j.append(el(`<a class="tb kcl" href="${esc(buka)}">Buka halaman</a>`));
  }
}
const s_sebelum = (j) => { while ((j = j.previousElementSibling)) if (j.classList.contains("sy")) return j.textContent; };

/** Halaman AI layar penuh. */
export function ai(r, d) {
  const w = $(".hal-ai", r), rw = $(".rw", w); const muatRw=()=>riwayat(a,rw);
  const lipat = (v) => { w.classList.toggle("buka", v); rw.inert = !v; }; lipat(!hp() && simpanan.ambil("riwayat", "0") === "1"); requestAnimationFrame(() => requestAnimationFrame(() => w.classList.add("siap")));
  const a = new Asisten($(".ai-w", w), { riwayat: () => { const v = !w.classList.contains("buka"); lipat(v); simpanan.taruh("riwayat", v ? "1" : "0"); }, ganti: (id) => { history.replaceState(history.state, "", "/ai" + (id ? "?id=" + id : "")); muatRw(); } }); muatRw(); const tanya = (e) => a.kirim(e.detail); addEventListener("pkl:tanya", tanya); saatPergi(() => { removeEventListener("pkl:tanya", tanya); a.lepas(); });

  const titip = window.pklTitip; window.pklTitip = null; if (titip) a.kirim(titip.teks, titip); else if (d.id) a.muat(d.id, d.judul); else if (!sentuh()) a.fokus();
}

async function riwayat(a,w,tutup=()=>{}){
  const d=await coba(()=>api("ai.daftar"));
  if(!d||!w.isConnected)return;
  const muat=()=>riwayat(a,w,tutup);
  const simpan=async r=>{
    const isi=el(`<div class="susun"><input value="${esc(r?.nama)}" placeholder="Nama proyek" maxlength="60"><textarea rows="5" placeholder="Instruksi AI untuk proyek ini">${esc(r?.instruksi)}</textarea><button class="tb utm">Simpan</button></div>`);
    const l=lembar({judul:r?"Edit proyek":"Proyek baru",isi});
    $("button",isi).onclick=e=>coba(async()=>{
      await api("ruang.simpan",{id:r?.id,nama:$("input",isi).value,instruksi:$("textarea",isi).value});
      l.tutup();muat();
    },e.currentTarget);
  };
  const kelompok=[...d.ruang,{id:0,nama:"Percakapan lain"}];
  w.innerHTML=`<div class="rw-d"><button class="opsi" data-tambah>${ikon("folder-plus")} Proyek baru</button>${kelompok.map(r=>`
    <div class="sebar"><b class="potong">${esc(r.nama)}</b><button class="ib" data-baru="${r.id}" aria-label="Chat baru">${ikon("plus")}</button>
    ${r.id?`<button class="ib" aria-label="Atur proyek" data-proyek="${r.id}">${ikon("ellipsis")}</button>`:""}</div>
    ${d.baris.filter(b=>b.ruang===r.id).map(b=>`<div class="sebar baris-ai ${a.id===b.id?"aktif":""}"><button class="potong" data-id="${b.id}">${b.sematkan?ikon("pin","k"):""} ${esc(b.judul)}</button><button class="ib" data-atur="${b.id}" aria-label="Atur chat">${ikon("ellipsis")}</button></div>`).join("")}`).join("")}</div>`;
  w.onclick=e=>{
    const b=e.target.closest("button");if(!b)return;
    const x=b.dataset,r=kelompok.find(y=>y.id===(+(x.proyek||x.baru))),o=d.baris.find(y=>y.id===(+(x.id||x.atur)));
    if("tambah" in x)return simpan();
    if("baru" in x){tutup();return a.baru(r.id,r.id?r.nama:"")}
    if(x.id){tutup();return a.muat(o.id,o.judul)}
    if(x.proyek)return menu(b,[{teks:"Edit instruksi dan nama",jalankan:()=>simpan(r)},{teks:"Hapus proyek",bahaya:true,jalankan:()=>coba(async()=>{
      if(await yakin("Hapus proyek?","Percakapan tetap disimpan.")){await api("ruang.hapus",{id:r.id});muat()}
    })}]);
    const atur=d=>coba(async()=>{await api("obrolan.atur",{id:o.id,...d});muat()});
    if(x.atur)menu(b,[
      {teks:o.sematkan?"Lepas sematan":"Sematkan",ikon:"pin",jalankan:()=>atur({sematkan:!o.sematkan})},
      {teks:"Ganti judul",ikon:"pen",jalankan:async()=>{const judul=await tanyaTeks("Judul",{nilai:o.judul});if(judul)atur({judul})}},
      ...kelompok.filter(y=>y.id!==o.ruang).map(y=>({teks:"Pindah ke "+y.nama,ikon:"folder",jalankan:()=>atur({ruang:y.id})})),
      {teks:"Hapus",bahaya:true,ikon:"trash",jalankan:()=>coba(async()=>{
        if(await yakin("Hapus percakapan?",o.judul)){await api("ai.hapus",{id:o.id});if(a.id===o.id)a.baru();muat()}
      })}
    ]);
  };
}
