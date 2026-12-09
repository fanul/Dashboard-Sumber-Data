// Satu-satunya modul yang memanggil fetch: API lokal simulasi target, tahun simulasi, dan isian target pengguna.
const KEY = "simtarget.target";
const SKW = "simtarget.skenarioKw";
const TH = "simtarget.tahun";

/** Skenario kanwil pilihan pengguna ("" = otomatis menurut uji mundur), dibagi antara halaman Kanwil dan Breakdown. */
export const skenarioKw = () => localStorage.getItem(SKW) || "";
export const setSkenarioKw = (v) => localStorage.setItem(SKW, v || "");

/** Tahun simulasi terakhir yang dipilih, dibagi antarhalaman. */
export const tahunAktif = () => Number(localStorage.getItem(TH)) || 2027;
export const setTahun = (t) => localStorage.setItem(TH, String(t));

function semua() {
  let o;
  try { o = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { o = {}; }
  const lama = Object.entries(o).filter(([, v]) => typeof v === "number");  // format lama: target 2027 tanpa tahun
  if (lama.length) o = { ...Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v !== "number")), 2027: { ...(o[2027] || {}), ...Object.fromEntries(lama) } };
  return o;
}

/** Target isian pengguna untuk satu tahun (misalnya iuran dari RKAT), disimpan di browser. */
export function overrides(tahun) {
  return semua()[tahun] || {};
}

export function setOverride(tahun, key, value) {
  const o = semua(), t = { ...(o[tahun] || {}) };
  if (value == null || value === "") delete t[key]; else t[key] = Number(value);
  o[tahun] = t;
  localStorage.setItem(KEY, JSON.stringify(o));
}

const KK = "simtarget.kunci";

/** Kunci target per tahun: {tk_total: {_total}, tk_jkk: {PPU: angka|null}, jakon: {Jakon}, tk_jht: {_total, PPU, ...},
 * kantor: {tk_jkk: {kode: angka}}}. Kunci nasional dipasang di halaman Target Nasional, kunci kantor di Breakdown. */
export function kunci(tahun) {
  try { return JSON.parse(localStorage.getItem(KK) || "{}")[tahun] || {}; } catch { return {}; }
}

export function setKunci(tahun, ubah) {
  let o;
  try { o = JSON.parse(localStorage.getItem(KK) || "{}"); } catch { o = {}; }
  o[tahun] = ubah(structuredClone(o[tahun] || {}));
  localStorage.setItem(KK, JSON.stringify(o));
}

/** Isian target lama per indikator (simtarget.target) dipindah sekali ke kunci total program, lalu dihapus. */
(function pindahIsianLama() {
  const lama = semua();
  if (!Object.keys(lama).length) return;
  for (const [th, isi] of Object.entries(lama)) {
    setKunci(th, (k) => {
      for (const [key, v] of Object.entries(isi)) {
        const sel = key === "jakon" ? "Jakon" : "_total";
        k[key] = { ...(k[key] || {}) };
        if (!(sel in k[key])) k[key][sel] = v;
      }
      return k;
    });
  }
  localStorage.removeItem(KEY);
})();

function kunciParam(indikator, tahun) {
  const k = kunci(tahun), out = indikator ? { ...k, kantor: k.kantor?.[indikator] || {} } : { ...k };
  if (!indikator) delete out.kantor;
  return Object.values(out).some((v) => Object.keys(v || {}).length) ? { kunci: JSON.stringify(out) } : {};
}

function query(params) {
  const o = params.tahun ? overrides(params.tahun) : {};
  return new URLSearchParams({ ...params, ...(Object.keys(o).length ? { target: JSON.stringify(o) } : {}) });
}

async function get(path, params = {}) {
  const res = await fetch(`${path}?${query(params)}`, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${path} gagal dimuat (${res.status})`);
  return res.json();
}

export const nasional = (tahun) => get("/api/nasional", { tahun, ...kunciParam(null, tahun) });
const bd = (indikator, metode, lapisan, dasar, tahun, model, rumus) =>
  ({ indikator, metode, lapisan, dasar, tahun, ...(model ? { model } : {}), ...(rumus ? { rumus } : {}), ...kunciParam(indikator, tahun),
    ...(metode === "kanwil" && skenarioKw() ? { skenario_kw: skenarioKw() } : {}) });
export const breakdown = (...a) => get("/api/breakdown", bd(...a));
/** Rentang target dan peluang tercapai dari 2.000 putaran acak, dengan pilihan yang sama dengan breakdown. */
export const monteCarlo = (...a) => get("/api/monte-carlo", bd(...a));
export const metode = () => get("/api/metode");
export const ujiPorsi = (indikator) => get("/api/uji-porsi", { indikator });

/** Titik uji mundur satu rumus nasional dan proyeksinya, untuk animasi di naskah. */
export const ujiMundur = (params) => get("/api/uji-mundur", params);

/** Rumus kandidat yang dicoba untuk satu kantor, titik uji mundurnya, dan forecast-nya, untuk animasi di naskah. */
export const ujiKantor = (kode, indikator, tahun, target) => get("/api/uji-kantor", { kode, indikator, tahun, target_kantor: target });

/** Satu kantor, semua program: target per program, segmen, dan skala usaha (kunci kantor semua indikator ikut). */
/** Target tiap kanwil untuk semua program (TK JKK, JHT, JP, iuran). */
export function kanwilProgram(indikator, tahun) {
  const k = kunci(tahun);
  return get("/api/kanwil-program", { indikator, metode: "kanwil", lapisan: "teknikal", dasar: "uji", tahun, ...(Object.keys(k).length ? { kunci: JSON.stringify(k) } : {}), ...(skenarioKw() ? { skenario_kw: skenarioKw() } : {}) });
}

/** Diagnosis lapis terikat per kantor dengan kerangka lima lapis (services/analisa_layer.py). */
let _layer = null;
export const analisaLayer = () => (_layer ||= get("/api/analisa-layer", {}).catch((e) => { _layer = null; throw e; }));

export function kantorRinci(kode, indikator, metode, lapisan, dasar, tahun, model, rumus) {
  const k = kunci(tahun);
  return get("/api/kantor-rinci", { kode, indikator, metode, lapisan, dasar, tahun, ...(model ? { model } : {}), ...(rumus ? { rumus } : {}),
    ...(Object.keys(k).length ? { kunci: JSON.stringify(k) } : {}), ...(metode === "kanwil" && skenarioKw() ? { skenario_kw: skenarioKw() } : {}) });
}
