/* Morse cahaya: mengirim isi kotak "Kalimat" lewat senter HP. */
(() => {
  'use strict';
  const KODE = {
    A:'.-', B:'-...', C:'-.-.', D:'-..', E:'.', F:'..-.', G:'--.', H:'....', I:'..',
    J:'.---', K:'-.-', L:'.-..', M:'--', N:'-.', O:'---', P:'.--.', Q:'--.-', R:'.-.',
    S:'...', T:'-', U:'..-', V:'...-', W:'.--', X:'-..-', Y:'-.--', Z:'--..',
    0:'-----', 1:'.----', 2:'..---', 3:'...--', 4:'....-', 5:'.....',
    6:'-....', 7:'--...', 8:'---..', 9:'----.'
  };
  const el = id => document.getElementById(id);
  let sesi = 0;       // bertambah setiap berhenti, agar putaran lama ikut mati
  let kamera = null;

  const tunggu = ms => new Promise(r => setTimeout(r, ms));
  const status = teks => { el('lstat').textContent = teks; };

  async function nyalakan(on) {
    el('lamp').style.background = on ? '#ffd83d' : 'transparent';
    if (kamera) await kamera.applyConstraints({ advanced:[{ torch:on }] });
  }

  function berhenti(pesan) {
    sesi++;
    el('lamp').style.background = 'transparent';
    kamera?.stop();               // melepas kamera sekaligus mematikan senter
    kamera = null;
    if (pesan !== undefined) status(pesan);
  }

  async function bukaSenter() {
    const s = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:'environment' } });
    const track = s.getVideoTracks()[0];
    await tunggu(500);            // sebagian HP perlu jeda sebelum senter terbaca
    if (track.getCapabilities?.().torch) return track;
    track.stop();
    throw new Error('tanpa senter');
  }

  async function putar() {
    berhenti();
    const ini = sesi;
    const kata = el('mt').value.toUpperCase().replace(/[^A-Z0-9\s]/g, '')
      .split(/\s+/).filter(Boolean);
    if (!kata.length) return status('Isi kalimat dengan huruf atau angka dulu.');

    status('Menyiapkan senter…');
    try {
      const track = await bukaSenter();
      if (ini !== sesi) return track.stop();
      kamera = track;
    } catch (e) {
      if (ini !== sesi) return;
      return status(e.name === 'NotAllowedError'
        ? 'Izin kamera ditolak. Izinkan kamera agar senter bisa dipakai.'
        : 'Senter tidak bisa diakses di perangkat atau browser ini.');
    }

    const u = 1200 / Number(el('lwpm').value);
    // Menunggu, lalu memberi tahu apakah putaran ini masih berlaku
    const jeda = async n => { await tunggu(n * u); return ini === sesi && el('mt').offsetParent !== null; };

    status('Mengirim sinyal…');
    try {
      for (const k of kata) {
        for (const huruf of k) {
          for (const s of KODE[huruf]) {
            await nyalakan(true);
            if (!await jeda(s === '.' ? 1 : 3)) return ini === sesi && berhenti('');
            await nyalakan(false);
            if (!await jeda(1)) return ini === sesi && berhenti('');
          }
          if (!await jeda(2)) return ini === sesi && berhenti('');   // total 3 antarhuruf
        }
        if (!await jeda(4)) return ini === sesi && berhenti('');     // total 7 antarkata
      }
      berhenti('Selesai.');
    } catch {
      if (ini === sesi) berhenti('Senter terputus. Coba putar lagi.');
    }
  }

  el('lplay').addEventListener('click', putar);
  el('lstop').addEventListener('click', () => berhenti('Dihentikan.'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) berhenti(''); });
})();
