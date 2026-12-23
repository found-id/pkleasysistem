// Panel bersama: apa saja yang dilihat umum di halaman depan. Semua anggota boleh mengatur.
import { $, $$, el, esc, ikon, api, coba, pesan, lembar, segmen, saklar, tgl, APP, tunda, simpanan } from "./inti.js";
const BAGIAN = [
  ["hitung", "hourglass", "Penghitung hari", () => "Hari kerja ke berapa sekarang"],
  ["angka", "zap", "Sekilas angka", () => "Hari tercatat, aplikasi, foto, sisa hari"],
  ["kegiatan", "book", "Yang baru dikerjakan", (d) => jumlah(d.kegiatan, "kegiatan")],
  ["peta", "calendar", "Perjalanan hari demi hari", () => "Kalender yang bisa diketuk pengunjung"],
  ["foto", "images", "Galeri foto", (d) => jumlah(d.foto, "foto")],
  ["proyek", "box", "Aplikasi yang dibangun", (d) => jumlah(d.proyek, "aplikasi")],
  ["tim", "users", "Tim", () => "Nama, kalimat singkat, dan tautan"],
  ["info", "info", "Tentang PKL ini", () => "Tempat, waktu, kampus, pembimbing"],
];
const jumlah = (x, n) => (x.length ? `${x.filter((y) => +y.publik).length} dari ${x.length} ${n} boleh dilihat umum` : `Belum ada ${n}`);
export function situs(r, d) {
  const w = $(".sit-a", r), a = d.atur, pr = $(".sit-p", r);
  const simpan = (v) => coba(async () => { d.atur = Object.assign(a, (await api("publik.simpan", v)).atur); segar(); });
  // ---------- pratinjau ----------
  let segar = () => {};
  if (matchMedia("(min-width: 1101px)").matches) {
    pr.innerHTML = `<div class="bar"><b class="isi2">Pratinjau</b><div class="segmen"><button data-v="hp">HP</button><button data-v="laptop">Laptop</button></div></div><div class="sit-b"><iframe src="/" title="Pratinjau halaman depan" tabindex="-1"></iframe></div>`;
    const f = $("iframe", pr), b = $(".sit-b", pr); let m = simpanan.ambil("pratinjau", "hp"); const ukur = () => { const l = m === "hp" ? 390 : 1280, k = b.clientWidth / l; f.style.width = l + "px"; f.style.height = b.clientHeight / k + "px"; f.style.transform = `scale(${k})`; b.classList.toggle("lp", m !== "hp"); };
    segmen($(".segmen", pr), m, (v) => { m = v; simpanan.taruh("pratinjau", v); b.classList.toggle("lp", v !== "hp"); requestAnimationFrame(ukur); }); b.classList.toggle("lp", m !== "hp"); new ResizeObserver(ukur).observe(b); ukur();
    segar = tunda(() => { if (!f.isConnected) return; const y = f.contentWindow.scrollY; f.addEventListener("load", () => { f.contentWindow.scrollTo({ top: y, behavior: "instant" }); }, { once: true }); f.contentWindow.location.reload(); }, 250);
  }
  // ---------- daftar bagian ----------
  const PILIH = { kegiatan: 1, foto: 1, proyek: 1, tim: 1 };
  w.innerHTML = `<p class="redup sit-k">Yang dimatikan di sini tidak terlihat oleh umum. Perubahan dari siapa pun langsung berlaku untuk satu tim.</p>
  <div class="kartu sit-l">${BAGIAN.map(([k, i, n, f]) => `<div class="set" data-b="${k}">${ikon(i)}<div>${n}<small>${f(d)}</small></div>${PILIH[k] ? `<button class="tb kcl" data-pilih="${k}">Atur</button>` : ""}<button class="saklar" data-k="${k}" aria-label="Tampilkan ${n}" aria-checked="${!!a.bagian[k]}"></button></div>`).join("")}</div>
  <div class="kartu"><h2>Tulisan pembuka</h2><div class="tumpuk"><label class="bidang"><span>Judul</span><input data-t="judul" maxlength="80" placeholder="Kuliah di Pelaihari, praktik di Satui." value="${esc(a.judul)}"></label><label class="bidang"><span>Kalimat pengantar</span><textarea data-t="teks" rows="3" maxlength="320" placeholder="Kosongkan untuk memakai kalimat bawaan">${esc(a.teks)}</textarea></label></div></div>`;
  $$(".saklar", w).forEach((s) => { const b = s.closest(".set"); b.classList.toggle("mati", !a.bagian[s.dataset.k]); saklar(s, (v) => { b.classList.toggle("mati", !v); simpan({ bagian: { [s.dataset.k]: v } }); }); });
  const ketik = tunda((k, v) => simpan({ [k]: v }), 700); $$("[data-t]", w).forEach((i) => (i.oninput = () => ketik(i.dataset.t, i.value)));
  const ket = (k) => ($(`[data-b="${k}"] small`, w).textContent = BAGIAN.find((x) => x[0] === k)[3](d));
  // ---------- pilih isi per bagian ----------
  const isiFoto = (x) => `<button type="button" class="sf" data-id="${x.id}" aria-pressed="${!!+x.publik}" style="background:${esc(x.warna)}" aria-label="${esc(x.judul || "Foto")}"><img src="/m/k_${esc(x.file)}" alt="" loading="lazy"><i>${ikon("check", "k")}</i></button>`;
  const isiBaris = (x, k) => `<button type="button" class="sb" data-id="${x.id}" aria-pressed="${!!+x.publik}"><i>${ikon("check", "k")}</i><span class="isi2"><b>${esc(k === "proyek" ? x.nama : tgl(x.tgl, "sedang"))}${k === "proyek" ? "" : `<em>${esc(x.panggil)}</em>`}</b><small>${esc(k === "proyek" ? x.ket : x.kegiatan)}</small></span></button>`;
  const pilih = (k) => {
    const l = d[k], n = { kegiatan: "kegiatan", foto: "foto", proyek: "aplikasi" }[k], jk = { kegiatan: ["jk", [4, 6, 8, 12]], foto: ["jf", [5, 9, 13]] }[k];
    const s = el(`<div>${jk ? `<div class="bar sit-j"><span class="isi2 redup">Tampilkan paling banyak</span><div class="segmen">${jk[1].map((x) => `<button type="button" data-v="${x}">${x}</button>`).join("")}</div></div>` : ""}${l.length ? `<div class="bar sit-s"><span class="isi2 pudar kecil"></span><button type="button" class="tb kcl polos" data-semua></button></div><div class="${k === "foto" ? "sfs" : "sbs"}">${l.map((x) => (k === "foto" ? isiFoto(x) : isiBaris(x, k))).join("")}</div>` : `<div class="kosong-hal">${ikon(k === "foto" ? "images" : "box")}<b>Belum ada ${n}</b></div>`}</div>`);
    lembar({ judul: BAGIAN.find((x) => x[0] === k)[2], isi: s, lebar: 560 });
    if (jk) segmen($(".segmen", s), String(a[jk[0]]), (v) => simpan({ [jk[0]]: +v }));
    if (!l.length) return; const hit = () => { const t = l.filter((x) => +x.publik).length; $(".sit-s span", s).textContent = `${t} dari ${l.length} boleh dilihat umum`; $("[data-semua]", s).textContent = t ? "Sembunyikan semua" : "Tampilkan semua"; ket(k); }; hit();
    const ubah = (ids, v) => coba(async () => { await api("publik.isi", { jenis: k, ids, publik: v }); for (const x of l) if (ids.includes(x.id)) { x.publik = v ? 1 : 0; $(`[data-id="${x.id}"]`, s)?.setAttribute("aria-pressed", v); } hit(); segar(); });
    s.onclick = (e) => { const b = e.target.closest("[data-id]"); if (b) ubah([+b.dataset.id], b.getAttribute("aria-pressed") !== "true"); if (e.target.closest("[data-semua]")) ubah(l.map((x) => x.id), !l.some((x) => +x.publik)); };
  };
  const tim = () => {
    const s = el(`<div class="tumpuk">${APP.tim.map((o) => { const x = a.tim[o.id] || {}; return `<div class="st" data-o="${o.id}"><span class="wajah" style="--w:${esc(o.warna)}">${esc(o.panggil[0])}</span><div class="tumpuk"><b>${esc(o.nama)}</b><input data-f="bio" maxlength="140" placeholder="Mengerjakan apa? Kosongkan juga boleh" value="${esc(x.bio)}"><input data-f="tautan" maxlength="200" inputmode="url" placeholder="Tautan Instagram, GitHub, atau LinkedIn" value="${esc(x.tautan)}"></div></div>`; }).join("")}</div>`);
    const l = lembar({ judul: "Tim di halaman depan", isi: s, lebar: 520, kaki: '<span class="sp hanya-pc"></span><button class="tb utm s">Simpan</button>' });
    $(".s", l.el).onclick = (e) => coba(async () => { const v = {}; $$("[data-o]", s).forEach((o) => (v[o.dataset.o] = Object.fromEntries($$("[data-f]", o).map((i) => [i.dataset.f, i.value])))); Object.assign(a, (await api("publik.simpan", { tim: v })).atur); segar(); l.tutup(); pesan("Tersimpan"); }, e.currentTarget);
  };
  w.addEventListener("click", (e) => { const k = e.target.closest("[data-pilih]")?.dataset.pilih; if (k) k === "tim" ? tim() : pilih(k); });
}
