// Bagian gambar untuk rekam.js: salinan SVG dengan gaya terhitung, huruf Nunito tersemat, dan penggambaran satu
// bingkai ke kanvas. SVG yang digambar sebagai gambar tidak bisa membaca CSS halaman maupun file huruf luar, jadi
// keduanya ditulis langsung ke salinan.
const STATIS = ["fill", "stroke", "stroke-width", "stroke-opacity", "fill-opacity", "stroke-dasharray", "stroke-linecap",
  "font-family", "font-size", "font-weight", "letter-spacing", "paint-order", "stop-color", "stop-opacity"];
const GERAK = ["opacity", "transform", "stroke-dashoffset"];
const FONT = "https://fonts.googleapis.com/css2?family=Nunito:wght@500;600;700;800;900&display=swap";
let fontCss = null;

/** Huruf Nunito sebagai data URL; satu file huruf variabel dipakai beberapa ketebalan, jadi cukup disematkan sekali. */
export async function hurufTersemat() {
  if (fontCss != null) return fontCss;
  try {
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

/** Salinan SVG dengan gaya tetap ditulis langsung (hanya yang berbeda dari induknya), dan pasangan elemen yang bergerak. */
export function salin(svg, anims, latar, lb, tg) {
  const klon = svg.cloneNode(true), asli = [svg, ...svg.querySelectorAll("*")], tiru = [klon, ...klon.querySelectorAll("*")];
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
  klon.setAttribute("width", lb);
  klon.setAttribute("height", tg);
  klon.style.background = latar;
  return { klon, gerak };
}

/** Tanda keadaan semua elemen bergerak; bila sama dengan bingkai sebelumnya, gambar tidak perlu dibuat ulang. */
export function tandaGerak(gerak) {
  let s = "";
  for (const [e, k] of gerak) {
    const cs = getComputedStyle(e), v = GERAK.map((p) => cs.getPropertyValue(p));
    k._v = v;
    s += v.join("|") + ";";
  }
  return s;
}

/** Gambar salinan (dengan nilai gerak dari tandaGerak) ke kanvas. */
export function gambarBingkai(ctx, klon, gerak, latar, lb, tg) {
  for (const [, k] of gerak) {
    GERAK.forEach((p, i) => k.style.setProperty(p, k._v[i]));
    k.style.display = k._v[0] === "0" ? "none" : "";
  }
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(klon)], { type: "image/svg+xml" }));
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => { ctx.fillStyle = latar; ctx.fillRect(0, 0, lb, tg); ctx.drawImage(img, 0, 0, lb, tg); URL.revokeObjectURL(url); ok(); };
    img.onerror = () => { URL.revokeObjectURL(url); ok(); };
    img.src = url;
  });
}
