// Keadaan halaman. Komponen membaca dari sini dan memanggil update().
export const state = {
  data: null,
  metrik: "tk_aktif_jkk",
  mode: "kum",      // indikator kumulatif: "kum" apa adanya, "bln" selisih bulan ke bulan
  seg: -1,          // indeks segmen, -1 = semua
  wil: -1,
  ska: -1,
  kol: "",          // kolektibilitas piutang, "" = semua
  tahun: new Set(), // tahun yang digambar
  acuan: 0,         // indeks bulan acuan kartu
};

const subs = [];
export const subscribe = (fn) => subs.push(fn);

export function update(patch) {
  Object.assign(state, patch);
  subs.forEach((fn) => fn(state, Object.keys(patch)));
}
