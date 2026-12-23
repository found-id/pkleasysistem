import { $, $$, APP, api, coba, pesan, ikon, el, esc, lalu, lembar, pilihJam, pilihan, saklar, yakin, pantau } from "./inti.js";

export function lainnya(){}
export function keluhan(jawab,tanya="",asal="asisten"){
  const w=el(`<div class="susun"><button></button><textarea rows="4" maxlength="600" placeholder="Bagian mana yang perlu diperbaiki?"></textarea><small>Pertanyaan dan jawaban ini ikut tersimpan. Admin bisa membaca laporan.</small><button class="tb utm">Kirim laporan</button></div>`);
  const alasan=pilihan($("button",w),["Tidak akurat","Tidak lengkap","Tidak sesuai","Lainnya"],"Tidak akurat");
  const l=lembar({judul:"Laporkan jawaban AI",isi:w});
  $(".tb",w).onclick=()=>coba(async()=>{
    await api("laporan.kirim",{alasan:alasan.nilai,ket:$("textarea",w).value,jawab,tanya,asal});
    l.tutup();pesan("Laporan disimpan");
  },$(".tb",w));
}
export function persetujuan(k){
  const status={ya:"Disetujui",batal:"Dibatalkan",gagal:"Gagal dijalankan"};
  const w=el('<div class="sebar putusan"></div>');
  function tampil(s){
    if(status[s]){w.textContent=status[s];return;}
    w.innerHTML='<button class="tb utm">Setujui</button><button class="tb">Batal</button>';
    for(const b of $$("button",w))b.onclick=()=>coba(async()=>{
      for(const x of $$("button",w))x.disabled=true;
      try {tampil((await api("ai.setuju",{id:k.setuju,ya:b.classList.contains("utm")})).keadaan)}
      finally {for(const x of $$("button",w))x.disabled=false}
    });
  }
  tampil(k.keadaan);return w;
}
export function laporan(root){
  const w=$("#laporan",root);
  const muat=()=>coba(async()=>{
    const {baris}=await api("laporan.daftar");
    w.innerHTML=baris.map(x=>`<article class="kartu susun"><div class="sebar"><b>${esc(x.alasan)}</b><small>${esc(x.panggil)} · ${lalu(x.waktu)}</small></div>
      <p>${esc(x.ket)}</p><small>${esc(x.tanya)}</small><div class="kutip">${esc(x.jawab)}</div>
      <div class="sebar"><button class="cip" data-id="${x.id}">${x.keadaan==="baru"?"Tandai selesai":"Selesai · Buka lagi"}</button><button class="ib" data-hapus="${x.id}" aria-label="Hapus">${ikon("trash")}</button></div></article>`).join("")||'<p class="redup">Belum ada laporan. Tekan ikon jempol ke bawah pada jawaban AI untuk membuat laporan.</p>';
    w.onclick=e=>coba(async()=>{
      const b=e.target.closest("button")?.dataset;if(!b)return;
      const id=Number(b.id||b.hapus), hapus=!!b.hapus;
      if(hapus&&!await yakin("Hapus laporan?","Laporan ini akan hilang."))return;
      await api("laporan.atur",{id,hapus,beres:baris.find(x=>x.id===id).keadaan==="baru"});muat();
    });
  });
  muat();pantau("laporan",muat);
}
export function wa(root){
  const w=$("#wa",root);
  const muat=()=>coba(async()=>{
    const d=await api("wa.keadaan");
    w.innerHTML=`<div class="susun"><div class="kartu susun"><b>${esc(d.grup?.nama||"Sambungkan grup")}</b><small>Bot ${d.bot.hidup?"aktif":"belum aktif"} · ${d.antre} pesan mengantre</small>
      ${d.grup?`<p>Kirim <b>ai aku nama</b> dengan nama panggilan masing-masing. Coba “ai ingatkan kami pesan nasi jam 10”.</p><div class="sebar"><button data-aksi="tes" class="tb">Tes pesan</button><button data-aksi="lepas" class="tb">Lepas grup</button></div>`:`<p>Tambahkan bot ke grup tim. Buat kode lalu kirim perintah ini di grup dalam 30 menit.</p>${d.kode?`<b>sambung ${esc(d.kode)}</b>`:""}<button class="tb utm" data-aksi="kode">Buat kode</button>`}</div>
      <h2>Pengingat dan ringkasan</h2>
      ${[["cermin","Salin chat grup ke Chat Team"],["rangkum","Ringkasan AI untuk tim"],["ringkas","Kirim ringkasan ke WhatsApp"]].map(([k,t])=>`<div class="sebar">${t}<button class="saklar" data-k="${k}" aria-label="${t}" aria-checked="${d[k]}"></button></div>`).join("")}
      <small>Jam ringkasan · WITA</small><div class="sebar"><button id="pagi"></button><button id="malam"></button></div>
      <h2>Nomor WhatsApp</h2>
      ${d.minta?`<button class="tb" data-konfirmasi>Konfirmasi ${esc(d.minta)}</button>`:""}
      ${APP.tim.filter(x=>x.id===APP.saya.id||APP.saya.admin).map(x=>`<label>${esc(x.panggil)}<input inputmode="tel" data-n="${x.id}" placeholder="Belum diisi" value="${esc(d.nomor[x.id])}"></label>`).join("")}
      <button class="tb utm" data-simpan>Simpan</button></div>`;
    if(d.minta)$("[data-konfirmasi]",w).onclick=e=>coba(async()=>{
      if(!await yakin("Ini nomor WhatsApp kamu?",d.minta+" akan dapat memakai akun PKL kamu lewat grup.","Hubungkan",false))return;
      await api("wa.nomor",{nomor:d.minta});pesan("Nomor tersambung");muat();
    },e.currentTarget);
    const sw=$$(".saklar",w).map(b=>saklar(b)),p=pilihJam($("#pagi",w),d.pagi),m=pilihJam($("#malam",w),d.malam);
    for(const b of $$("[data-aksi]",w))b.onclick=()=>coba(async()=>{
      const a=b.dataset.aksi;
      if(a==="lepas"&&!await yakin("Lepas grup?","Pengingat grup akan berhenti.","Lepas"))return;
      await api("wa."+a);if(a==="tes")pesan("Pesan masuk antrean");muat();
    },b);
    $("[data-simpan]",w).onclick=e=>coba(async()=>{
      for(const i of $$("[data-n]",w))if(i.value!==d.nomor[i.dataset.n])await api("wa.nomor",{anggota:i.dataset.n,nomor:i.value});
      await api("wa.atur",{wa_cermin:sw[0].nilai,tim_rangkum:sw[1].nilai,wa_ringkas:sw[2].nilai,tim_pagi:p.nilai,tim_malam:m.nilai});
      pesan("Pengaturan disimpan");muat();
    },e.currentTarget);
  });
  muat();pantau("setelan",()=>{if(!w.contains(document.activeElement))muat()});
}
