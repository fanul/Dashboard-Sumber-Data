// Buat video MP4 dari animasi pemutar, bingkai demi bingkai, tanpa mengikuti jam dinding. Untuk bingkai ke-i, animasi
// digeser ke detik i/30 × kecepatan, SVG disalin dengan gaya terhitung lalu digambar ke kanvas 1920×1080 dan dikodekan
// WebCodecs (H.264). Bingkai yang sama dengan sebelumnya tidak digambar ulang, jadi bagian diam cepat sekali.
// Efek suara dirender di OfflineAudioContext pada detik yang sama persis (AAC, atau Opus bila AAC tidak ada), lalu
// keduanya digabung oleh mp4-muxer. Karena waktunya dihitung, gambar dan suara selalu sinkron, berapa pun lamanya.
import { rekamSuara, suaraAktif } from "./bunyi.js";
import { hurufTersemat, salin, gambarBingkai, tandaGerak } from "./rekam-bingkai.js";

const FPS = 30, LB = 1920, TG = 1080;
const MUXER = "https://cdn.jsdelivr.net/npm/mp4-muxer@5.2.2/build/mp4-muxer.mjs";
const AVC = ["avc1.640028", "avc1.4d0028", "avc1.42e028"];

export const bisaRekam = () => typeof VideoEncoder !== "undefined" && typeof OfflineAudioContext !== "undefined";

const jeda = () => new Promise((ok) => { const m = new MessageChannel(); m.port1.onmessage = ok; m.port2.postMessage(0); });

async function pilihVideo() {
  for (const codec of AVC) {
    const cfg = { codec, width: LB, height: TG, bitrate: 6_000_000, framerate: FPS };
    if ((await VideoEncoder.isConfigSupported(cfg)).supported) return cfg;
  }
  throw new Error("peramban tidak bisa membuat video H.264");
}

async function pilihAudio() {
  for (const [codec, nama] of [["mp4a.40.2", "aac"], ["opus", "opus"]]) {
    const cfg = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 128000 };
    if (typeof AudioEncoder !== "undefined" && (await AudioEncoder.isConfigSupported(cfg)).supported) return { cfg, nama };
  }
  return null;
}

function kodekanSuara(buf, cfg, muxer) {
  const enc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: (e) => console.error(e) });
  enc.configure(cfg);
  const n = buf.length, blok = 4800, kiri = buf.getChannelData(0), kanan = buf.getChannelData(1);
  for (let i = 0; i < n; i += blok) {
    const k = Math.min(blok, n - i), data = new Float32Array(k * 2);
    data.set(kiri.subarray(i, i + k), 0);
    data.set(kanan.subarray(i, i + k), k);
    const ad = new AudioData({ format: "f32-planar", sampleRate: buf.sampleRate, numberOfFrames: k, numberOfChannels: 2,
      timestamp: Math.round((i / buf.sampleRate) * 1e6), data });
    enc.encode(ad);
    ad.close();
  }
  return enc.flush();
}

function unduh(buffer, nama) {
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([buffer], { type: "video/mp4" })), download: `${nama}.mp4` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

/**
 * Buat video dari awal sampai akhir pada kecepatan kec. progres(f) dipanggil dengan 0..1.
 * Mengembalikan { batal(), selesai } setelah persiapan; selesai berakhir ketika file sudah diunduh atau dibatalkan.
 */
export async function rekam(pm, nama, kec, progres) {
  const svg = pm.root.querySelector(".pm-layar > svg");
  const latar = getComputedStyle(pm.root.querySelector(".pm-layar")).backgroundColor;
  pm.jeda();
  pm.ke(0);
  const [{ Muxer, ArrayBufferTarget }, css, vcfg, audio] = await Promise.all([import(MUXER), hurufTersemat(), pilihVideo(), suaraAktif() ? pilihAudio() : null]);
  const { klon, gerak } = salin(svg, pm.anims, latar, LB, TG);
  if (css) klon.insertAdjacentHTML("afterbegin", `<style>${css}</style>`);
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({ target, fastStart: "in-memory", firstTimestampBehavior: "offset",
    video: { codec: "avc", width: LB, height: TG, frameRate: FPS },
    ...(audio ? { audio: { codec: audio.nama, numberOfChannels: 2, sampleRate: 48000 } } : {}) });
  let gagal = null, batal = false;
  const venc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => { gagal = e; } });
  venc.configure(vcfg);
  const kanvas = Object.assign(document.createElement("canvas"), { width: LB, height: TG }), ctx = kanvas.getContext("2d");
  const selesai = (async () => {
    if (audio) await kodekanSuara(await rekamSuara(pm.isyarat || [], pm.durasi, kec), audio.cfg, muxer);
    const n = Math.ceil((pm.durasi / kec / 1000) * FPS) + FPS / 2;
    let lama = null;
    for (let i = 0; i < n && !batal && !gagal; i++) {
      pm.ke(Math.min((i * 1000 * kec) / FPS, pm.durasi));
      const tanda = tandaGerak(gerak);
      if (tanda !== lama) { await gambarBingkai(ctx, klon, gerak, latar, LB, TG); lama = tanda; }
      const f = new VideoFrame(kanvas, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
      venc.encode(f, { keyFrame: i % (FPS * 2) === 0 });
      f.close();
      while (venc.encodeQueueSize > 8) await jeda();
      if (i % 15 === 0) { progres(i / n); await jeda(); }
    }
    if (gagal) throw gagal;
    if (batal) { venc.close(); return; }
    await venc.flush();
    muxer.finalize();
    unduh(target.buffer, nama);
  })();
  return { batal() { batal = true; }, selesai };
}
