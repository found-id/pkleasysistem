// Inti antarmuka: navigasi tanpa muat ulang, lapisan (lembar/menu), pilihan tanggal & jam, pesan, dan pintasan.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const ikon = (n, k = "") => `<svg class="i ${k}" aria-hidden="true"><use href="/aset/ikon.svg#${n}"/></svg>`;
export const el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstElementChild; };
export const hp = () => matchMedia("(max-width: 820px)").matches;
export const sentuh = () => matchMedia("(pointer: coarse)").matches;
export const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
export const tunda = (f, ms) => { let t; const g = (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; g.batal = () => clearTimeout(t); return g; };
export const simpanan = { ambil(k, d) { try { return JSON.parse(localStorage.getItem("pkl." + k)) ?? d; } catch { return d; } }, taruh(k, v) { try { localStorage.setItem("pkl." + k, JSON.stringify(v)); } catch {} } };
export const APP = JSON.parse($("#app-data")?.textContent || "{}");

// ---------- tanggal ----------
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"], BLN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const dari = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const tgl = (s, b = "panjang") => { if (!s) return ""; const d = dari(s), h = HARI[d.getDay()], n = BLN[d.getMonth()]; return { hari: h, bulan: `${n} ${d.getFullYear()}`, bln: n.slice(0, 3), pendek: `${d.getDate()} ${n.slice(0, 3)}`, sedang: `${h.slice(0, 3)}, ${d.getDate()} ${n.slice(0, 3)}`, panjang: `${h}, ${d.getDate()} ${n} ${d.getFullYear()}` }[b]; };
export const lalu = (t) => { const s = Date.now() / 1000 - t; if (s < 60) return "baru saja"; if (s < 3600) return `${Math.floor(s / 60)} mnt lalu`; if (s < 86400 && new Date(t * 1000).getDate() === new Date().getDate()) return `${Math.floor(s / 3600)} jam lalu`; return tgl(iso(new Date(t * 1000)), "pendek"); };
export const jamKini = () => new Date().toTimeString().slice(0, 5);

// ---------- server ----------
export async function api(n, d = {}, o = {}) {
  let r;
  try { r = await fetch("/api/" + n, { method: "POST", headers: { "X-PKL": "1", ...(d instanceof FormData ? {} : { "Content-Type": "application/json" }) }, body: d instanceof FormData ? d : JSON.stringify(d), signal: o.signal, keepalive: o.keepalive }); }
  catch (e) { if (e.name === "AbortError") throw e; const g = new Error("Tidak ada koneksi. Coba lagi."); g.jaringan = true; throw g; }
  const j = await r.json().catch(() => ({ galat: "Jawaban server tidak terbaca." }));
  if (j.masuk && location.pathname !== "/masuk") location.href = "/masuk?ke=" + encodeURIComponent(location.pathname + location.search);
  if (!r.ok) throw Object.assign(new Error(j.galat || "Ada yang salah."), { kode: r.status });
  const perubahan = r.headers.get("X-Denyut");
  if (perubahan) terima(JSON.parse(perubahan), true);
  if (n === "jadwal.simpan") pasangAlarm(j.baris);
  return j;
}
/** Jalankan aksi, tampilkan galatnya sebagai pesan. */
export async function coba(f, tombol) { if (tombol) tombol.disabled = true; try { return await f(); } catch (e) { if (e.name !== "AbortError") pesan(e.message, { ikon: "triangle-alert" }); return null; } finally { if (tombol) tombol.disabled = false; } }

// ---------- pesan singkat ----------
let wadah;
export function pesan(t, o = {}) {
  wadah ??= document.body.appendChild(el('<div class="pesan-wadah" role="status" aria-live="polite"></div>'));
  while (wadah.children.length > 1) wadah.firstChild.remove();
  const p = el(`<div class="pesan">${ikon(o.ikon || "circle-check", "k")}<span class="potong">${esc(t)}</span>${o.aksi ? `<button>${esc(o.aksi)}</button>` : ""}</div>`);
  const tutup = () => { p.classList.add("pergi"); setTimeout(() => p.remove(), 220); };
  if (o.aksi) $("button", p).onclick = () => { tutup(); o.jalankan(); };
  wadah.append(p); setTimeout(tutup, o.lama || (o.aksi ? 6000 : 2600)); return tutup;
}
export const urungkan = (log, sesudah) => ({ aksi: "Urungkan", jalankan: () => coba(async () => { await api("log.urung", { id: log }); pesan("Dikembalikan"); sesudah?.(); }) });

// ---------- lapisan. Tombol kembali di HP menutup lapisan teratas, bukan meninggalkan halaman ----------
const lapis = []; let abaikanPop = 0;
function pasangLapis(tutup) { const l = { tutup }; lapis.push(l); history.pushState({ ...history.state, lapis: lapis.length }, ""); return () => { const i = lapis.indexOf(l); if (i < 0) return; lapis.splice(i, 1); if (!l.dariKembali && !l.diam) { abaikanPop++; history.back(); } }; }
/** Pemilih berkas; ditempel ke halaman supaya Safari di iPhone tidak membuangnya sebelum foto dipilih. */
export function ambilBerkas(accept, jalankan, o = {}) { document.querySelector("#ambil")?.remove(); const i = el(`<input type="file" id="ambil" hidden accept="${accept}" ${o.banyak === false ? "" : "multiple"}>`); if (o.kamera) i.setAttribute("capture", "environment"); i.onchange = () => { const f = [...i.files]; i.remove(); if (f.length) jalankan(f); }; document.body.append(i); i.click(); }
export const pasangLapisLuar = (f) => pasangLapis(f);
export const adaLapis = () => lapis.length > 0;
function seretTutup(kotak, pegangan, tutup) {
  let y0 = null, d = 0, t0;
  pegangan.addEventListener("pointerdown", (e) => { if (!hp() || e.target.closest("button,input,a")) return; y0 = e.clientY; t0 = e.timeStamp; d = 0; kotak.style.transition = "none"; pegangan.setPointerCapture(e.pointerId); });
  pegangan.addEventListener("pointermove", (e) => { if (y0 == null) return; d = Math.max(0, e.clientY - y0); kotak.style.transform = `translateY(${d}px)`; });
  const lepas = (e) => { if (y0 == null) return; y0 = null; kotak.style.transition = ""; if (d > 110 || (d > 24 && d / (e.timeStamp - t0) > 0.55)) tutup(); else kotak.style.transform = ""; };
  pegangan.addEventListener("pointerup", lepas); pegangan.addEventListener("pointercancel", lepas);
}
function jebak(k, e) { if (e.key !== "Tab") return; const f = $$('button:not(:disabled),input,textarea,a[href],[tabindex="0"]', k).filter((x) => x.offsetParent); if (!f.length) return; const a = f[0], z = f.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }

export function lembar({ judul = "", isi, kaki, lebar, kelas = "", saatTutup, fokus }) {
  const asal = document.activeElement, tirai = el('<div class="tirai"></div>');
  const k = el(`<div class="lbr ${kelas}" role="dialog" aria-modal="true" tabindex="-1" aria-label="${esc(judul)}"><div class="gagang"></div>${judul ? `<header><b class="potong">${esc(judul)}</b><button class="ib tutup" aria-label="Tutup">${ikon("x")}</button></header>` : ""}<div class="isi"></div></div>`);
  if (lebar) k.style.setProperty("--lebar", lebar + "px");
  const w = $(".isi", k); if (typeof isi === "string") w.innerHTML = isi; else if (isi) w.append(isi);
  if (kaki) { const f = el("<footer></footer>"); typeof kaki === "string" ? (f.innerHTML = kaki) : f.append(...[].concat(kaki)); k.append(f); }
  document.body.append(tirai, k); let selesai = false;
  const lepas = pasangLapis(() => tutup());
  function tutup() { if (selesai) return; selesai = true; lepas(); k.classList.add("pergi"); tirai.classList.add("pergi"); setTimeout(() => { k.remove(); tirai.remove(); }, hp() ? 320 : 210); saatTutup?.(); if (asal?.isConnected && !sentuh()) asal.focus({ preventScroll: true }); }
  tirai.onclick = tutup; const x = $(".tutup", k); if (x) x.onclick = tutup;
  for (const g of [$(".gagang", k), $("header", k)]) if (g) seretTutup(k, g, tutup);
  k.addEventListener("keydown", (e) => { if (e.key === "Escape" && !e.defaultPrevented) { e.stopPropagation(); tutup(); } jebak(k, e); });
  setTimeout(() => { if (k.contains(document.activeElement)) return; const f = fokus && !sentuh() && $(fokus, k); (f || k).focus({ preventScroll: true }); }, 30);
  return { el: k, isi: w, tutup };
}
export function yakin(judul, ket, ya = "Hapus", bahaya = true) {
  return new Promise((r) => { let h = false; const l = lembar({ judul, lebar: 400, isi: `<p class="redup">${esc(ket)}</p>`, kaki: `<span class="sp hanya-pc"></span><button class="tb b">Batal</button><button class="tb ${bahaya ? "bhy" : "utm"} y">${esc(ya)}</button>`, saatTutup: () => r(h), fokus: ".b" }); $(".b", l.el).onclick = l.tutup; $(".y", l.el).onclick = () => { h = true; l.tutup(); }; });
}
export function tanyaTeks(judul, o = {}) {
  return new Promise((r) => { let h = null; const l = lembar({ judul, lebar: 400, isi: `<input maxlength="${o.maks || 160}" placeholder="${esc(o.petunjuk || "")}" value="${esc(o.nilai || "")}">`, kaki: `<span class="sp hanya-pc"></span><button class="tb b">Batal</button><button class="tb utm y">${esc(o.ya || "Simpan")}</button>`, saatTutup: () => r(h) }); const i = $("input", l.el); i.focus(); i.select(); const ok = () => { h = i.value.trim() || null; l.tutup(); }; $(".b", l.el).onclick = l.tutup; $(".y", l.el).onclick = ok; i.onkeydown = (e) => { if (e.key === "Enter") ok(); }; });
}

/** Kotak melayang di dekat tombol; di HP jadi lembar dari bawah. */
export function melayang(jangkar, isi, o = {}) {
  const p = el(`<div class="pop ${o.kelas || ""}" tabindex="-1"></div>`), lbh = hp() && !o.tetap; let tirai, selesai = false;
  if (lbh) { p.classList.add("lbh"); p.append(el('<div class="gagang"></div>')); tirai = el('<div class="tirai" style="z-index:69"></div>'); document.body.append(tirai); tirai.onclick = () => tutup(); }
  p.append(isi); document.body.append(p); const lepas = o.tanpaLapis ? () => {} : pasangLapis(() => tutup());
  if (lbh) seretTutup(p, $(".gagang", p), () => tutup());
  else {
    const r = jangkar.getBoundingClientRect ? jangkar.getBoundingClientRect() : jangkar, w = p.offsetWidth, h = p.offsetHeight; let x = o.kanan ? r.right - w : r.left, y = r.bottom + 6;
    if (y + h > innerHeight - 8) y = r.top - h - 6 > 8 ? r.top - h - 6 : Math.max(8, innerHeight - h - 8);
    x = Math.min(Math.max(8, x), innerWidth - w - 8); p.style.left = x + "px"; p.style.top = y + "px"; p.style.setProperty("--ox", r.left + (r.width || 0) / 2 - x + "px"); p.style.setProperty("--oy", y < r.top ? "100%" : "0");
  }
  const luar = (e) => { if (!p.contains(e.target) && !(jangkar.contains?.(e.target) && o.tahan)) { if (jangkar.contains?.(e.target)) { e.preventDefault(); jangkar.addEventListener("click", (c) => { c.stopPropagation(); c.preventDefault(); }, { once: true, capture: true }); } tutup(); } };
  if (!lbh) setTimeout(() => addEventListener("pointerdown", luar, true)); const asal = document.activeElement;
  function tutup() { if (selesai) return; selesai = true; removeEventListener("pointerdown", luar, true); lepas(); p.classList.add("pergi"); tirai?.classList.add("pergi"); setTimeout(() => { p.remove(); tirai?.remove(); }, lbh ? 300 : 130); o.saatTutup?.(); if (!o.tanpaFokus && asal?.isConnected && !sentuh()) asal.focus({ preventScroll: true }); }
  p.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); tutup(); } if (e.key === "ArrowDown" || e.key === "ArrowUp") { const b = $$(".opsi:not(:disabled)", p); if (!b.length) return; e.preventDefault(); const i = b.indexOf(document.activeElement); b.at(e.key === "ArrowDown" ? (i + 1) % b.length : i <= 0 ? -1 : i - 1).focus(); } });
  if (!o.tanpaFokus) p.focus({ preventScroll: true });
  return { el: p, tutup };
}
/** Menu: [{ikon, teks, ket, bahaya, on, jalankan} | "-"] */
export function menu(jangkar, butir, o = {}) {
  const d = el("<div></div>"); let m;
  for (const b of butir.filter(Boolean)) { if (b === "-") { d.append(el('<div class="pemisah"></div>')); continue; } const x = el(`<button class="opsi ${b.bahaya ? "bhy" : ""}">${b.ikon ? ikon(b.ikon) : b.warna ? `<span class="wajah s" style="--w:${b.warna}">${esc(b.teks[0])}</span>` : ""}<span class="t potong">${esc(b.teks)}</span>${b.ket ? `<small>${esc(b.ket)}</small>` : ""}${b.on ? ikon("check", "k") : ""}</button>`); x.onclick = () => { m.tutup(); b.jalankan?.(); }; d.append(x); }
  m = melayang(jangkar, d, o); return m;
}
/** Pengganti <select>: tombol .pilih dengan daftar sendiri. */
export function pilihan(b, daftar, nilai, ubah) {
  const n = daftar.map((x) => (typeof x === "string" ? { v: x, t: x } : x)); let v = nilai;
  const tampil = () => { const x = n.find((y) => y.v === v); b.innerHTML = `${x?.ikon ? ikon(x.ikon, "k") : ""}<span class="t potong">${esc(x?.t ?? "Pilih")}</span>${ikon("chevrons-up-down", "k")}`; };
  b.type = "button"; b.classList.add("pilih"); b.onclick = () => { const m = menu(b, n.map((x) => ({ ikon: x.ikon, teks: x.t, ket: x.ket, on: x.v === v, jalankan: () => { v = x.v; tampil(); ubah?.(v); } }))); if (!hp()) m.el.style.minWidth = b.offsetWidth + "px"; };
  tampil(); return { get nilai() { return v; }, set nilai(x) { v = x; tampil(); } };
}
export function kalender(nilai, ubah, o = {}) {
  const k = el('<div class="kal"></div>'); let c = dari(nilai || iso(new Date())); c.setDate(1); const kini = iso(new Date());
  const gambar = () => {
    const y = c.getFullYear(), m = c.getMonth(), awal = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(); let h = ["S", "S", "R", "K", "J", "S", "M"].map((x) => `<span>${x}</span>`).join("") + "<i></i>".repeat(awal);
    for (let i = 1; i <= n; i++) { const t = iso(new Date(y, m, i)), w = new Date(y, m, i).getDay(); h += `<button type="button" data-t="${t}" class="${t === nilai ? "on" : ""} ${t === kini ? "kini" : ""} ${w % 6 ? "" : "mg"}" ${(o.maks && t > o.maks) || (o.min && t < o.min) ? "disabled" : ""}>${i}</button>`; }
    k.innerHTML = `<header><b>${BLN[m]} ${y}</b><button type="button" class="ib" data-g="-1" aria-label="Bulan sebelumnya">${ikon("chevron-left")}</button><button type="button" class="ib" data-g="1" aria-label="Bulan berikutnya">${ikon("chevron-right")}</button></header><div class="g">${h}</div>${o.kosong && nilai ? '<div class="jam-kaki"><button type="button" class="tb kcl polos" data-h>Kosongkan</button></div>' : ""}`;
  };
  k.onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.g) { c.setMonth(c.getMonth() + +b.dataset.g); gambar(); } else if (b.dataset.t) ubah(b.dataset.t); else if ("h" in b.dataset) ubah(""); };
  gambar(); return k;
}
export function pilihTanggal(b, nilai, ubah, o = {}) {
  let v = nilai || ""; const tampil = () => { b.innerHTML = `${ikon("calendar", "k")}<span class="t potong">${v ? tgl(v, o.bentuk || "panjang") : o.petunjuk || "Pilih tanggal"}</span>`; b.classList.toggle("kosong", !v); };
  b.type = "button"; b.classList.add("pilih"); b.onclick = () => { const m = melayang(b, kalender(v, (t) => { v = t; tampil(); m.tutup(); ubah?.(t); }, o)); }; tampil();
  return { get nilai() { return v; }, set nilai(x) { v = x; tampil(); } };
}
export function pilihJam(b, nilai, ubah, o = {}) {
  let v = nilai || ""; const tampil = () => { b.innerHTML = `${ikon("clock", "k")}<span class="t potong angka">${v || o.petunjuk || "--:--"}</span>`; b.classList.toggle("kosong", !v); };
  b.type = "button"; b.classList.add("pilih"); tampil();
  b.onclick = () => {
    let [j, m] = (v || o.saran || jamKini()).split(":").map(Number); const w = el(`<div><div class="roda"><div>${Array.from({ length: 24 }, (_, i) => `<button type="button">${String(i).padStart(2, "0")}</button>`).join("")}</div><b>:</b><div>${Array.from({ length: 60 }, (_, i) => `<button type="button">${String(i).padStart(2, "0")}</button>`).join("")}</div></div><div class="jam-kaki"><button type="button" class="tb kcl polos" data-a="h">Kosong</button><button type="button" class="tb kcl" data-a="k">Sekarang</button><button type="button" class="tb kcl utm" data-a="o">Pakai</button></div></div>`);
    const [rj, rm] = $$(".roda > div", w), mel = melayang(b, w), ke = (r, n, h) => r.scrollTo({ top: n * 40, behavior: h ? "smooth" : "instant" });
    ke(rj, j); ke(rm, m); const baca = () => { j = Math.min(23, Math.max(0, Math.round(rj.scrollTop / 40))); m = Math.min(59, Math.max(0, Math.round(rm.scrollTop / 40))); };
    for (const r of [rj, rm]) r.onclick = (e) => { const x = e.target.closest("button"); if (x) ke(r, [...r.children].indexOf(x), true); };
    const pakai = (x) => { v = x; tampil(); mel.tutup(); ubah?.(x); };
    $(".jam-kaki", w).onclick = (e) => { const a = e.target.dataset.a; if (a === "h") pakai(""); if (a === "k") pakai(jamKini()); if (a === "o") { baca(); pakai(`${String(j).padStart(2, "0")}:${String(m).padStart(2, "0")}`); } };
  };
  return { get nilai() { return v; }, set nilai(x) { v = x; tampil(); } };
}
/** Pilihan berdampingan dengan penanda yang meluncur. */
export function segmen(s, nilai, ubah) {
  if (!$("i", s)) s.append(document.createElement("i"));
  const atur = (v, diam) => { let on; for (const b of $$("button", s)) { const k = b.dataset.v === v; b.classList.toggle("on", k); b.setAttribute("aria-pressed", k); if (k) on = b; } if (on) { const i = $("i", s); if (diam) i.style.transition = "none"; s.style.setProperty("--x", on.offsetLeft + "px"); s.style.setProperty("--l", on.offsetWidth + "px"); if (diam) { i.offsetWidth; i.style.transition = ""; } } };
  s.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || b.classList.contains("on")) return; nilai = b.dataset.v; atur(nilai); ubah?.(nilai); });
  requestAnimationFrame(() => atur(nilai, true)); new ResizeObserver(() => atur(nilai, true)).observe(s); return { get nilai() { return nilai; }, set nilai(v) { nilai = v; atur(v); } };
}
export function saklar(b, ubah) { b.setAttribute("role", "switch"); b.type = "button"; b.addEventListener("click", () => { const v = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", v); ubah?.(v); }); return { get nilai() { return b.getAttribute("aria-checked") === "true"; } }; }

// ---------- Markdown kecil untuk jawaban AI ----------
export function md(s) {
  const kode = []; s = String(s).replace(/```[^\n]*\n([\s\S]*?)(```|$)/g, (_, k) => `\u0001${kode.push(`<pre><code>${esc(k.replace(/\n$/, ""))}</code></pre>`) - 1}\u0001`);
  const b = (t) => esc(t).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[^*\w])\*([^*\s][^*]*?)\*/g, "$1<i>$2</i>").replace(/~~(.+?)~~/g, "<s>$1</s>").replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/(?!\/))[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  const br = s.split("\n"); let h = "", p = [], tumpuk = [];
  const tutupP = () => { if (p.length) h += `<p>${p.map(b).join("<br>")}</p>`; p = []; }, tutupL = (d = 0) => { while (tumpuk.length > d) h += `</li></${tumpuk.pop().t}>`; };
  for (let i = 0; i < br.length; i++) {
    const l = br[i]; let m;
    if ((m = /^\u0001(\d+)\u0001/.exec(l.trim()))) { tutupP(); tutupL(); h += kode[m[1]]; }
    else if ((m = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(l))) { tutupP(); const d = m[1].length, t = /\d/.test(m[2]) ? "ol" : "ul"; while (tumpuk.length && tumpuk.at(-1).d > d) h += `</li></${tumpuk.pop().t}>`; if (tumpuk.length && tumpuk.at(-1).d === d) h += "</li><li>"; else { h += `<${t}${t === "ol" ? ` start="${parseInt(m[2])}"` : ""}><li>`; tumpuk.push({ d, t }); } h += b(m[3]).replace(/^\[( |x)\]/i, (_, x) => (x === " " ? "☐" : "☑")); }
    else if ((m = /^#{1,6}\s+(.*)/.exec(l))) { tutupP(); tutupL(); h += `<h3>${b(m[1])}</h3>`; }
    else if (/^\s*\|.*\|\s*$/.test(l) && /^\s*\|[\s:|-]+\|\s*$/.test(br[i + 1] || "")) { tutupP(); tutupL(); const sel = (x) => x.trim().slice(1, -1).split("|"); h += `<table><tr>${sel(l).map((x) => `<th>${b(x.trim())}</th>`).join("")}</tr>`; for (i += 2; i < br.length && /^\s*\|/.test(br[i]); i++) h += `<tr>${sel(br[i]).map((x) => `<td>${b(x.trim())}</td>`).join("")}</tr>`; i--; h += "</table>"; }
    else if ((m = /^>\s?(.*)/.exec(l))) { tutupP(); tutupL(); h += `<blockquote>${b(m[1])}</blockquote>`; }
    else if (/^\s*(---+|\*\*\*+)\s*$/.test(l)) { tutupP(); tutupL(); }
    else if (!l.trim()) { tutupP(); if (!/^\s*([-*+]|\d+[.)])\s/.test(br[i + 1] || "")) tutupL(); }
    else if (tumpuk.length && /^\s+/.test(l)) h += "<br>" + b(l.trim());
    else { tutupL(); p.push(l); }
  }
  tutupP(); tutupL(); return h;
}

// ---------- batang gulir yang sembunyi sendiri (perilaku Bukamalas) ----------
function gulir() {
  const jam = new WeakMap(); let dekat = null;
  const tampil = (x, ms = 900) => { x.classList.remove("sb-off"); x.classList.add("sb-on"); clearTimeout(jam.get(x)); jam.set(x, setTimeout(() => x !== dekat && sembunyi(x), ms)); };
  const sembunyi = (x) => { if (!x.classList.contains("sb-on")) return; x.classList.add("sb-off"); x.classList.remove("sb-on"); setTimeout(() => x.classList.remove("sb-off"), 380); };
  document.addEventListener("scroll", (e) => e.target instanceof Element && tampil(e.target), { capture: true, passive: true }); if (sentuh()) return;
  let f = 0; document.addEventListener("mousemove", (e) => { if (f) return; f = requestAnimationFrame(() => { f = 0; let k = null; for (let x = e.target; x instanceof Element && x !== document.documentElement; x = x.parentElement) { if (x.scrollHeight > x.clientHeight + 1) { const r = x.getBoundingClientRect(); if (e.clientX >= r.right - 16 && e.clientX <= r.right && /(auto|scroll)/.test(getComputedStyle(x).overflowY)) { k = x; break; } } } if (k === dekat) return; const l = dekat; dekat = k; if (l) tampil(l, 400); if (k) { k.classList.remove("sb-off"); k.classList.add("sb-on"); } }); }, { passive: true });
}
function petunjuk() {
  if (sentuh()) return; let t, k; const hilang = () => { clearTimeout(t); k?.remove(); k = null; };
  document.addEventListener("mouseover", (e) => { const b = e.target.closest?.("[data-tip]"); hilang(); if (!b) return; t = setTimeout(() => { if (!b.isConnected) return; k = document.body.appendChild(el(`<div class="tip">${esc(b.dataset.tip)}</div>`)); const r = b.getBoundingClientRect(), y = r.bottom + 7; k.style.left = Math.min(Math.max(6, r.left + r.width / 2 - k.offsetWidth / 2), innerWidth - k.offsetWidth - 6) + "px"; k.style.top = (y + 30 > innerHeight ? r.top - 32 : y) + "px"; }, 420); }); document.addEventListener("pointerdown", hilang, true); document.addEventListener("keydown", hilang, true); document.addEventListener("scroll", hilang, true);
}

// ---------- navigasi ----------
const MOD = { kalender:"agenda", tim:"tim", lainnya:"lainnya", wa:"lainnya", laporan:"lainnya", beranda: "hari", absensi: "hari", logbook: "hari", galeri: "galeri", catatan: "catatan", ai: "ai", berkas: "berkas", proyek: "lain", log: "lain", pengaturan: "lain", situs: "situs" };
let bersih = [], urutan = 0; const siap = new Map();
const penulis = new Set();
export function sebelumPergi(f){penulis.add(f);saatPergi(()=>penulis.delete(f))}
export const saatPergi = (f) => bersih.push(f);
export const halaman = () => document.body.dataset.h;
const ambil = (u) => { const k = siap.get(u); if (k && Date.now() - k.w < 8000) return k.p; const p = fetch(u, { headers: { "X-Nav": "1" } }).then(async (r) => { if (!r.ok || r.redirected && new URL(r.url).pathname === "/masuk") throw 0; return r.text(); }); p.catch(() => siap.delete(u)); siap.set(u, { p, w: Date.now() }); return p; };
export async function mulai() { const h = halaman(), d = JSON.parse($("#data")?.textContent || "{}"), n = urutan; if (!MOD[h]) return; const m = await import(`./${MOD[h]}.js`); if (n === urutan) m[h]?.($("#isi"), d); }
export async function pergi(u, o = {}) {
  const url = new URL(u, location.href), n = ++urutan; if (url.origin !== location.origin) return void (location.href = u);
  if(penulis.size){
    const hasil=await Promise.all([...penulis].map(f=>f()));
    if(n!==urutan||hasil.includes(false))return;
  }
  if(url.pathname==="/logbook")siap.delete(url.pathname+url.search);
  const adaL = lapis.length; for (const l of [...lapis]) { l.diam = true; l.tutup(); }
  document.body.classList.add("memuat");
  let t; try { if (o.segar) siap.delete(url.pathname + url.search); t = await ambil(url.pathname + url.search); } catch { return void (location.href = u); } if (n !== urutan) return;
  const d = new DOMParser().parseFromString(t, "text/html"); if (!$("#isi", d)) return void (location.href = u); siap.clear();
  const ganti = () => {
    for (const f of bersih.splice(0)) try { f(); } catch (e) { console.error(e); }
    const gulirLama = o.segar ? $("#isi").scrollTop : 0;
    Object.assign(APP, JSON.parse($("#app-data",d).textContent));
    $("#isi").replaceWith($("#isi", d)); $("#data").replaceWith($("#data", d)); $(".atas").replaceWith($(".atas", d)); document.title = d.title; document.body.dataset.h = d.body.dataset.h;
    for (const a of $$("[data-nav]")) a.classList.toggle("on", !!$(`.${a.closest(".bawah")?"bawah":"sisi"} [data-nav="${a.dataset.nav}"].on`,d)); for (const x of $$("[data-hitung]")) { const y = $(`[data-hitung="${x.dataset.hitung}"]`, d); x.textContent = y?.textContent || ""; x.classList.toggle("sembunyi", !x.textContent); }
    if (!o.kembali) history[adaL || o.ganti || o.segar ? "replaceState" : "pushState"]({}, "", url); if (gulirLama) $("#isi").scrollTop = gulirLama; dispatchEvent(new Event("pkl:halaman"));
  };
  if (document.startViewTransition && !o.segar && document.visibilityState === "visible") { const v = document.startViewTransition(ganti); v.ready.catch(() => {}); v.finished.catch(() => {}); await v.updateCallbackDone; } else ganti();
  try { await mulai(); } finally { document.body.classList.remove("memuat"); }
}
export const segarkan = () => pergi(location.pathname + location.search, { segar: true });
export function setelUrl(u) { history.replaceState(history.state, "", u); }
let jalurKini = location.pathname + location.search;
addEventListener("pkl:halaman", () => (jalurKini = location.pathname + location.search));
addEventListener("popstate", () => { if (abaikanPop) { abaikanPop--; return; } if (lapis.length) { const l = lapis.at(-1); l.dariKembali = true; l.tutup(); return; } if (location.pathname + location.search !== jalurKini) pergi(location.href, { kembali: true }); });

function pintasan(e) {
  const m = e.ctrlKey || e.metaKey; if (m && e.key.toLowerCase() === "k") { e.preventDefault(); cari(); } if (m && e.key.toLowerCase() === "j") { e.preventDefault(); bukaAi(); }
}
export function cari() {
  if ($(".cari-lbr")) return; const w = el(`<div class="cari-lbr"><div class="cari-in">${ikon("search")}<input placeholder="Cari catatan, logbook, atau halaman" enterkeyhint="search"></div><div class="cari-hsl"></div></div>`); const l = lembar({ isi: w, lebar: 560, kelas: "cari-lbr" }), i = $("input", w), h = $(".cari-hsl", w); l.isi.style.padding = 0; i.focus();
  const hal = [["calendar","Kalender","/kalender"],["chat","Chat Team","/tim"],["message-square","Bot WA","/wa"],["dislike","Laporan AI","/laporan"],["house", "Beranda", "/beranda"], ["calendar-check", "Absensi", "/absensi"], ["book", "Logbook", "/logbook"], ["images", "Galeri", "/galeri"], ["note", "Catatan", "/catatan"], ["file-text", "Berkas", "/berkas"], ["box", "Proyek", "/proyek"], ["sparkles", "Asisten AI", "/ai"], ["log", "Log aktivitas", "/log"], ["settings", "Pengaturan", "/pengaturan"]]; let n = 0;
  const isi = async () => { const q = i.value.trim(), k = ++n; let r = hal.filter((x) => x[1].toLowerCase().includes(q.toLowerCase())).map(([a, b, c]) => ({ ikon: a, judul: b, url: c, ket: "" })); const gambar = () => { h.innerHTML = r.map((x, j) => `<a class="opsi ${j ? "" : "on"}" href="${esc(x.url)}">${ikon(x.ikon)}<span class="t potong">${esc(x.judul)}</span><small>${esc(x.ket)}</small></a>`).join("") + (q ? `<button class="opsi" data-ai>${ikon("sparkles")}<span class="t potong">Tanya AI: ${esc(q)}</span></button>` : ""); }; gambar(); if (q.length > 1) { try { const s = await api("cari", { cari: q }); if (k === n) { r = [...r, ...s.hasil]; gambar(); } } catch {} } };
  i.oninput = tunda(isi, 90); isi(); h.onclick = (e) => { if (e.target.closest("[data-ai]")) { const q = i.value.trim(); l.tutup(); setTimeout(() => bukaAi(q), 60); } };
  i.onkeydown = (e) => { const o = $$(".opsi", h), a = o.findIndex((x) => x.classList.contains("on")); if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); o[a]?.classList.remove("on"); const b = o.at((a + (e.key === "ArrowDown" ? 1 : -1)) % o.length); b?.classList.add("on"); b?.scrollIntoView({ block: "nearest" }); } if (e.key === "Enter") o[a]?.click(); };
}

// ---------- panel AI di samping, ada di semua halaman ----------
let panel;
export async function bukaAi(teks, kirimkan = true) {
  const { Asisten } = await import("./ai.js"); const a = $(".app");
  if (halaman() === "ai") { if (teks) dispatchEvent(new CustomEvent("pkl:tanya", { detail: teks })); return; }
  if (!teks && a.classList.contains("ai-buka")) return tutupAi();
  panel ??= new Asisten($(".panel-ai > .dlm"), { panel: true }); a.classList.add("ai-buka"); if (!hp()) simpanan.taruh("ai", true); else lepasAi ??= pasangLapis(() => tutupAi());
  if (teks) kirimkan ? panel.kirim(teks) : panel.isiKotak(teks); else setTimeout(() => !sentuh() && panel.fokus(), 200);
}
let lepasAi; export function tutupAi() { $(".app").classList.remove("ai-buka"); simpanan.taruh("ai", false); const l = lepasAi; lepasAi = null; l?.(); }

// ---------- mulai ----------
async function kameraCepat() {
  const {pilihFoto}=await import("./unggah.js");
  pilihFoto({kamera:true});
}
export function tambahCepat(j) {
  const catatan = folder => coba(async () => pergi("/catatan?id=" + (await api("catatan.buat", {induk: window.pklCatatan?.()?.induk || 0, folder})).id));
  const agenda = async () => (await import("./agenda.js")).aturJadwal(new URLSearchParams(location.search).get("tgl") || undefined);
  const foto = () => $(".atas [data-g=unggah]")?.click();
  const aksi = {
    beranda: [["calendar-check","Absensi hari ini", async () => (await import("./hari.js")).lembarHari(iso(new Date()))], ["calendar","Jadwal", agenda], ["note","Catatan baru", () => catatan(0)]],
    kalender: [["calendar","Jadwal baru", agenda], ["calendar-check","Isi absensi", async () => (await import("./hari.js")).lembarHari(new URLSearchParams(location.search).get("tgl") || iso(new Date()))]],
    catatan: [["note","Catatan baru", () => $('[data-p="catatan"]').click()], ["folder-plus","Folder baru", () => $('[data-p="folder"]').click()]],
    proyek: [["box","Proyek baru", () => $(".atas [data-baru]")?.click()]],
    galeri: [["upload","Unggah foto atau video", foto], ["camera","Ambil foto", kameraCepat], ["video","Rekam video", async () => (await import("./unggah.js")).pilihFoto({rekam:true})]],
  };
  if (aksi[halaman()]) return menu(j, aksi[halaman()].map(([ikon,teks,jalankan])=>({ikon,teks,jalankan})));
  menu(j, [{ ikon:"calendar", teks:"Jadwal atau rencana", jalankan:async()=> (await import("./agenda.js")).aturJadwal() }, { ikon: "calendar-check", teks: "Absen hari ini", jalankan: async () => (await import("./hari.js")).lembarHari(iso(new Date())) }, { ikon: "image-plus", teks: "Unggah foto atau video", jalankan: async () => (await import("./unggah.js")).pilihFoto() }, { ikon: "camera", teks: "Ambil foto", jalankan: async () => (await import("./unggah.js")).pilihFoto({ kamera: true }) }, { ikon: "file-plus", teks: "Catatan baru", jalankan: () => coba(async () => pergi("/catatan?id=" + (await api("catatan.buat", {})).id)) }, { ikon: "sparkles", teks: "Tanya AI", jalankan: () => bukaAi() }]);
}
export function setTema(t) { document.documentElement.dataset.tema = t; document.cookie = `tema=${t};path=/;max-age=31536000;samesite=lax`; }
if ($(".app")) {
  history.replaceState({}, ""); gulir(); petunjuk(); addEventListener("keydown", pintasan);
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a"); if (a && !e.defaultPrevented && e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && a.origin === location.origin && !a.target && !a.hasAttribute("download") && !/^\/(word|excel|cadangan|cetak|lampiran|m)\b/.test(a.pathname) && a.pathname !== "/") { e.preventDefault(); pergi(a.href); }
    const b = e.target.closest("[data-klik]"); if (b) ({ ai: () => bukaAi(), cari, tambah: () => tambahCepat(b), ciut: () => { const c = $(".app").classList.toggle("ciut"); document.cookie = `ciut=${c ? 1 : 0};path=/;max-age=31536000;samesite=lax`; }, notif: () => coba(notifikasi), kamera: kameraCepat })[b.dataset.klik]?.();
  });
  for (const j of ["pointerenter", "touchstart"]) document.addEventListener(j, (e) => { const a = e.target.closest?.("a[data-nav]"); if (a && !a.classList.contains("on")) ambil(a.pathname + a.search).catch(() => {}); }, { capture: true, passive: true });
  // Papan ketik HP: diukur dari tinggi layar yang benar-benar terlihat, bukan dari fokus saja.
  // Fokus bisa tertinggal saat papan ketik ditutup atau elemennya hilang, dan itu dulu membuat menu bawah lenyap.
  if (sentuh() && window.visualViewport) {
    const v = visualViewport, akar = document.documentElement; let lebar = 0, penuh = 0, f = 0;
    const tulis = (e) => !!e && (e.isContentEditable || e.tagName === "TEXTAREA" || (e.tagName === "INPUT" && !/^(file|checkbox|radio|range|button|submit|color)$/.test(e.type)));
    const ukur = () => {
      f = 0; if (v.scale > 1.05) return; if (innerWidth !== lebar) { lebar = innerWidth; penuh = 0; } penuh = Math.max(penuh, v.height, tulis(document.activeElement) ? 0 : innerHeight);
      const buka = tulis(document.activeElement) && penuh - v.height > 130; document.body.classList.toggle("ketik", buka);
      if (buka) { akar.style.setProperty("--tv", v.height + "px"); akar.style.setProperty("--kb", Math.max(0, innerHeight - v.height - v.offsetTop) + "px"); if (scrollY) scrollTo(0, 0); dispatchEvent(new Event("pkl:ketik")); } else { akar.style.removeProperty("--tv"); akar.style.removeProperty("--kb"); }
    }, nanti = () => (f ||= requestAnimationFrame(ukur));
    v.addEventListener("resize", nanti); v.addEventListener("scroll", nanti); for (const e of ["focusin", "pkl:halaman", "pageshow"]) addEventListener(e, nanti); addEventListener("focusout", () => setTimeout(nanti, 80)); addEventListener("orientationchange", () => { penuh = 0; setTimeout(nanti, 300); }); nanti();
  }
  mulai(); if (simpanan.ambil("ai", false) && !hp() && innerWidth > 1180 && halaman() !== "ai" && halaman() !== "beranda") bukaAi();
}

// Perubahan dari server. Nomor versi respons sendiri tidak perlu dimuat dua kali.
const versiData = {...APP.denyut};
let mengecek = false, suara, perluMuat = false;
const tabelHal = {beranda:"hadir foto proyek jadwal setelan catatan", absensi:"hadir setelan", logbook:"hadir setelan bimbingan revisi seminar", berkas:"hadir bimbingan revisi seminar setelan anggota", proyek:"proyek", log:"log", pengaturan:"setelan anggota ingatan", situs:"setelan foto proyek hadir"};
export function terima(data, sendiri=false) {
  const detail = {};
  for (const [k,v] of Object.entries(data)) {
    const lalu = versiData[k] || 0;
    if (v <= lalu) continue;
    siap.clear(); versiData[k] = v;
    if (!sendiri || v > lalu+1 || ["notif","tim_pesan","jadwal"].includes(k)) detail[k]=1;
  }
  if (!Object.keys(detail).length) return;
  dispatchEvent(new CustomEvent("pkl:denyut",{detail}));
  if (detail.notif || detail.tim_pesan) kabar().catch(()=>{});
  if (tabelHal[halaman()]?.split(" ").some(k=>detail[k])) perluMuat = true;
}
export function pantau(tabel,f) {
  const dengar = e => { if(tabel.split(" ").some(k=>e.detail[k])) f(e.detail); };
  addEventListener("pkl:denyut",dengar);
  saatPergi(()=>removeEventListener("pkl:denyut",dengar));
}
async function periksa(){
  if(document.hidden || mengecek) return;
  mengecek=true;
  try {
    const r=await fetch("/denyut",{cache:"no-store"});
    if(r.ok) terima(await r.json());
    if(perluMuat && !adaLapis() && !$(".gn,.lht") && !document.activeElement.matches("input,textarea,[contenteditable]") && !document.body.matches(".memuat")){
      perluMuat=false; await segarkan();
    }
  } catch {} finally { mengecek=false; }
}
function pasangAlarm(j){
  const ms=j.bunyi*1000-Date.now();
  if(ms>0 && ms<65000) setTimeout(()=>api("jadwal.bunyikan").then(periksa).catch(()=>{}),ms+150);
}
async function kabar(){
  const k="notif."+APP.saya.id, sejak=simpanan.ambil(k,0);
  const {baru,chat}=await api("notif.ambil",{sejak});
  for(const x of $$('[data-hitung="tim"]')) {x.textContent=chat||"";x.classList.toggle("sembunyi",!chat);}
  for(const n of baru){
    if(n.id<=simpanan.ambil(k,0)) continue;
    simpanan.taruh(k,n.id);
    pesan(n.judul,{aksi:"Buka",jalankan:()=>pergi(n.url||"/lainnya")});
    if(n.jenis==="alarm" && suara){
      const g=suara.createGain(); g.gain.value=.12; g.connect(suara.destination);
      for(let i=0;i<4;i++){const s=suara.createOscillator();s.frequency.value=740;s.connect(g);s.start(suara.currentTime+i*.4);s.stop(suara.currentTime+i*.4+.25);}
    }
  }
}
async function notifikasi(){
  const {baris}=await api("notif.daftar");
  lembar({judul:"Notifikasi",isi:baris.map(n=>`<a class="opsi" href="${esc(n.url||'/kalender')}"><span class="t potong">${esc(n.judul)}</span><small>${lalu(n.waktu)}</small></a>`).join("")||"Belum ada notifikasi."});
}
if($(".app")){
  addEventListener("pointerdown",()=>{if(window.AudioContext) suara=new AudioContext();},{once:true});
  addEventListener("pkl:halaman",()=>{perluMuat=false});
  setInterval(periksa,2400); document.addEventListener("visibilitychange",periksa); kabar().catch(()=>{});
}
