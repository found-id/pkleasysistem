const $$ = (s) => [...document.querySelectorAll(s)];
// Muncul halus saat digulir. Tanpa JavaScript semuanya tetap terlihat.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const lihat = new IntersectionObserver((x) => x.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("ya"); lihat.unobserve(e.target); setTimeout(() => e.target.classList.remove("mun", "ya"), 1000); } }), { rootMargin: "0px 0px -6% 0px" });
  $$(".kg, .fo, .pr, .tm").forEach((g) => [...g.children].forEach((c, i) => { if (c.getBoundingClientRect().top < innerHeight) return; c.classList.add("mun"); c.style.setProperty("--d", i % 4); lihat.observe(c); })); document.documentElement.classList.add("js");
}
const d = document.querySelector("#foto-data");
if (d) { const f = JSON.parse(d.textContent), l = document.createElement("dialog"); l.className = "lb"; l.setAttribute("aria-label", "Foto"); l.innerHTML = '<img alt=""><button class="kn l">‹</button><button class="kn r">›</button><button class="kn x">Tutup</button>'; document.body.append(l); const [g, a, b, x] = l.children; a.ariaLabel = "Sebelumnya"; b.ariaLabel = "Berikutnya"; let i = 0; const ke = (n) => { i = (n + f.length) % f.length; g.src = "/m/" + f[i].file; g.alt = f[i].judul; g.style.animation = "none"; void g.offsetWidth; g.style.animation = ""; };
  $$(".fo button").forEach((t) => (t.onclick = () => { ke(+t.dataset.i); l.showModal(); })); a.onclick = () => ke(i - 1); b.onclick = () => ke(i + 1); x.onclick = () => l.close(); l.onclick = (e) => e.target === l && l.close(); l.onkeydown = (e) => { if (e.key === "ArrowLeft") ke(i - 1); if (e.key === "ArrowRight") ke(i + 1); }; let x0; l.ontouchstart = (e) => (x0 = e.touches[0].clientX); l.ontouchend = (e) => { const v = e.changedTouches[0].clientX - x0; if (Math.abs(v) > 50) ke(i + (v < 0 ? 1 : -1)); }; }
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
