import { $, $$, APP, api, coba, pesan, ikon, el, esc, md, lembar, menu, yakin, pantau, ambilBerkas, tanyaTeks, saatPergi } from "./inti.js";
import { unggahMedia, besar } from "./unggah.js";
import { keluhan,persetujuan } from "./lainnya.js";
export function tim(root){
  const w=$("#tim",root);
  w.innerHTML=`<div class="utas"></div><div class="kirim-tim"><div class="konteks"></div><div class="sebar">
    <button class="ib" data-file aria-label="Lampirkan">${ikon("plus")}</button><textarea maxlength="6000" rows="1" placeholder="Pesan atau @AI"></textarea>
    <button class="ib" data-sebut aria-label="Sebut">@</button><button class="ib" data-kirim aria-label="Kirim">${ikon("send")}</button></div></div>`;
  const utas=$(".utas",w), input=$("textarea",w), kirim=$("[data-kirim]",w), daftar=new Map();
  let rev=0,balas=0,lp=[],sibuk=false,lagi=false,unggah=false,kunci="",awal=true;
  const nama=p=>p?.nama||APP.tim.find(x=>x.id===p?.anggota)?.panggil||(p?.anggota===0?"AI":"Tim");
  function konteks(){
    const k=$(".konteks",w);
    k.innerHTML=(balas?`<button class="cip" data-batal>Balas ${esc(nama(daftar.get(balas)))} ×</button>`:"")+lp.map((f,i)=>`<button class="cip" data-buang="${i}"><span class="potong">${esc(f.nama||f.jenis)}</span> ×</button>`).join("");
    k.onclick=e=>{const b=e.target.closest("button");if(!b)return;if("batal" in b.dataset)balas=0;else lp.splice(+b.dataset.buang,1);konteks()};
  }
  function lampiran(f){
    if(f.j==="berkas")return `<a class="opsi" download href="/lampiran/${f.id}">${ikon("download")}<span class="potong">${esc(f.nama)}</span> ${besar(f.ukuran)}</a>`;
    if(f.siap!==1)return f.siap<0?"Video gagal diproses":"Video sedang diproses…";
    return `<button data-media="${f.id}"><img alt="${f.jenis}" loading="lazy" src="/m/k_${f.file}">${f.jenis==="video"?ikon("play"):""}</button>`;
  }
  function gambar(p){
    const b=daftar.get(p.balas);
    const x=el(`<article class="gelembung ${p.anggota===APP.saya.id?"milik":""}" data-p="${p.id}">
      <div class="sebar"><b>${esc(nama(p))}</b><small>${p.diubah?"diedit · ":""}${new Date(p.waktu*1000).toLocaleString("id-ID",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</small>
      <button class="ib" data-opsi aria-label="Opsi pesan">${ikon("ellipsis")}</button></div>
      ${p.dihapus?"Pesan dihapus":p.keadaan?"AI sedang menjawab…":`${b?`<button class="kutip potong" data-ke="${b.id}">${esc(nama(b))} · ${esc(b.isi||"Lampiran")}</button>`:""}
      ${p.lampiran.map(lampiran).join("")}<div class="isi-pesan">${p.anggota===0?md(p.isi):esc(p.isi)}</div>
      <small>${esc(Object.values(p.reaksi).join(" "))}</small>`}</article>`);
    for(const k of p.kartu){
      const a=el(`<div class="kutip"><b>${esc(k.judul)}</b><p>${esc(k.isi)}</p></div>`);
      if(k.setuju)a.append(persetujuan(k)); x.append(a);
    }
    return x;
  }
  async function muat(sebelum=0){
    if(sibuk){lagi=true;return}
    sibuk=true;
    try{
      const r=await api("tim.ambil",sebelum?{sebelum}:{sejak:rev});
      if(!w.isConnected)return;
      const dasar=utas.scrollHeight-utas.scrollTop, bawah=dasar<utas.clientHeight+90;
      if(!sebelum)rev=Math.max(rev,r.rev);
      for(const p of r.pesan)daftar.set(p.id,p);
      const semua=[...daftar.values()].sort((a,b)=>a.id-b.id);
      if(!sebelum&&daftar.size===r.pesan.length||sebelum)awal=r.pesan.length>=(sebelum?40:50);
      utas.replaceChildren();
      if(awal&&semua.length){
        const b=el('<button class="cip">Pesan sebelumnya</button>');b.onclick=()=>coba(()=>muat(semua[0].id));utas.append(b);
      }
      if(!semua.length)utas.append(el('<p class="redup">Mulai percakapan tim. Ketik @AI untuk meminta bantuan.</p>'));
      for(const p of semua)utas.append(gambar(p));
      utas.scrollTop=utas.scrollHeight-(bawah&&!sebelum?0:dasar);
      if(!document.hidden&&semua.length&&r.baca[APP.saya.id]<semua.at(-1).id)await api("tim.baca",{id:semua.at(-1).id});
      if(r.pesan.length===300)lagi=true;
    }finally{sibuk=false;if(lagi){lagi=false;segar()}}
  }
  const segar=()=>coba(()=>muat());
  function opsi(b,p){
    const id=p.id, saya=p.anggota===APP.saya.id;
    const pilih=(teks,ikon,f)=>({teks,ikon,jalankan:()=>coba(f)});
    const aksi=async(n,d={})=>{await api("tim."+n,{id,...d});segar()};
    menu(b,p.dihapus?[pilih("Pulihkan","undo",()=>aksi("hapus",{pulih:true}))]:[
      pilih("Balas","undo",()=>{balas=id;konteks();input.focus()}),
      pilih("Reaksi","heart",()=>menu(b,["👍","❤️","😂","🙏","✅"].map(e=>pilih(e,"",()=>aksi("reaksi",{e}))))),
      pilih("Simpan ke catatan","note",async()=>{await aksi("teruskan",{ke:"catatan"});pesan("Catatan dibuat")}),
      pilih("Teruskan teks ke WA","send",async()=>{if(await yakin("Teruskan ke grup WhatsApp?",p.isi,"Kirim",false)){await aksi("teruskan",{ke:"wa"});pesan("Pesan masuk antrean")}}),
      saya&&pilih("Edit","pen",async()=>{const teks=await tanyaTeks("Edit pesan",{nilai:p.isi,maks:6000});if(teks)await aksi("ubah",{teks})}),
      !p.anggota&&pilih("Laporkan jawaban","dislike",()=>keluhan(p.isi,daftar.get(p.balas)?.isi,"tim")),
      (saya||APP.saya.admin||!p.anggota)&&pilih("Hapus","trash",async()=>{if(await yakin("Hapus pesan?","Pesan hilang dari chat tim."))await aksi("hapus")})
    ]);
  }
  utas.onclick=e=>{
    const b=e.target.closest("button"),p=daftar.get(+b?.closest("article")?.dataset.p);if(!p)return;
    if("opsi" in b.dataset)opsi(b,p);
    if(b.dataset.ke)$('[data-p="'+b.dataset.ke+'"]',utas)?.scrollIntoView({block:"center"});
    if(b.dataset.media){
      const f=p.lampiran.find(f=>f.id==b.dataset.media),src="/m/"+f.file;
      const l=lembar({judul:"Lampiran",isi:`<div class="susun">${f.jenis==="video"?`<video playsinline src="${src}"></video><button class="tb putar">Putar / jeda</button>`:`<img alt="Foto" src="${src}">`}<button class="tb galeri">Simpan ke galeri</button></div>`,saatTutup:()=>$("video",l.el)?.pause()});
      const v=$("video",l.el);if(v)$(".putar",l.el).onclick=()=>v.paused?v.play():v.pause();
      $(".galeri",l.el).onclick=()=>coba(async()=>{await api("foto.kegaleri",{ids:[f.id]});pesan("Tersimpan di galeri");l.tutup()});
    }
  };
  kirim.onclick=()=>coba(async()=>{
    if(unggah)return;
    const teks=input.value.trim();kunci||=Date.now()+"-"+Math.random().toString(36).slice(2);
    const r=await api("tim.kirim",{teks,balas,kunci,lampiran:lp});
    if(input.value.trim()===teks)input.value="";
    balas=0;lp=[];kunci="";konteks();utas.scrollTop=utas.scrollHeight;segar();
    if(r.ai){await api("ai.tim",{id:r.ai});segar()}
  },kirim);
  input.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();kirim.click()}};
  $("[data-sebut]",w).onclick=e=>menu(e.currentTarget,["AI","tim",...APP.tim.map(x=>x.panggil)].map(n=>({teks:"@"+n,jalankan:()=>{input.value+="@"+n+" ";input.focus()}})));
  const pilih=(accept,kamera=false)=>ambilBerkas(accept,fs=>coba(async()=>{
    if(unggah)return;
    unggah=true;
    try{
      for(const f of fs){
        if(lp.length>=10)throw new Error("Maksimal 10 lampiran");
        $(".konteks",w).textContent="Mengunggah…";
        if(/^(image|video)\//.test(f.type))lp.push({j:"media",...await unggahMedia(f)});
        else {if(f.size>5242880)throw new Error("Maksimal 5 MB");const d=new FormData();d.append("berkas",f);lp.push((await api("tim.berkas",d)).berkas)}
      }
    }finally{unggah=false;konteks()}
  }),{kamera});
  $("[data-file]",w).onclick=e=>menu(e.currentTarget,[["Foto atau video","image","image/*,video/*"],["Kamera","camera","image/*",true],["Rekam","video","video/*",true],["Berkas · 5 MB","file-text","*/*"]].map(([teks,ikon,...a])=>({teks,ikon,jalankan:()=>pilih(...a)})));
  $("#ringkas").onclick=e=>coba(async()=>{if(!(await api("ai.rangkum")).ada)pesan("Belum ada ringkasan baru");segar()},e.currentTarget);
  pantau("tim_pesan",segar);
  pantau("foto",()=>coba(async()=>{
    const ids=[...daftar.values()].filter(p=>p.lampiran.some(x=>x.siap===0)).map(p=>p.id);
    if(ids.length){for(const p of (await api("tim.satu",{ids})).pesan)daftar.set(p.id,p);segar()}
  }));
  segar();
}
