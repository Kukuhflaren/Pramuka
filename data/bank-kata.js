// Bank kata acak untuk Sandi dan Morse. Tambah kata cukup di dalam tanda kutip, pisahkan dengan spasi.
const KATA={
  id:{
    baku:'apotek atlet analisis praktik izin nasihat risiko hakikat jadwal kualitas sistem teknik objek subjek aktivitas efektivitas ijazah karier kuitansi ekstrem metode survei zaman lembap antre andal napas sekadar respons komplet konkret miliar rezeki saksama silakan teladan cendekiawan',
    ilmiah:'fotosintesis atmosfer ekosistem gravitasi evaporasi kondensasi metamorfosis mikroorganisme klorofil respirasi oksigen hidrogen nitrogen molekul atom sel kromosom hipotesis eksperimen magnet energi frekuensi galaksi planet orbit erosi sedimentasi fosil vertebrata herbivora',
    umum:'pramuka tunas kelapa regu tenda kompas simpul tongkat peluit jelajah kemah satya darma siaga penggalang penegak pandega hutan sungai gunung bendera semafor gotong royong disiplin mandiri'
  },
  en:{
    baku:'achieve believe necessary separate receive calendar environment knowledge language rhythm schedule journey courage honest patient discipline promise respect leader freedom',
    ilmiah:'photosynthesis atmosphere ecosystem gravity evaporation condensation metamorphosis microorganism chlorophyll respiration oxygen hydrogen nitrogen molecule atom cell chromosome hypothesis experiment magnet energy frequency galaxy planet orbit erosion sediment fossil vertebrate herbivore',
    umum:'scout camp tent compass rope knot whistle trail forest river mountain flag patrol signal friend adventure nature map fire water'
  }
};

// Mengambil n kata berbeda sesuai bahasa dan jenis ("mix" = semua)
function kataAcak(bahasa,jenis,n){
  const daftar=[];
  for(const b in KATA)for(const j in KATA[b])
    if((bahasa==='mix'||bahasa===b)&&(jenis==='mix'||jenis===j))daftar.push(...KATA[b][j].split(' '));
  const hasil=[];
  while(hasil.length<n&&daftar.length)
    hasil.push(daftar.splice(Math.floor(Math.random()*daftar.length),1)[0]);
  return hasil.join(' ').toUpperCase();
}
