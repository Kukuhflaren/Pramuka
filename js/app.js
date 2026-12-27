// Logika aplikasi. Dimuat setelah data/bank-*.js dan js/sandi.js.
const $=s=>document.querySelector(s),
    A='ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    esc=s=>String(s).replace(/[&<>]/g,
        c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])
    );

const CATS=[
    ['pk','⭐','Pengetahuan Kepramukaan','r'],
    ['sandi','🔐','Sandi Pramuka','s'],
    ['morse','●','Morse','m'],
    ['tali','🔗','Tali Temali','r'],
    ['kompas','🧭','Kompas','r'],
    ['surv','🍖','Survival','r'],
    ['pppk','🚑','PPPK','r'],
    ['topo','🗺️','Topografi','r'],
    ['peta','📋','Pemetaan','r']
];

const rnd=a=>{
    a=[...a];
    for(let i=a.length-1;i>0;i--)
        {
            const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]
        }
    return a
};

// tombol kembali
function show(id){
        stopMorse();
        if(id!=='kuis')window.stopKuis?.();
        document.querySelectorAll('.screen').forEach(e=>
            e.classList.toggle('on',e.id===id));
            scrollTo(0,0)
}

function toast(m){
    const t=$('#toast');
          t.textContent=m;
          t.style.display='block';
          setTimeout(()=>t.style.display='none',2600)
}

$('#cats').innerHTML=CATS.map(c=>
    `<button class="cat" onclick="openSetup('${c[0]}')">
        <span>${c[1]}</span>${c[2]}
     </button>`
).join('');


let cat,cur;

function sync(r,n){
    r.oninput=()=>n.value=r.value;
    n.oninput=()=>{
        n.value=Math.max(1,Math.min(100,+n.value||1));
        r.value=n.value
    }
}

sync(
    $('#nR'),
    $('#nN')
);
        
sync(
    $('#nR2'),
    $('#nN2')
);

$('#form').onchange=()=>
    $('#optW').style.display=$('#form').value==='isi'
        ?'none'
        :'block';

function openSetup(k){
    cat=CATS.find(c=>c[0]===k);
    
    $('#stitle').textContent=cat[1]+' '+cat[2];
    $('#sRand').style.display=cat[3]==='r'
                ?'block'
                :'none';
    $('#sSandi').style.display=cat[3]==='s'
                ?'block'
                :'none';
    $('#sMorse').style.display=cat[3]==='m'
                ?'block'
                :'none';

    if(cat[3]==='s'){
        $('#st1').style.display='block';
        $('#st2').style.display='none'
    }
    show('setup')
}

// ===== Morse =====
let ctx,nodes=[];

function playMorse(text=$('#mt').value,wpm=$('#wpm').value,w=$('#snd').value){
    
    stopMorse();
    
    if(w==='light')return playLight();
    
    ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();
        
    const u=1.2/wpm,f=+$('#fr').value;

    let t=ctx.currentTime+.05;
    
    for(const ch of toMorse(text)){
        if(ch==='.'||ch==='-'){
            const d=(ch==='.'?1:3)*u,o=ctx.createOscillator(),
                  g=ctx.createGain(),e=Math.min(.004,d/4);o.type=w;
                  o.frequency.value=f;
                  g.gain.setValueAtTime(0,t);
                  g.gain.linearRampToValueAtTime(.2,t+e);
                  g.gain.setValueAtTime(.2,t+d-e);
                  g.gain.linearRampToValueAtTime(0,t+d);
                  o.connect(g).connect(ctx.destination);
                  o.start(t);
                  o.stop(t+d);
                  nodes.push(o);
                  t+=d+u
        }
    else if(ch===' ')t+=2*u;
    
    else t+=4*u
    }
    return(t-ctx.currentTime)*1000
}

function stopMorse(){
    nodes.forEach(o=>{try{o.stop()}catch(e){}});
    nodes=[];
    stopLight()
}

// ===== Morse cahaya (senter HP) =====
let lightRun=0,cam=null;

const sleep=ms=>new Promise(r=>setTimeout(r,ms)),
      lstat=m=>$('#lstat').textContent=m;

function stopLight(){
    lightRun++;                 // membatalkan putaran yang sedang berjalan
    cam?.stop();                // melepas kamera sekaligus mematikan senter
    cam=null;
    lstat('')
}

// Banyak HP Android punya beberapa kamera belakang dan hanya satu yang
// terhubung ke senter, jadi kamera dicoba satu per satu.
async function findTorch(id){
    const md=navigator.mediaDevices,
          video=document.createElement('video');
    video.muted=true;
    video.playsInline=true;
    
    const test=async constraint=>{
        const stream=await md.getUserMedia({video:constraint}),
              track=stream.getVideoTracks()[0];
        video.srcObject=stream;
        video.play().catch(()=>{});
        
        for(let i=0;i<10&&id===lightRun;i++){     // tunggu sampai 2 detik
            await sleep(200);
            if(track.getCapabilities?.().torch)return track
        }
        track.stop();
        return null
    };
    
    let track=await test({facingMode:{ideal:'environment'}});
    if(track)return track;
    
    const cams=(await md.enumerateDevices()).filter(d=>d.kind==='videoinput');
    for(const d of cams){
        if(id!==lightRun)break;
        try{track=await test({deviceId:{exact:d.deviceId}})}
        catch(e){continue}              // kamera ini tidak bisa dibuka
        if(track)return track
    }
    return null
}

async function playLight(code=toMorse($('#mt').value),wpm=$('#lwpm').value,say=lstat){
    const id=lightRun;
    
    if(!/[.-]/.test(code))return say('Isi kalimat dulu.');
    if(!navigator.mediaDevices?.getUserMedia)
        return say('Browser ini tidak bisa mengakses kamera. Buka di Chrome lewat alamat https.');
    
    say('Menyiapkan senter…');
    
    let track;
    try{
        track=await findTorch(id)
    }
    catch(e){
        if(id===lightRun)say(e.name==='NotAllowedError'
            ?'Izin kamera ditolak. Izinkan kamera di pengaturan situs, lalu muat ulang.'
            :'Kamera gagal dibuka ('+e.name+'). Tutup aplikasi kamera/senter, lalu coba lagi.');
        return
    }
    if(!track){
        if(id===lightRun)say('Senter tidak ditemukan di browser ini. Coba buka di Chrome.');
        return
    }
    if(id!==lightRun)return track.stop();
    cam=track;
    say('Mengirim sinyal cahaya…');
    
    const u=1200/wpm,
          torch=on=>track.applyConstraints({advanced:[{torch:on}]});
    
    try{
        for(const ch of code){
            if(ch==='.'||ch==='-'){
                await torch(true);
                await sleep((ch==='.'?1:3)*u);
                if(id!==lightRun)return;
                await torch(false);
                await sleep(u)
            }
            else await sleep((ch===' '?2:4)*u);
            
            if(id!==lightRun)return
        }
        stopLight();
        say('Selesai.');
        return true
    }
    catch(e){
        if(id===lightRun){
            stopLight();
            say('Senter terputus. Coba putar lagi.')
        }
    }
}

// tampilkan pengaturan sesuai jenis sinyal
$('#snd').onchange=()=>{
    stopMorse();
    const light=$('#snd').value==='light';
    $('#soundSet').style.display=light?'none':'block';
    $('#lightSet').style.display=light?'block':'none';
    lstat(light?'Mode cahaya siap (versi 4): tanpa suara, hanya senter.':'')
};
$('#snd').onchange();

// matikan senter saat aplikasi ditinggalkan
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMorse()});

// ===== Sandi =====
$('#jns').innerHTML=JN.map(
    j=>`<option value="${j[0]}">${j[1]}</option>`
).join('');

let S=[],ix=0;

const it=()=>S[ix],
      encOf=o=>o.k.trim()
        ?E[o.j](o.k,o.key)
        :'';
          
function toStep2(){
    const n=+$('#nN2').value||1;
          S=Array.from({length:n},()=>({
            k:'',
            j:'abjad',
            key:{}})
          );
          
    ix=0;
    
    $('#st1').style.display='none';
    
    $('#st2').style.display='block';
    
    draw()
}

function draw(){
    $('#cnt').textContent=`Soal ${ix+1} dari ${S.length}`;
    $('#kal').value=it().k;
    $('#jns').value=it().j;
    fields();
    prev()
}

function fields(){
    const d=$('#keys');
          d.innerHTML='';
          (KF[it().j]||[]).forEach(([id,lb,ty,op])=>{
            const l=document.createElement('label');
                  l.textContent=lb;
            
            let e;
            if(ty==='s'){
                e=document.createElement('select');
                op.forEach(o=>e.add(new Option(o,o)))
            }
            else{
                e=document.createElement('input');
                e.type={n:'number',date:'date',time:'time'}[ty]||'text'
            }
            if(it().key[id]!==undefined)e.value=it().key[id];
            else it().key[id]=e.value;e.oninput=e.onchange=()=>{
                it().key[id]=e.value;
                prev()
            };
            d.append(l,e)
        }
    )
}

function prev(){
    const e=encOf(it()),
          v=$('#pv');
          v.textContent=e||'(ketik kalimat)';
          
          const br=FF[it().j]&&e;
                v.style.fontFamily=br
                    ?FF[it().j]
                    :'';
                v.style.fontSize=br
                    ?'32px'
                    :'';
                v.style.whiteSpace=br
                    ?'pre-wrap'
                    :''
}

$('#kal').oninput=e=>{
    it().k=e.target.value;
    prev()
};

$('#jns').onchange=e=>{
    it().j=e.target.value;
    it().key={};
    fields();
    prev()
};

function nav(d){
    ix=Math.max(0,Math.min(S.length-1,ix+d));
    draw()
}

function finishSandi(){
    const bad=S.findIndex(o=>!o.k.trim());
    
    if(bad>=0){
        ix=bad;draw();
        return toast('Soal '+(bad+1)+' belum diisi')
    }

    const items=S.map(o=>{
        const e=encOf(o),
              fe=FF[o.j]
                ?`<span style="font-family:${FF[o.j]};
                               font-size:${o.j==='braille'?22:28}px;
                               white-space:pre-wrap;
                               overflow-wrap:anywhere">${esc(e)}</span>`
                :esc(e),jl=JN.find(j=>j[0]===o.j)[1],ky=Object.values(o.key).filter(Boolean).join(', ');
                
                return{
                    q:fe+kt(o),
                    kj:`Kalimat: ${esc(o.k.toUpperCase())} | Jawaban (${esc(jl)}): ${fe}${ky?' | Kunci: '+esc(ky):''}`
                }
            }
        );

        run('Sandi Pramuka',()=>items
        )
}

// ===== Kata acak =====
const acakKata=x=>kataAcak($('#bhs'+x).value,$('#jk'+x).value,+$('#jml'+x).value);

function acakMorse(){
    stopMorse();
    $('#mt').value=acakKata('M');
    $('#mp').textContent=toMorse($('#mt').value)
}

// Jenis sandi yang tidak butuh kunci ketikan (tanpa kunci atau hanya pilihan)
const sandiAcak=()=>JN.map(x=>x[0]).filter(x=>(KF[x]||[]).every(f=>f[2]==='s'));
let kantong=[];

// Mengisi satu soal; semua jenis sandi terpakai dulu sebelum ada yang terulang
function isiAcak(o){
    if(!kantong.length)kantong=rnd(sandiAcak());
    if(kantong.length>1&&kantong[kantong.length-1]===o.j)kantong.unshift(kantong.pop());
    
    o.j=kantong.pop()||o.j;
    o.k=acakKata('S');
    o.key={};
    (KF[o.j]||[]).forEach(([id,,ty,op])=>{if(ty==='s')o.key[id]=String(rnd(op)[0])})
}

function acakSandi(semua){
    if(semua){
        const kosong=S.filter(o=>!o.k.trim());
        if(!kosong.length)return toast('Semua soal sudah terisi');
        kosong.forEach(isiAcak)
    }
    else isiAcak(it());
    draw()
}

// ===== Random =====
function pick(k,n){
    const all=BK[k].map(s=>s.split('|')),
          B=rnd(all.filter(x=>x[2]==='B')),
          Lx=rnd(all.filter(x=>x[2]==='L'));
          
    const nb=Math.min(B.length,Math.round(n*.7));
    let r=[...B.slice(0,nb),...Lx.slice(0,n-nb)];
    
    if(r.length<n)r=r.concat(rnd([...B.slice(nb),...Lx.slice(n-nb)]));
    if(r.length<n)toast('Bank '+cat[2]+' baru '+all.length+' soal');
    
    return rnd(r.slice(0,n))
}

function genRandom(){
    const n=+$('#nN').value||1,
          k=cat[0],
          f=$('#form').value,
          no=+$('#nopt').value,
          pool=BK[k].map(s=>s.split('|')[1]);

          run(
            cat[2],
            ()=>pick(k,n).map(x=>{
                const pg=f==='pg'||(f==='mix'&&Math.random()<.5);
                
                if(!pg)
                    return{
                        q:esc(x[0])+' …………………………',
                        kj:esc(x[1])+' <small>['+x[2]+']</small>'
                    };

                let d=rnd((x[3]||'').split(';').map(t=>t.trim()).filter(t=>t&&t!==x[1])).slice(0,no-1);
                
                if(d.length<no-1)d=d.concat(rnd([...new Set(pool)].filter(p=>p!==x[1]&&!d.includes(p))).slice(0,no-1-d.length));
                
                const o=rnd([x[1],...d]);
                
                return{
                    q:esc(x[0]),
                    o,
                    kj:'<b>'+'abcde'[o.indexOf(x[1])]+')</b> '+esc(x[1])+' <small>['+x[2]+']</small>'
                }
            })
        )
}

// proses pembuatan soal
function run(title,build){
    show('gen');
    
    let p=0;
    
    const b=$('#pb');
          b.style.width=0;
          
    const iv=setInterval(()=>{
        p+=5;
        b.style.width=p+'%';
        
        if(p>=100){
            clearInterval(iv);
            cur={title,items:build(),at:Date.now()};
            render();
            show('disp')
        }
    },100)
}

// isi soal / kunci jawaban
function bodyHTML(kj){
    const s=cur.items.map((o,i)=>kj
        ?`<div>${i+1}. ${o.kj}</div>`
        :`<div class="q">${i+1}. ${o.q}${(o.o||[]).map(
            (t,j)=>`<div class="o">${'abcde'[j]}) ${esc(t)}</div>`).join('')}</div>`
        ).join('');
            
    return`<div style="text-align:center">
                <b>${kj
                    ?'KUNCI JAWABAN'
                    :'SOAL PRAMUKA'
                } — ${esc(cur.title.toUpperCase())}</b>
            </div>
            
            <p><b>${kj
                ?'JAWABAN:'
                :'SOAL:'}
            </b></p>${s}`
}

function render(){
    $('#sheet').innerHTML=bodyHTML(0)+'<div id="kj">'+bodyHTML(1)+'</div>'
}

// tombol Lihat Jawaban
function togKJ(){
    const k=$('#kj');
          k.style.display=k.style.display==='block'
            ?'none'
            :'block'
}

// tombol Simpan
function save(){
    try{
        localStorage.setItem('soalPramuka_'+cur.at,JSON.stringify(cur));toast('Soal tersimpan')
    }
    catch(e){toast('Penyimpanan tidak tersedia')}
}

// tombol Download kj
function dl(kj){
    if(!window.html2pdf)
        
    return toast('Library PDF belum termuat');
    
    const d=document.createElement('div');
          d.style.cssText='width:150mm;font:12px/1.6 "Times New Roman",serif;color:#000;background:#fff';
          d.innerHTML=bodyHTML(kj);
          html2pdf().set({
            margin:30,
            filename:(kj?'KJ_':'Soal_')+cur.title.replace(/\s+/g,'_')+'.pdf',
            image:{type:'jpeg',quality:.95},
            html2canvas:{scale:2},
            jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},
            pagebreak:{mode:['css','legacy'],avoid:'.q'}
        }
    ).from(d).save().catch(()=>toast('Gagal membuat PDF'))
}
