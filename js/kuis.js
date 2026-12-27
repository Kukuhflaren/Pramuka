// Mode "Menjawab Soal". Dimuat setelah js/app.js.
// Dibungkus agar nama variabel tidak bentrok dengan sandi.js atau bank soal
(()=>{
const KUIS_KAT=['pk','tali','pppk','kompas','surv','sandi','morse'];
let peserta={},Q=null,jam=null,kuisRun=0;

const kv=()=>$('#kv'),
      opsi=(a,p)=>a.map(x=>`<option value="${x[0]}"${x[0]===p?' selected':''}>${x[1]}</option>`).join(''),
      pilih=(id,label,a,p)=>`<label>${label}</label><select id="${id}">${opsi(a,p)}</select>`,
      angka=(id,label,v,max)=>`<label>${label}</label><input type="number" id="${id}" min="1" max="${max}" value="${v}">`,
      nilai=(id,max)=>Math.max(1,Math.min(max,Math.round(+$('#'+id).value)||1)),
      waktu=label=>pilih('kt',label,[1,2,3,5,10,15,20,30,45,60].map(m=>[m,m+' menit']),5),
      bersih=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();

// jawaban "A (B)" atau "A / B" diterima salah satunya
const cocok=(isi,benar)=>[benar,benar.replace(/\(.*?\)/g,''),...benar.split(/[\/()]/)]
    .some(b=>bersih(b)&&bersih(b)===bersih(isi));

// ===== Anti salin-tempel selama soal dikerjakan =====
document.head.insertAdjacentHTML('beforeend',`<style>
    #kv.kunci,#kv.kunci *{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
    #kv.kunci input:not([type=radio]){user-select:text;-webkit-user-select:text}
</style>`);
const kunciSalin=on=>$('#kv').classList.toggle('kunci',on);

['copy','cut','paste','contextmenu','dragstart','drop','beforeinput'].forEach(jenis=>
    document.addEventListener(jenis,e=>{
        if(!$('#kv.kunci')||!$('#kuis.on'))return;
        // beforeinput hanya diblokir bila berupa tempel atau seret, ketikan biasa tetap jalan
        if(jenis==='beforeinput'&&!/Paste|Drop|Yank/.test(e.inputType))return;
        e.preventDefault()
    },true));

function stopKuis(){
    kunciSalin(false);
    kuisRun++;
    clearInterval(jam);
    Q=null
}

function mulaiJawab(){
    stopKuis();
    kv().innerHTML=`<button class="b g" onclick="show('home')">← Beranda</button><h2>Data Peserta</h2>
        <label>Nama</label><input id="pn">
        <label>Nama Regu</label><input id="pr">
        <label>Pangkalan</label><input id="pp">
        <button class="b" id="lanjut">Lanjut</button>`;
    ['n','r','p'].forEach(k=>$('#p'+k).value=peserta[k]||'');
    $('#lanjut').onclick=()=>{
        ['n','r','p'].forEach(k=>peserta[k]=$('#p'+k).value.trim());
        if(!peserta.n||!peserta.r||!peserta.p)return toast('Lengkapi nama, regu, dan pangkalan');
        pilihKategori()
    };
    show('kuis')
}

function pilihKategori(){
    stopMorse();
    stopKuis();
    kv().innerHTML=`<button class="b g" onclick="mulaiJawab()">← Data Peserta</button><h2>Pilih Materi</h2>
        <div class="grid">${CATS.filter(c=>KUIS_KAT.includes(c[0])).map(c=>
            `<button class="cat" onclick="atur('${c[0]}')"><span>${c[1]}</span>${c[2]}</button>`).join('')}</div>`
}

function atur(k){
    const nama=CATS.find(c=>c[0]===k)[2];
    let isi;
    if(k==='morse')
        isi=pilih('km','Sinyal',[['sine','Bunyi'],['triangle','Peluit'],['light','Cahaya (senter HP)']])
           +angka('kw','Kecepatan (1-20 WPM)',5,20)
           +angka('kn','Jumlah kata (1-10)',3,10)
           +waktu('Waktu memecahkan setelah sinyal selesai');
    else
        isi=angka('kn','Jumlah soal',10,k==='sandi'?50:100)
           +(k==='sandi'?'':pilih('kf','Model soal',[['mix','Campuran'],['isi','Isian'],['pg','Pilihan ganda']]))
           +waktu('Batas waktu');
    kv().innerHTML=`<button class="b g" onclick="pilihKategori()">← Materi</button><h2>${nama}</h2>${isi}
        <button class="b" id="mulai">Mulai</button>`;
    $('#mulai').onclick=()=>k==='morse'?kuisMorse(nama):k==='sandi'?kuisSandi(nama):kuisBank(k,nama)
}

function kuisBank(k,nama){
    const n=nilai('kn',100),f=$('#kf').value,
          pool=[...new Set(BK[k].map(s=>s.split('|')[1]))];
    cat=CATS.find(c=>c[0]===k);
    kerjakan(nama,pick(k,n).map(x=>{
        const q={t:esc(x[0]),a:x[1]};
        if(f==='pg'||(f==='mix'&&Math.random()<.5)){
            let d=rnd((x[3]||'').split(';').map(t=>t.trim()).filter(t=>t&&t!==x[1])).slice(0,3);
            d=d.concat(rnd(pool.filter(p=>p!==x[1]&&!d.includes(p))).slice(0,3-d.length));
            q.o=rnd([x[1],...d])
        }
        return q
    }),+$('#kt').value)
}

// Sandi berbentuk font berisi huruf asli: sebelum font termuat, jawabannya terlihat.
const muatFont=f=>document.fonts.load('28px '+f);
Object.values(FF).filter(Boolean).forEach(f=>muatFont(f).catch(()=>{}));

async function kuisSandi(nama){
    kantong=[];
    const tombol=$('#mulai'),run=kuisRun,menit=+$('#kt').value,fonts=new Set();
    tombol.disabled=true;
    const soal=Array.from({length:nilai('kn',50)},()=>{
        const o={k:'',j:'',key:{}};
        isiAcak(o);
        o.k=kataAcak('id','mix',1);
        const e=esc(encOf(o)),font=FF[o.j];
        if(font)fonts.add(font);
        return{
            t:'<br>'
              +(font?`<span style="font-family:${font};font-size:28px;white-space:pre-wrap;overflow-wrap:anywhere;user-select:none;-webkit-user-select:none">${e}</span>`:e)
              +kt(o),
            a:o.k
        }
    });
    // soal baru ditampilkan setelah semua font siap
    try{await Promise.all([...fonts].map(muatFont))}
    catch(e){
        tombol.disabled=false;
        return toast('Font sandi gagal dimuat. Periksa koneksi lalu tekan Mulai lagi.')
    }
    if(run===kuisRun&&tombol.isConnected)kerjakan(nama,soal,menit)
}

function kuisMorse(nama){
    const sinyal=$('#km').value,wpm=nilai('kw',20),menit=+$('#kt').value,
          kata=kataAcak('id','mix',nilai('kn',10)).split(' ');
    kv().innerHTML=`<button class="b g" onclick="pilihKategori()">← Batal</button><h2>${nama}</h2>
        <p>${kata.length} kata akan dikirim. Timer berjalan setelah sinyal selesai.</p>
        <button class="b" id="kirim">📡 Kirim Sinyal</button><div id="ks" aria-live="polite"></div>`;
    $('#kirim').onclick=async()=>{
        stopMorse();
        const tombol=$('#kirim'),status=$('#ks'),run=kuisRun,
              pesan=m=>status.textContent=m;
        tombol.disabled=true;
        let selesai;
        if(sinyal==='light')selesai=await playLight(toMorse(kata.join(' ')),wpm,pesan);
        else{
            pesan('Mengirim sinyal…');
            const lama=playMorse(kata.join(' '),wpm,sinyal),token=lightRun;
            await sleep(lama);
            selesai=token===lightRun
        }
        if(run!==kuisRun)return;
        if(!selesai){
            tombol.disabled=false;
            if(sinyal!=='light')pesan('Pengiriman terputus. Kirim ulang.');
            return
        }
        kerjakan(nama,kata.map((w,i)=>({t:'Kata ke-'+(i+1),a:w})),menit)
    }
}

function kerjakan(nama,soal,menit){
    if(!soal.length)return toast('Soal belum tersedia');
    Q={nama,soal,akhir:Date.now()+menit*60000};
    kunciSalin(true);
    kv().innerHTML=`<div class="box" style="position:sticky;top:0;z-index:1"><b id="sisa"></b></div>
        <h2>${nama}</h2>
        ${soal.map((q,i)=>`<div class="box"><b>${i+1}.</b> ${q.t}${q.o
            ?q.o.map((o,j)=>`<label style="font-weight:400"><input type="radio" name="j${i}" value="${j}" style="width:auto"> ${esc(o)}</label>`).join('')
            :`<input id="j${i}" autocomplete="off" placeholder="Jawaban">`}</div>`).join('')}
        <button class="b" onclick="selesaiKuis()">Selesai</button>
        <button class="b r" onclick="pilihKategori()">Batalkan</button>`;
    const detak=()=>{
        const s=Math.max(0,Math.ceil((Q.akhir-Date.now())/1000));
        $('#sisa').textContent=`⏱ ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
        if(!s)selesaiKuis()
    };
    clearInterval(jam);
    jam=setInterval(detak,250);
    detak();
    scrollTo(0,0)
}

function selesaiKuis(){
    if(!Q)return;
    clearInterval(jam);
    kunciSalin(false);
    const hasil=Q.soal.map((q,i)=>{
        const r=q.o&&$(`input[name="j${i}"]:checked`),
              isi=q.o?(r?q.o[r.value]:''):$('#j'+i).value.trim();
        return{q,isi,ok:q.o?isi===q.a:cocok(isi,q.a)}
    }),
    benar=hasil.filter(h=>h.ok).length;
    kv().innerHTML=`<h2>Skor: ${Math.round(benar/hasil.length*100)}</h2>
        <div class="box">${esc(peserta.n)} · Regu ${esc(peserta.r)} · ${esc(peserta.p)}<br>
        ${Q.nama}: benar ${benar} dari ${hasil.length}</div>
        ${hasil.map((h,i)=>`<div class="box">${h.ok?'✅':'❌'} <b>${i+1}.</b> ${h.q.t}<br>
            Jawabanmu: ${esc(h.isi||'-')}<br>Kunci: ${esc(h.q.a)}</div>`).join('')}
        <button class="b" onclick="pilihKategori()">Kerjakan Lagi</button>
        <button class="b g" onclick="show('home')">Beranda</button>`;
    Q=null;
    scrollTo(0,0)
}

Object.assign(window,{mulaiJawab,pilihKategori,atur,selesaiKuis,stopKuis});
})();
