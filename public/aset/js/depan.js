const $$ = (s) => [...document.querySelectorAll(s)], tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Ganti gaya Neo Brutalism <-> Bersih. Isinya sama, hanya lembar gaya kedua yang dinyalakan.
const gy = document.querySelector(".gy"), css2 = document.querySelector("#css-bersih"), akar = document.documentElement;
if (gy) gy.onclick = async () => {
  if (gy.disabled) return; gy.disabled = true; const ke = akar.dataset.gaya === "neo" ? "bersih" : "neo";
  const pasang = () => {
    // Tinggi halaman kedua gaya berbeda, jadi bagian yang sedang dibaca dipertahankan di tempatnya.
    const b = $$("main > section").find((x) => x.getBoundingClientRect().bottom > 120), r = b?.getBoundingClientRect(), bagi = r ? Math.min(1, Math.max(0, 68 - r.top) / r.height) : 0, atas = scrollY < 8;
    akar.dataset.gaya = ke; css2.media = ke === "bersih" ? "all" : "not all"; gy.setAttribute("aria-checked", ke === "bersih"); document.querySelector('meta[name="theme-color"]').content = ke === "bersih" ? "#faf9f5" : "#ffc20e";
    if (b && !atas) { const s = b.getBoundingClientRect(); scrollTo({ top: scrollY + s.top - (r.top > 68 ? r.top : 68 - bagi * s.height), behavior: "instant" }); }
  };
  document.cookie = `gaya=${ke};path=/;max-age=31536000;samesite=lax`;
  try {
    if (tenang) pasang();
    else if (document.startViewTransition) {
      const k = gy.getBoundingClientRect(), x = k.left + k.width / 2, y = k.top + k.height / 2, jauh = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)); akar.classList.add("vt");
      const v = document.startViewTransition(pasang); await v.ready; akar.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${jauh}px at ${x}px ${y}px)`] }, { duration: 620, easing: "cubic-bezier(.6, 0, .2, 1)", pseudoElement: "::view-transition-new(root)" }); await v.finished;
    } else { akar.classList.add("ganti"); void akar.offsetWidth; pasang(); await new Promise((r) => setTimeout(r, 420)); }
  } catch { if (akar.dataset.gaya !== ke) pasang(); }
  akar.classList.remove("vt", "ganti"); gy.disabled = false;
};
// Muncul halus saat digulir. Tanpa JavaScript semuanya tetap terlihat.
if (!tenang) {
  const lihat = new IntersectionObserver((x) => x.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("ya"); lihat.unobserve(e.target); setTimeout(() => e.target.classList.remove("mun", "ya"), 1000); } }), { rootMargin: "0px 0px -6% 0px" });
  $$(".kg, .fo, .pr, .tm").forEach((g) => [...g.children].forEach((c, i) => { if (c.getBoundingClientRect().top < innerHeight) return; c.classList.add("mun"); c.style.setProperty("--d", i % 4); lihat.observe(c); })); document.documentElement.classList.add("js");
}
const d = document.querySelector("#foto-data");
if (d) { const f = JSON.parse(d.textContent), l = document.createElement("dialog"); l.className = "lb"; l.setAttribute("aria-label", "Foto"); l.innerHTML = '<img alt=""><video controls playsinline preload="metadata" hidden></video><button class="kn l">‹</button><button class="kn r">›</button><button class="kn x">Tutup</button>'; document.body.append(l); const [g, vid, a, b, x] = l.children; a.ariaLabel = "Sebelumnya"; b.ariaLabel = "Berikutnya"; let i = 0; const ke = (n) => { i = (n + f.length) % f.length; const v = f[i].jenis === "video", m = v ? vid : g; vid.pause(); if (!v) vid.removeAttribute("src"); g.hidden = v; vid.hidden = !v; m.src = "/m/" + f[i].file; if (v) { vid.poster = "/m/k_" + f[i].file; vid.play().catch(() => {}); } g.alt = f[i].judul; m.style.animation = "none"; void m.offsetWidth; m.style.animation = ""; }; l.onclose = () => { vid.pause(); vid.removeAttribute("src"); vid.load(); };
  $$(".fo button").forEach((t) => (t.onclick = () => { ke(+t.dataset.i); l.showModal(); })); a.onclick = () => ke(i - 1); b.onclick = () => ke(i + 1); x.onclick = () => l.close(); l.onclick = (e) => e.target === l && l.close(); l.onkeydown = (e) => { if (e.target === vid) return; if (e.key === "ArrowLeft") ke(i - 1); if (e.key === "ArrowRight") ke(i + 1); }; let x0; l.ontouchstart = (e) => (x0 = e.target === vid ? null : e.touches[0].clientX); l.ontouchend = (e) => { if (x0 == null) return; const v = e.changedTouches[0].clientX - x0; if (Math.abs(v) > 50) ke(i + (v < 0 ? 1 : -1)); }; }
// Peta hari: ketuk satu hari untuk membaca apa yang dikerjakan.
const hd = document.querySelector("#hari-data");
if (hd) {
  const peta = new Map(JSON.parse(hd.textContent).map((x) => [x.t, x])), k = document.querySelector(".pj-i"), [jd, isi] = k.children, tb = $$(".bl button");
  tb.forEach((b) => (b.onclick = () => {
    const x = peta.get(b.dataset.t); tb.forEach((y) => y.classList.toggle("on", y === b)); jd.textContent = x.n;
    isi.replaceChildren(...x.x.flatMap(([n, w, t]) => { const p = document.createElement("p"), s = document.createElement("small"), i = document.createElement("i"); p.textContent = t; i.style.background = w; s.append(i, n); return [p, s]; }));
    isi.className = ""; void isi.offsetWidth; isi.className = "gt"; const r = k.getBoundingClientRect(); if (r.top > innerHeight - 140) k.scrollIntoView({ block: "center", behavior: "smooth" });
  }));
}
