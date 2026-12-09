// Efek suara animasi (bukan narasi), disintesis dengan Web Audio tanpa file: pop saat titik muncul, sapuan saat garis
// ditarik, nada naik saat lulus, nada turun saat gagal, desir lembut saat bab berganti, kocokan dan ketukan dadu.
// Bisa dimatikan; pilihan disimpan di localStorage simtarget.suara. Saat diputar, efek dibunyikan langsung; saat video
// dibuat (rekam.js), efek yang sama dijadwalkan ke OfflineAudioContext pada detik yang tepat sehingga suara sinkron.
const KUNCI = "simtarget.suara";
let ctx = null, utama = null;

export const suaraAktif = () => localStorage.getItem(KUNCI) !== "0";
export const setSuara = (on) => localStorage.setItem(KUNCI, on ? "1" : "0");

function nada(c, out, t0, f0, f1, dur, { tipe = "sine", vol = 0.06, mulai = 0 } = {}) {
  const t = t0 + mulai, o = c.createOscillator(), g = c.createGain();
  o.type = tipe;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function desir(c, out, t0, dur, f0, f1, vol = 0.05) {
  const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / n);
  const src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
  src.buffer = buf;
  bp.type = "bandpass";
  bp.Q.value = 1.2;
  bp.frequency.setValueAtTime(f0, t0);
  bp.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.value = vol;
  src.connect(bp).connect(g).connect(out);
  src.start(t0);
}

const SKALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

/**
 * Jadwalkan satu efek ke konteks audio c (langsung atau offline) pada detik t0. nada k (0, 1, 2, ...) menaikkan
 * tinggi pop mengikuti tangga nada pentatonik.
 */
export function jadwalkan(c, out, t0, jenis, k = 0) {
  const f = 523 * 2 ** (SKALA[k % SKALA.length] / 12), n = (...a) => nada(c, out, t0, ...a);
  if (jenis === "pop") n(f * 1.5, f, 0.09, { vol: 0.05 });
  else if (jenis === "tik") n(1400, 1100, 0.04, { tipe: "triangle", vol: 0.04 });
  else if (jenis === "garis") desir(c, out, t0, 0.45, 500, 2400, 0.06);
  else if (jenis === "bab") desir(c, out, t0, 0.6, 1800, 400, 0.035);
  else if (jenis === "kocok") [0, 0.07, 0.15, 0.24].forEach((m) => desir(c, out, t0 + m, 0.06, 2600, 1800, 0.05));
  else if (jenis === "ketuk") { n(190, 120, 0.07, { tipe: "triangle", vol: 0.09 }); n(150, 100, 0.06, { tipe: "triangle", vol: 0.06, mulai: 0.09 }); }
  else if (jenis === "lulus") { n(659, 659, 0.16, { vol: 0.05 }); n(988, 988, 0.3, { vol: 0.05, mulai: 0.11 }); }
  else if (jenis === "gagal") n(260, 170, 0.28, { tipe: "triangle", vol: 0.05 });
  else if (jenis === "hasil") [523, 659, 784].forEach((h, i) => n(h, h, 0.5, { vol: 0.035, mulai: i * 0.07 }));
}

/** Mainkan satu efek sekarang (pemutar). */
export function bunyi(jenis, k = 0) {
  if (!suaraAktif()) return;
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    utama = ctx.createGain();
    utama.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
  jadwalkan(ctx, utama, ctx.currentTime, jenis, k);
}

/** Seluruh efek satu animasi sebagai AudioBuffer: isyarat [{t (ms), jenis, nada}], kec = kecepatan video. */
export async function rekamSuara(isyarat, durasiMs, kec, rate = 48000) {
  const c = new OfflineAudioContext(2, Math.ceil(((durasiMs / kec) / 1000 + 1) * rate), rate);
  for (const s of isyarat) jadwalkan(c, c.destination, s.t / 1000 / kec, s.jenis, s.nada);
  return c.startRendering();
}
