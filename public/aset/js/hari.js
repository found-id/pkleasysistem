// Beranda, absensi, logbook, dan lembar isi hari yang dipakai bersama.
import { $, $$, el, esc, ikon, api, coba, pesan, urungkan, lembar, menu, segmen, saklar, simpanan, pilihJam, iso, dari, tgl, jamKini, pergi, segarkan, APP, hp, tunggu, yakin, setelUrl } from "./inti.js";
const KINI = () => iso(new Date()), saya = APP.saya?.id;
const pulangBiasa = (t) => (dari(t).getDay() === 5 ? APP.jam[2] : APP.jam[1]);
export const hariKerja = (a, b, libur) => { const o = []; for (const d = dari(a), z = dari(b); d <= z; d.setDate(d.getDate() + 1)) { const t = iso(d); if (d.getDay() % 6 && (libur || !APP.libur[t])) o.push(t); } return o; };

/** Tombol "Sempurnakan": ubah catatan mentah jadi bahasa logbook kampus. */
export function pasangPoles(kotak, area, b) {
  b.onclick = async () => { const asal = area.value; if (!asal.trim()) { area.focus(); return pesan("Tulis dulu singkat, nanti AI merapikan", { ikon: "pen" }); } kotak.classList.add("kerja"); const r = await coba(() => api("ai.poles", { teks: asal }), b); kotak.classList.remove("kerja"); if (!r) return; area.value = r.teks; area.dispatchEvent(new Event("input")); pesan("Sudah dirapikan. Cek lagi isinya", { ikon: "sparkles", aksi: "Kembalikan", jalankan: () => { area.value = asal; area.dispatchEvent(new Event("input")); } }); };
}
/** Lembar untuk mengisi satu hari. */
/** Lewat 90 menit dari jam masuk berarti lupa absen: tawarkan jam sesuai jadwal, jangan langsung catat jam sekarang. */
const telat = () => { const m = (t) => +t.slice(0, 2) * 60 + +t.slice(3, 5); return m(jamKini()) - m(APP.jam[0]) > 90; };
export async function lembarHari(t, o = {}) {
  const utk = o.anggota || saya, org = APP.tim.find((x) => x.id === utk), r = o.baris !== undefined ? o.baris : (await coba(() => api("hadir.lihat", { dari: t, sampai: t })))?.baris.find((x) => x.anggota === utk); let st = r?.status || "hadir";
  const w = el(`<div class="tumpuk hr-isi"><div class="hr-kpl"><div class="segmen"><button type="button" data-v="hadir">Hadir</button><button type="button" data-v="izin">Izin</button><button type="button" data-v="sakit">Sakit</button></div><div class="jamnya"><button data-j="masuk" aria-label="Jam masuk"></button><i>–</i><button data-j="keluar" aria-label="Jam pulang"></button></div></div>
    <div class="poles"><textarea data-k="kegiatan" rows="4" maxlength="3000" aria-label="Kegiatan" placeholder="Hari ini mengerjakan apa? Tulis santai aja">${esc(r?.kegiatan)}</textarea><button type="button" class="tb kcl tb-ai" data-poles>${ikon("wand", "k")}Sempurnakan</button></div>
    <input data-k="ket" maxlength="200" aria-label="Keterangan" placeholder="Keterangan (opsional)" value="${esc(r?.ket)}">
    <div class="set hr-pub"><div>Tampil di halaman depan</div><button class="saklar" aria-label="Tampil di halaman depan" aria-checked="${r ? !!r.publik : true}"></button></div>
    ${utk !== saya || !APP.saya.ttd ? `<p class="kecil pudar bar">${ikon("signature", "k")}<span>${utk !== saya ? "Tanda tangan ikut hanya kalau " + esc(org.panggil) + " mengizinkan" : 'Tanda tangan belum dibuat. <a href="/pengaturan" style="color:var(--aksen)">Buat sekarang</a>'}</span></p>` : ""}</div>`);
  const agenda=el('<div class="susun"><button class="tb" data-rencana>'+ikon("calendar")+' Jadwal atau rencana</button></div>');
  w.append(agenda);
  const lihat=async()=>{
    const {aturJadwal}=await import("./agenda.js");
    $("[data-rencana]",agenda).onclick=()=>aturJadwal(t);
    const d=await api("kalender.ambil",{dari:t,sampai:t});
    for(const j of d.jadwal){
      const b=el('<button class="opsi"><small>'+new Date(j.kali*1000).toTimeString().slice(0,5)+'</small><span class="potong">'+esc(j.judul)+'</span></button>');
      b.onclick=()=>aturJadwal(t,j);agenda.append(b);
    }
  };
  coba(lihat);
  const jm = {}; for (const b of $$("[data-j]", w)) jm[b.dataset.j] = pilihJam(b, r ? r[b.dataset.j] : t === KINI() ? (b.dataset.j === "masuk" ? (telat() ? APP.jam[0] : jamKini()) : "") : b.dataset.j === "masuk" ? APP.jam[0] : pulangBiasa(t), null, { saran: b.dataset.j === "masuk" ? APP.jam[0] : pulangBiasa(t) });
  const tampil = () => { $(".jamnya", w).classList.toggle("sembunyi", st !== "hadir"); $(".hr-kpl", w).classList.toggle("lebar", st !== "hadir"); }; segmen($(".segmen", w), st, (v) => { st = v; tampil(); }); tampil(); const pb = saklar($(".saklar", w)); pasangPoles($(".poles", w), $('[data-k="kegiatan"]', w), $("[data-poles]", w));
  const l = lembar({ judul: (utk !== saya ? org.panggil + ", " : "") + tgl(t, "sedang"), isi: w, lebar: 500, kelas: "lbr-hari", kaki: `${r ? `<button class="tb polos h" aria-label="Kosongkan hari ini">${ikon("trash", "k")}</button>` : ""}<span class="sp hanya-pc"></span><button class="tb utm s">Simpan</button>`, fokus: "textarea" });
  const beres = async (log, kata) => { l.tutup(); await tunggu(60); pesan(kata, log ? urungkan(log, segarkan) : {}); o.sesudah ? o.sesudah() : segarkan(); };
  $(".s", l.el).onclick = (e) => coba(async () => { const x = await api("hadir.simpan", { tgl: t, anggota: utk, status: st, masuk: st === "hadir" ? jm.masuk.nilai : "", keluar: st === "hadir" ? jm.keluar.nilai : "", kegiatan: $('[data-k="kegiatan"]', w).value, ket: $('[data-k="ket"]', w).value, publik: pb.nilai }); await beres(x.log, "Tersimpan"); }, e.currentTarget);
  if (r) $(".h", l.el).onclick = async () => { if (await yakin("Kosongkan hari ini?", "Absensi dan logbook " + tgl(t) + " akan dihapus. Masih bisa diurungkan.", "Kosongkan")) coba(async () => { const x = await api("hadir.hapus", { id: r.id }); await beres(x.log, "Dikosongkan"); }); };
}

export async function beranda(r, d) {
  const { kotakAi } = await import("./ai.js"); const k = kotakAi({ kirim: (t, x) => { window.pklTitip = { teks: t, ...x }; pergi("/ai"); } }); $(".tanya-w", r).append(k.el, el('<p class="hati">AI bisa keliru, cek lagi hal penting.</p>')); (await import("./inti.js")).saatPergi(() => k.lepas());
  r.onclick = async (e) => {
    const a = e.target.closest("[data-absen]"); if (a?.dataset.absen === "masuk" && telat()) return lembarHari(KINI(), { baris: null }); if (a) return coba(async () => { const x = await api("hadir.simpan", { tgl: KINI(), status: "hadir", [a.dataset.absen]: jamKini() }); a.classList.add("sukses"); navigator.vibrate?.(18); a.innerHTML = ikon("check") + (a.dataset.absen === "masuk" ? "Selamat bekerja" : "Hati-hati di jalan"); await tunggu(650); pesan(`${a.dataset.absen === "masuk" ? "Masuk" : "Pulang"} jam ${jamKini()}`, urungkan(x.log, segarkan)); segarkan(); }, a);
    if(e.target.closest("[data-agenda]"))(await import("./agenda.js")).aturJadwal();
    if (e.target.closest("[data-hari]")) lembarHari(KINI(), { baris: d.hari }); if (e.target.closest("[data-foto]")) (await import("./unggah.js")).pilihFoto(); if (e.target.closest("[data-catatan]")) coba(async () => pergi("/catatan?id=" + (await api("catatan.buat", {})).id));
  };
}

export function absensi(r, d) {
  const h = $(".hal", r), w = $(".wadah", h), peta = new Map(d.baris.map((x) => [x.anggota + x.tgl, x])); let mode = d.tampil, bl = new Date(); if (iso(bl) > APP.selesai) bl = dari(APP.selesai); if (iso(bl) < APP.mulai) bl = dari(APP.mulai); bl.setDate(1);
  const kk = d.kurang.absen.filter((t) => t !== KINI()), lama = d.kurang.ttd.length;
  $(".ingat", h).innerHTML = (kk.length ? `<div class="ingatan">${ikon("calendar")}<span class="isi2"><b>${kk.length} hari</b> belum diabsen</span><button class="tb kcl" data-lengkapi>Lengkapi</button></div>` : "") + (lama && APP.saya.ttd ? `<div class="ingatan">${ikon("signature")}<span class="isi2"><b>${lama} hari</b> belum kamu tanda tangani</span><button class="tb kcl" data-ttd>Tanda tangani</button></div>` : "");
  const gambar = (arah = 0) => {
    const y = bl.getFullYear(), m = bl.getMonth(), awal = iso(new Date(y, m, 1)), akhir = iso(new Date(y, m + 1, 0)), kini = KINI(); $(".navbln b", h).textContent = tgl(awal, "bulan"); $('[data-b="-1"]', h).disabled = awal <= APP.mulai; $('[data-b="1"]', h).disabled = akhir >= APP.selesai;
    const semua = hariKerja(awal, akhir, true); let x;
    if (mode === "saya") {
      const geser = (dari(semua[0]).getDay() + 6) % 7; x = `<div class="bulan">${["Senin", "Selasa", "Rabu", "Kamis", "Jumat"].map((n) => `<span>${hp() ? n.slice(0, 3) : n}</span>`).join("")}${"<i></i>".repeat(geser)}${semua.map((t) => { const b = peta.get(saya + t), lb = APP.libur[t], luar = t < APP.mulai || t > APP.selesai, nanti = t > kini, n = +t.slice(8);
        const k = luar || (nanti && !lb) ? "nanti" : lb && !b ? "libur" : !b ? (t === kini ? "" : "kurang2") : b.status === "hadir" && !b.keluar && t < kini ? "kurang2" : ""; const s = b ? (b.status !== "hadir" ? b.status[0].toUpperCase() + b.status.slice(1) : hp() ? b.masuk : `${b.masuk} – ${b.keluar || "…"}`) : lb ? "Libur" : luar || nanti ? "" : t === kini ? "Isi" : "Kosong";
        return `<${luar || nanti ? "div" : "button"} class="hari ${k} ${t === kini ? "kini" : ""}" data-t="${t}" aria-label="${tgl(t)}, ${s || "belum"}"><b>${n}</b><small class="potong">${s}</small>${b?.status === "hadir" && b.kegiatan ? `<span class="tnd">${ikon("check")}</span>` : b?.status === "hadir" && t < kini ? '<span class="tnd"><i></i></span>' : ""}</${luar || nanti ? "div" : "button"}>`; }).join("")}</div>`;
    } else x = `<div class="timtab"><div class="br kpl"><span></span>${APP.tim.map((o) => `<span class="potong" style="text-align:center">${esc(o.panggil)}</span>`).join("")}</div>${semua.filter((t) => t >= APP.mulai && t <= APP.selesai && t <= kini).reverse().map((t, i, a) => `${i && dari(t).getDay() === 5 ? '<div class="mgg"></div>' : ""}<div class="br"><span class="redup">${hp() ? tgl(t, "pendek") : tgl(t, "sedang").replace(",", "")}</span>${APP.tim.map((o) => { const b = peta.get(o.id + t); return b ? `<button class="sel ${b.status !== "hadir" ? "z" : !b.keluar && t < kini ? "x" : ""}" data-t="${t}" data-o="${o.id}">${b.status !== "hadir" ? b.status[0].toUpperCase() + b.status.slice(1) : hp() ? b.masuk : `${b.masuk} – ${b.keluar || "…"}`}</button>` : `<button class="sel ${APP.libur[t] ? "z" : "x"}" data-t="${t}" data-o="${o.id}" aria-label="${esc(o.panggil)} ${tgl(t)} kosong">${APP.libur[t] ? "Libur" : "–"}</button>`; }).join("")}</div>`).join("") || '<p class="pudar" style="padding:30px 0;text-align:center">Belum ada hari di bulan ini.</p>'}</div>`;
    w.innerHTML = x + (mode === "saya" ? `<p class="legenda"><span>${ikon("check", "k")}Logbook terisi</span><span><i></i>Logbook kosong</span><span><i class="k"></i>Belum diabsen</span></p>` : ""); w.style.setProperty("--dx", arah * 26 + "px"); w.classList.remove("geserin"); void w.offsetWidth; if (arah) w.classList.add("geserin");
  };
  segmen($("[data-seg]", h), mode, (v) => { mode = v; setelUrl(v === "tim" ? "/absensi?tampil=tim" : "/absensi"); gambar(); }); gambar();
  const pindah = (n) => { bl.setMonth(bl.getMonth() + n); gambar(n); }; let x0 = null, y0; w.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true }); w.addEventListener("touchend", (e) => { const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 60 && Math.abs(dy) < 50) { const n = dx < 0 ? 1 : -1; if (!$(`[data-b="${n}"]`, h).disabled) pindah(n); } }, { passive: true });
  h.onclick = (e) => { const b = e.target.closest("[data-b]"), t = e.target.closest("button[data-t]"); if (b) pindah(+b.dataset.b); if (t) { const o = +(t.dataset.o || saya); lembarHari(t.dataset.t, { anggota: o, baris: peta.get(o + t.dataset.t) || null }); } if (e.target.closest("[data-ttd]")) coba(async () => { const x = await api("hadir.ttd"); pesan(`${x.jumlah} hari ditandatangani`); segarkan(); }); if (e.target.closest("[data-lengkapi]")) lengkapi(kk); };
  $("[data-ekspor]").onclick = (e) => { const b = iso(bl).slice(0, 7), n = tgl(iso(bl), "bulan"); menu(e.currentTarget, [{ ikon: "table", teks: "Excel satpam, " + n, jalankan: () => (location.href = "/excel?bulan=" + b) }, { ikon: "table", teks: "Excel satpam, semua", jalankan: () => (location.href = "/excel") }, "-", { ikon: "printer", teks: "Cetak absensi satpam", jalankan: () => pergi("/berkas?b=satpam") }, { ikon: "file-text", teks: "Presensi format kampus", jalankan: () => pergi("/berkas?b=presensi") }], { kanan: true }); };
}
function lengkapi(kk) {
  const p = new Set(kk), w = el(`<div><p class="redup" style="margin-bottom:14px">Pilih hari yang memang kamu hadir. Jamnya diisi sesuai jadwal (${APP.jam[0]} – ${APP.jam[1]}), kegiatannya bisa ditulis nanti.</p><div class="lkp">${kk.map((t) => `<button type="button" class="cip on" data-t="${t}">${tgl(t, "sedang")}</button>`).join("")}</div></div>`);
  const l = lembar({ judul: "Lengkapi hari kosong", isi: w, lebar: 480, kaki: `<button class="tb polos a">Lepas semua</button><span class="sp hanya-pc"></span><button class="tb utm s"></button>` }), s = $(".s", l.el), hit = () => { s.textContent = p.size ? `Isi ${p.size} hari` : "Pilih hari"; s.disabled = !p.size; $(".a", l.el).textContent = p.size ? "Lepas semua" : "Pilih semua"; }; hit();
  w.onclick = (e) => { const b = e.target.closest("[data-t]"); if (!b) return; p.has(b.dataset.t) ? p.delete(b.dataset.t) : p.add(b.dataset.t); b.classList.toggle("on"); hit(); }; $(".a", l.el).onclick = () => { const k = !p.size; for (const t of kk) k ? p.add(t) : p.delete(t); $$("[data-t]", w).forEach((b) => b.classList.toggle("on", k)); hit(); };
  s.onclick = () => coba(async () => { const x = await api("hadir.banyak", { tgl: [...p] }); l.tutup(); pesan(`${x.jumlah} hari terisi`); segarkan(); }, s);
}

export function logbook(r, d) {
  const h = $(".hal", r), w = $(".wadah", h), punyaku = d.a === saya; let sar = "semua"; const peta = new Map(d.baris.map((x) => [x.tgl, x])), kini = KINI();
  $(".orang", h).innerHTML = APP.tim.map((o) => `<a class="cip ${o.id === d.a ? "on" : ""}" href="/logbook${o.id === saya ? "" : "?a=" + o.id}">${esc(o.id === saya ? "Punyaku" : o.panggil)}</a>`).join("");
  const hr = [...new Set([...hariKerja(APP.mulai, kini < APP.selesai ? kini : APP.selesai), ...peta.keys()])].sort().reverse(), kosong = (t) => { const b = peta.get(t); return !b || (b.status === "hadir" && !b.kegiatan.trim()); }; const nk = hr.filter((t) => t !== kini && kosong(t)).length;
  $(".saring", h).innerHTML = `<button class="cip on" data-s="semua">Semua</button><button class="cip" data-s="kosong">Belum diisi${nk ? ` <span class="angka">${nk}</span>` : ""}</button>`; $(".saring", h).style.marginBottom = "6px";
  const gambar = () => { let mg = ""; const x = hr.filter((t) => sar === "semua" || kosong(t)).map((t) => { const b = peta.get(t), s = dari(t); s.setDate(s.getDate() - ((s.getDay() + 6) % 7)); const m = iso(s), kpl = m !== mg ? `<div class="mgu">${tgl(m, "pendek")} – ${(s.setDate(s.getDate() + 4), tgl(iso(s), "pendek"))}</div>` : ""; mg = m; const T = punyaku ? "button" : "div"; return `${kpl}<${T} class="lb ${kosong(t) ? "blm" : ""}" data-t="${t}"><span class="tg"><b>${+t.slice(8)}</b><small>${tgl(t, "hari").slice(0, 3)}</small></span><p>${b && b.status !== "hadir" ? `${b.status[0].toUpperCase() + b.status.slice(1)}${b.ket ? ", " + esc(b.ket) : ""}. ` : ""}${b?.kegiatan ? esc(b.kegiatan) : b && b.status !== "hadir" ? "" : b ? "Kegiatan belum ditulis" : "Belum diisi"}</p><span class="jm">${b?.masuk ? `${b.masuk} – ${b.keluar || "…"}` : ""}</span></${T}>`; }).join(""); w.innerHTML = x || `<div class="kosong-hal">${ikon("circle-check")}<b>Semua sudah terisi</b><p>Tidak ada logbook yang kosong.</p></div>`; w.style.animation = "none"; void w.offsetWidth; w.style.animation = "naik .36s var(--halus)"; };
  let dok = null; const mode = async (v) => { h.classList.toggle("mode-dok", v === "dokumen"); $(".dok", h).hidden = v !== "dokumen"; if (v === "dokumen" && !dok) { dok = true; const modul=await import("./dokumen.js"); if(!h.isConnected)return; modul.dokumen($(".dok", h), d, { gulir: r, punyaku, peta, lembarHari }); } };
  const awal = d.tgl ? "ringkas" : simpanan.ambil("logbook", "dokumen"); segmen($("[data-mode]", h), awal, (v) => { simpanan.taruh("logbook", v); if (v === "ringkas" && dok) return dok = null, segarkan(); mode(v); }); mode(awal);
  gambar(); h.onclick = (e) => { const s = e.target.closest("[data-s]"), t = e.target.closest("button[data-t]"); if (s) { sar = s.dataset.s; $$("[data-s]", h).forEach((x) => x.classList.toggle("on", x === s)); gambar(); } if (t) lembarHari(t.dataset.t, { baris: peta.get(t.dataset.t) || null }); };
  if (d.tgl) { const x = $(`[data-t="${d.tgl}"]`, w); if (x) { x.scrollIntoView({ block: "center" }); x.classList.add("tandai"); } setelUrl("/logbook"); }
}
