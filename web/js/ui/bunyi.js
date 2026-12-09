// Efek suara animasi (bukan narasi), disintesis dengan Web Audio tanpa file: pop saat titik muncul, sapuan saat garis
// ditarik, nada naik saat lulus, nada turun saat gagal, desir lembut saat bab berganti. Bisa dimatikan; pilihan
// disimpan di localStorage simtarget.suara. Hanya berbunyi saat animasi diputar, bukan saat penggeser digeser.
const KUNCI = "simtarget.suara";
let ctx = null, utama = null, rekaman = null;

export const suaraAktif = () => localStorage.getItem(KUNCI) !== "0";
export const setSuara = (on) => localStorage.setItem(KUNCI, on ? "1" : "0");

function nada(f0, f1, dur, { tipe = "sine", vol = 0.06, mulai = 0 } = {}) {
  const t = ctx.currentTime + mulai, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipe;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(utama);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function desir(dur, f0, f1, vol = 0.05) {
  const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / n);
  const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
  src.buffer = buf;
  bp.type = "bandpass";
  bp.Q.value = 1.2;
  bp.frequency.setValueAtTime(f0, t);
  bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.value = vol;
  src.connect(bp).connect(g).connect(utama);
  src.start();
}

const SKALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

function siapkan() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    utama = ctx.createGain();
    utama.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
}

/** Aliran audio semua efek untuk perekam video (rekam.js); null bila suara dimatikan. */
export function aliranSuara() {
  if (!suaraAktif()) return null;
  siapkan();
  if (!rekaman) { rekaman = ctx.createMediaStreamDestination(); utama.connect(rekaman); }
  return rekaman.stream;
}

/** Mainkan satu efek; nada (0, 1, 2, ...) menaikkan tinggi pop mengikuti tangga nada pentatonik. */
export function bunyi(jenis, k = 0) {
  if (!suaraAktif()) return;
  siapkan();
  const f = 523 * 2 ** (SKALA[k % SKALA.length] / 12);
  if (jenis === "pop") nada(f * 1.5, f, 0.09, { vol: 0.05 });
  else if (jenis === "tik") nada(1400, 1100, 0.04, { tipe: "triangle", vol: 0.04 });
  else if (jenis === "garis") desir(0.45, 500, 2400, 0.06);
  else if (jenis === "bab") desir(0.6, 1800, 400, 0.035);
  else if (jenis === "lulus") { nada(659, 659, 0.16, { vol: 0.05 }); nada(988, 988, 0.3, { vol: 0.05, mulai: 0.11 }); }
  else if (jenis === "gagal") nada(260, 170, 0.28, { tipe: "triangle", vol: 0.05 });
  else if (jenis === "hasil") [523, 659, 784].forEach((h, i) => nada(h, h, 0.5, { vol: 0.035, mulai: i * 0.07 }));
}
