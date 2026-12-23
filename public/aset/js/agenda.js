import { $, $$, APP, api, coba, pesan, ikon, el, esc, iso, dari, tgl, lembar, pilihTanggal, pilihJam, pilihan, saklar, yakin, pantau, setelUrl } from "./inti.js";
const jam = t => new Date(t*1000).toTimeString().slice(0,5);
const hari = t => iso(new Date(t*1000));
const jenis = {acara:"Acara",tugas:"Rencana",pengingat:"Pengingat",alarm:"Alarm",timer:"Timer"};
const opsi = obj => Object.entries(obj).map(([v,t])=>({v,t}));

export function aturJadwal(tanggal=iso(new Date()),j={}){
  const id=j.id;
  const w=el(`<div class="susun">
    <input placeholder="Judul jadwal" maxlength="140" value="${esc(j.judul)}">
    <button data-jenis></button><button data-tgl></button>
    <div class="sebar"><button data-jam></button><button data-akhir></button></div>
    <label hidden>Durasi dalam detik<input inputmode="numeric" value="60"></label>
    <button data-ulang></button><button data-untuk></button><button data-ingat></button>
    <textarea placeholder="Catatan" rows="2">${esc(j.ket)}</textarea>
    <div class="sebar">Kirim pengingat ke WhatsApp<button class="saklar" aria-label="WhatsApp" aria-checked="${j.wa!==0}"></button></div>
    <div class="sebar">${id?'<button class="ib" data-hapus aria-label="Hapus">'+ikon("trash")+'</button><button class="tb" data-beres>'+(j.beres?'Buka lagi':'Selesaikan')+'</button>':''}<button class="tb utm" data-ok>Simpan</button></div></div>`);
  const l=lembar({judul:id?"Edit jadwal":"Jadwal baru",isi:w,fokus:"input"}), b=k=>$("[data-"+k+"]",w);
  const pilih=pilihan(b("jenis"),opsi(jenis),j.jenis||"acara",ubah);
  const t=pilihTanggal(b("tgl"),j.mulai?hari(j.mulai):tanggal), a=pilihJam(b("jam"),j.mulai?jam(j.mulai):"08:00"), z=pilihJam(b("akhir"),j.selesai?jam(j.selesai):"",null,{petunjuk:"Selesai"});
  const ulang=pilihan(b("ulang"),opsi({"":"Sekali",harian:"Setiap hari",mingguan:"Setiap minggu",kerja:"Hari kerja",bulanan:"Setiap bulan"}),j.ulang||"");
  const tujuan=[{v:"tim",t:"Seluruh tim"},...APP.tim.map(x=>({v:String(x.id),t:x.id===APP.saya.id?"Saya sendiri":x.panggil}))];
  if(j.utk?.includes(",")) tujuan.push({v:j.utk,t:APP.tim.filter(x=>j.utk.split(",").includes(String(x.id))).map(x=>x.panggil).join(", ")});
  const utk=pilihan(b("untuk"),tujuan,j.utk||"tim"), ingat=pilihan(b("ingat"),[...new Set([0,5,15,30,60,1440,j.ingat||0])].map(v=>({v,t:v?v+" menit sebelumnya":"Tepat waktu"})),j.ingat||0), wa=saklar($(".saklar",w));
  function ubah(v){
    const timer=v==="timer"&&!id;
    $("label",w).hidden=!timer;
    for(const x of [b("tgl"),b("jam").parentNode,b("ulang"),b("ingat")]) x.hidden=timer;
  }
  ubah(pilih.nilai);
  const simpan=(d,btn,hapus=false)=>coba(async()=>{
    await api(hapus?"jadwal.hapus":"jadwal.simpan",{id,...d}); l.tutup(); pesan(hapus?"Jadwal dihapus":"Jadwal disimpan");
  },btn);
  b("ok").onclick=()=>{
    const timer=pilih.nilai==="timer"&&!id, dalam=Number($("label input",w).value);
    if(timer&&(!Number.isInteger(dalam)||dalam<5||dalam>2592000))return pesan("Isi durasi 5 detik sampai 30 hari");
    simpan({judul:$("input",w).value,ket:$("textarea",w).value,jenis:pilih.nilai,utk:utk.nilai,wa:wa.nilai,...(timer?{dalam}:{tgl:t.nilai,jam:a.nilai,sampai:z.nilai,ulang:ulang.nilai,ingat:ingat.nilai})},b("ok"));
  };
  if(id){
    b("hapus").onclick=async()=>{if(await yakin("Hapus jadwal?",j.judul)) simpan({},b("hapus"),true)};
    b("beres").onclick=()=>simpan({beres:!j.beres},b("beres"));
  }
}
export function kalender(root){
  const w=$("#kalender",root), kini=iso(new Date());
  let t=new URLSearchParams(location.search).get("tgl")||kini, urut=0;
  if(!/^\d{4}-\d\d-\d\d$/.test(t)||iso(dari(t))!==t)t=kini;
  function tampil(){
    const n=++urut, d=dari(t), awal=new Date(d.getFullYear(),d.getMonth(),1), akhir=new Date(d.getFullYear(),d.getMonth()+1,0);
    coba(async()=>{
      const data=await api("kalender.ambil",{dari:iso(awal),sampai:iso(akhir)});
      if(!w.isConnected||n!==urut)return;
      const acara=s=>data.jadwal.filter(j=>hari(j.kali)===s), hadir=s=>data.hadir.find(h=>h.tgl===s);
      const h=hadir(t);
      w.innerHTML=`<div class="sebar"><b>${tgl(t,"bulan")}</b><button class="cip" data-kini>Hari ini</button><button class="ib" data-bl="-1" aria-label="Sebelumnya">${ikon("chevron-left")}</button><button class="ib" data-bl="1" aria-label="Berikutnya">${ikon("chevron-right")}</button></div>
      <div class="pekan">${["Sen","Sel","Rab","Kam","Jum","Sab","Min"].map(x=>"<small>"+x+"</small>").join("")}
      ${"<span></span>".repeat((awal.getDay()+6)%7)}
      ${Array.from({length:akhir.getDate()},(_,i)=>{
        const s=iso(new Date(d.getFullYear(),d.getMonth(),i+1));
        return `<button data-hari="${s}" class="${s===t?"on":s===kini?"kini":""}">${i+1}<span>${acara(s).length?"●":""}${hadir(s)?" •":""}</span></button>`;
      }).join("")}</div>
      <div class="sebar"><h2>${tgl(t,"sedang")}</h2><button class="tb utm" data-buat>${ikon("plus")} Jadwal</button></div>
      <button class="opsi pintu" data-absen>${ikon("calendar-check")}<span class="t potong">${esc(data.libur[t]||h?.status||"Absensi dan logbook")}</span>${ikon("chevron-right")}</button>
      ${h?.kegiatan?`<p class="redup">${esc(h.kegiatan)}</p>`:""}
      ${acara(t).map(j=>`<button class="opsi pintu" data-id="${j.id}"><small>${jam(j.kali)}</small><span class="t potong">${esc(j.judul)}</span>${ikon(j.beres?"circle-check":j.ulang?"ulang":"chevron-right")}</button>`).join("")||'<p class="redup">Belum ada jadwal.</p>'}`;
      w.onclick=async e=>{
        const b=e.target.closest("button")?.dataset;if(!b)return;
        if(b.hari||b.bl||"kini" in b){t=b.hari||(b.bl?iso(new Date(d.getFullYear(),d.getMonth()+Number(b.bl),1)):kini);setelUrl("/kalender?tgl="+t);tampil()}
        if("absen" in b)(await import("./hari.js")).lembarHari(t);
        if("buat" in b||b.id)aturJadwal(t,acara(t).find(j=>j.id==b.id));
      };
    });
  }
  tampil();pantau("jadwal hadir setelan",tampil);
}
