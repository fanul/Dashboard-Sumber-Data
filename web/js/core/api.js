// Satu-satunya modul yang memanggil fetch: API lokal simulasi target dan isian target pengguna.
const KEY = "simtarget.target";

/** Target isian pengguna (misalnya iuran dari RKAT), disimpan di browser. */
export function overrides() {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
}

export function setOverride(key, value) {
  const o = overrides();
  if (value == null || value === "") delete o[key]; else o[key] = Number(value);
  localStorage.setItem(KEY, JSON.stringify(o));
}

async function get(path, params = {}) {
  const o = overrides();
  const q = new URLSearchParams({ ...params, ...(Object.keys(o).length ? { target: JSON.stringify(o) } : {}) });
  const res = await fetch(`${path}?${q}`, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${path} gagal dimuat (${res.status})`);
  return res.json();
}

export const nasional = () => get("/api/nasional");
export const breakdown = (indikator, metode, lapisan, dasar) => get("/api/breakdown", { indikator, metode, lapisan, dasar });
export const metode = () => get("/api/metode");
