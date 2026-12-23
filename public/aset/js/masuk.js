const $ = (s) => document.querySelector(s), siapa = $(".msk-siapa"), f = $(".msk-pin"), i = $(".pin input"), g = $(".msk-galat"); let id = 0, sibuk = false;
const tukar = (a, b) => { const x = () => { a.hidden = true; b.hidden = false; }; document.startViewTransition ? document.startViewTransition(x) : x(); };
const titik = () => document.querySelectorAll(".pin span").forEach((s, n) => { s.classList.toggle("isi", n < i.value.length); s.classList.toggle("kini", n === i.value.length); });
function pilih(b) { id = +b.dataset.id; const w = b.querySelector(".wajah"), k = $(".msk-pin .wajah"); k.style.cssText = w.style.cssText; k.textContent = w.textContent; $(".msk-pin h1").textContent = "Halo, " + b.dataset.nama; i.value = ""; g.textContent = ""; titik(); tukar(siapa, f); setTimeout(() => i.focus(), 60); i.focus(); try { localStorage.setItem("pkl.siapa", id); } catch {} }
$(".msk-orang").onclick = (e) => { const b = e.target.closest("button"); if (b) pilih(b); };
for (const b of [$("[data-balik]"), $(".msk-pin .wajah")]) b.onclick = () => tukar(f, siapa);
i.oninput = async () => {
  i.value = i.value.replace(/\D/g, "").slice(0, 6); titik(); if (i.value.length < 6 || sibuk) return; sibuk = true; f.classList.add("cek");
  try { const r = await fetch("/api/masuk", { method: "POST", headers: { "X-PKL": "1", "Content-Type": "application/json" }, body: JSON.stringify({ anggota: id, pin: i.value }) }), j = await r.json(); if (!r.ok) throw new Error(j.galat); f.classList.add("beres"); setTimeout(() => location.replace(document.body.dataset.ke), 320); }
  catch (e) { g.textContent = e.message === "Failed to fetch" ? "Tidak ada koneksi." : e.message; i.value = ""; titik(); f.classList.remove("cek"); f.classList.add("salah"); navigator.vibrate?.(60); setTimeout(() => f.classList.remove("salah"), 450); i.focus(); sibuk = false; }
};
