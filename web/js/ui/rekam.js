// Rekam animasi pemutar menjadi file video (MP4 bila peramban mendukung, selain itu WebM). Setiap bingkai, SVG
// disalin dengan gaya yang sudah dihitung, digambar ke kanvas 1920×1080, lalu kanvas direkam MediaRecorder bersama
// efek suara. Perekaman berjalan secepat pemutaran, jadi durasi film = durasi animasi ÷ kecepatan yang dipilih.
import { aliranSuara } from "./bunyi.js";

const STATIS = ["fill", "stroke", "stroke-width", "stroke-opacity", "fill-opacity", "stroke-dasharray", "stroke-linecap",
  "font-family", "font-size", "font-weight", "letter-spacing", "paint-order", "stop-color", "stop-opacity"];
const GERAK = ["opacity", "transform", "stroke-dashoffset"];
const JENIS = ["video/mp4;codecs=avc1.42E01F,mp4a.40.2", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"];
const FONT = "https://fonts.googleapis.com/css2?family=Nunito:wght@500;600;700;800;900&display=swap";
let fontCss = null;

export const bisaRekam = () => typeof MediaRecorder !== "undefined" && !!HTMLCanvasElement.prototype.captureStream;

/** Huruf Nunito disematkan sebagai data URL, karena SVG yang digambar sebagai gambar tidak boleh memuat file luar. */
async function hurufTersemat() {
  if (fontCss != null) return fontCss;
  try {
    // Satu file huruf bisa dipakai beberapa ketebalan (huruf variabel); file yang sama cukup disematkan sekali.
    const css = await (await fetch(FONT)).text(), per = new Map();
    for (const blok of css.split("}")) {
      const url = blok.match(/url\((https:[^)]+)\)/)?.[1], tebal = Number(blok.match(/font-weight:\s*(\d+)/)?.[1]);
      if (!url || !/\/\*\s*latin(-ext)?\s*\*\//.test(blok)) continue;
      if (per.has(url)) { per.get(url).tebal.push(tebal); continue; }
      per.set(url, { blok, tebal: [tebal] });
    }
    const bagian = await Promise.all([...per].map(async ([url, { blok, tebal }]) => {
      const b = await (await fetch(url)).blob();
      const data = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
      const rentang = tebal.length > 1 ? `${Math.min(...tebal)} ${Math.max(...tebal)}` : tebal[0];
      return `${blok.replace(url, data).replace(/font-weight:\s*\d+/, `font-weight: ${rentang}`)}}`;
    }));
    fontCss = bagian.join("\n");
  } catch {
    fontCss = "";
  }
  return fontCss;
}

/** Salinan SVG dengan gaya tetap ditulis langsung, dan daftar pasangan elemen asli-salinan yang bergerak. */
function salin(svg, anims, latar) {
  const klon = svg.cloneNode(true), asli = [svg, ...svg.querySelectorAll("*")], tiru = [klon, ...klon.querySelectorAll("*")];
  // Hanya nilai yang berbeda dari induknya yang ditulis, supaya teks SVG per bingkai tetap ringkas.
  const nilai = new Map();
  asli.forEach((e, i) => {
    const cs = getComputedStyle(e), induk = nilai.get(e.parentElement), v = {};
    for (const p of STATIS) {
      v[p] = cs.getPropertyValue(p);
      if (v[p] && !v[p].startsWith("url(") && v[p] !== induk?.[p]) tiru[i].style.setProperty(p, v[p]);
    }
    nilai.set(e, v);
  });
  const target = new Set(anims.map((a) => a.effect?.target).filter(Boolean)), gerak = [];
  asli.forEach((e, i) => { if (target.has(e)) gerak.push([e, tiru[i]]); });
  klon.setAttribute("width", 1920);
  klon.setAttribute("height", 1080);
  klon.style.background = latar;
  return { klon, gerak };
}

function gambarBingkai(ctx, svg, klon, gerak) {
  for (const [e, k] of gerak) {
    const cs = getComputedStyle(e);
    for (const p of GERAK) k.style.setProperty(p, cs.getPropertyValue(p));
    k.style.display = cs.opacity === "0" ? "none" : "";
  }
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(klon)], { type: "image/svg+xml" }));
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => { ctx.drawImage(img, 0, 0, 1920, 1080); URL.revokeObjectURL(url); ok(); };
    img.onerror = () => { URL.revokeObjectURL(url); ok(); };
    img.src = url;
  });
}

/**
 * Putar pm dari awal sambil merekam. progres(f) dipanggil dengan 0..1; kembalikan objek { batal() }.
 * Selesai: file diunduh dengan nama `nama`.mp4 atau .webm.
 */
export async function rekam(pm, nama, progres) {
  const svg = pm.root.querySelector(".pm-layar > svg");
  const latar = getComputedStyle(pm.root.querySelector(".pm-layar")).backgroundColor;
  pm.jeda();
  pm.ke(0);
  const css = await hurufTersemat();
  const { klon, gerak } = salin(svg, pm.anims, latar);
  if (css) klon.insertAdjacentHTML("afterbegin", `<style>${css}</style>`);
  const kanvas = Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 }), ctx = kanvas.getContext("2d");
  ctx.fillStyle = latar;
  ctx.fillRect(0, 0, 1920, 1080);
  await gambarBingkai(ctx, svg, klon, gerak);
  const aliran = kanvas.captureStream(30);
  aliranSuara()?.getAudioTracks().forEach((t) => aliran.addTrack(t));
  const jenis = JENIS.find((j) => MediaRecorder.isTypeSupported(j)) || "";
  const rek = new MediaRecorder(aliran, { mimeType: jenis, videoBitsPerSecond: 8_000_000 }), potong = [];
  let batal = false, jalan = true;
  rek.ondataavailable = (e) => e.data.size && potong.push(e.data);
  const selesai = new Promise((ok) => { rek.onstop = ok; });
  rek.start(1000);
  pm.main();
  (async function putar() {
    while (jalan) {
      await gambarBingkai(ctx, svg, klon, gerak);
      progres(Math.min(pm.waktu / pm.durasi, 1));
      if (batal || (!pm.jalan && pm.waktu >= pm.durasi - 1)) break;
      await new Promise(requestAnimationFrame);
    }
    jalan = false;
    await new Promise((ok) => setTimeout(ok, 400));
    rek.stop();
  })();
  selesai.then(() => {
    aliran.getTracks().forEach((t) => t.stop());
    if (batal) return;
    const ext = rek.mimeType.includes("mp4") ? "mp4" : "webm";
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob(potong, { type: rek.mimeType })), download: `${nama}.${ext}` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  });
  return { batal() { batal = true; pm.jeda(); }, selesai };
}
