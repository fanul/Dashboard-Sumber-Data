// Satu-satunya modul yang memanggil fetch: API lokal simulasi target, tahun simulasi, dan isian target pengguna.
const KEY = "simtarget.target";
const TH = "simtarget.tahun";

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

/** Kunci target per tahun: {tk_jkk: {PPU: angka|null, _total: angka}, jakon: {Jakon: ...}, kantor: {tk_jkk: {kode: angka}}}. */
export function kunci(tahun) {
  try { return JSON.parse(localStorage.getItem(KK) || "{}")[tahun] || {}; } catch { return {}; }
}

export function setKunci(tahun, ubah) {
  let o;
  try { o = JSON.parse(localStorage.getItem(KK) || "{}"); } catch { o = {}; }
  o[tahun] = ubah(structuredClone(o[tahun] || {}));
  localStorage.setItem(KK, JSON.stringify(o));
}

function kunciParam(indikator, tahun) {
  const k = kunci(tahun), out = { ...k, kantor: k.kantor?.[indikator] || {} };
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

export const nasional = (tahun) => get("/api/nasional", { tahun });
const bd = (indikator, metode, lapisan, dasar, tahun, model, rumus) =>
  ({ indikator, metode, lapisan, dasar, tahun, ...(model ? { model } : {}), ...(rumus ? { rumus } : {}), ...kunciParam(indikator, tahun) });
export const breakdown = (...a) => get("/api/breakdown", bd(...a));
/** Rentang target dan peluang tercapai dari 2.000 putaran acak, dengan pilihan yang sama dengan breakdown. */
export const monteCarlo = (...a) => get("/api/monte-carlo", bd(...a));
export const metode = () => get("/api/metode");

/** Titik uji mundur satu rumus nasional dan proyeksinya, untuk animasi di naskah. */
export const ujiMundur = (params) => get("/api/uji-mundur", params);

/** Rumus kandidat yang dicoba untuk satu kantor, titik uji mundurnya, dan ramalannya, untuk animasi di naskah. */
export const ujiKantor = (kode, indikator, tahun) => get("/api/uji-kantor", { kode, indikator, tahun });
