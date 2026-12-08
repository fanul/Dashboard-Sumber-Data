// Hitungan komposisi: jumlah vektor per kantor, pecahan per segmen, program, paket, dan skala. Fungsi murni.
// Urutan isi vektor per periode ada di data.json "kolom": jkk[PU,BPU,PMI], jht[PU,BPU,PMI], jp[PU], jkk/jht/jp per skala 0..5.

export const PROG = {
  jkk: { label: "JKK dan JKM", seg: [0, 1, 2], skala: [7, 8, 9, 10, 11, 12] },
  jht: { label: "JHT", seg: [3, 4, 5], skala: [13, 14, 15, 16, 17, 18] },
  jp: { label: "JP", seg: [6, -1, -1], skala: [19, 20, 21, 22, 23, 24] },
};

export const WARNA_SEG = ["#8b74e8", "#2fb0d6", "#eaa92a"];
/** Warna netral halaman analisa (--neutral di tk-grace) untuk kelompok bukan pemberi kerja. */
export const NETRAL = "#d4cbee";
export const WARNA_SKALA = [NETRAL, "#5b8def", "#b56ee0", "#ee6f92", "#f0874a", "#3fb27a"];
export const WARNA_PAKET = ["#3fb27a", "#5b8def", "#eaa92a"];
export const PAKET = ["JKK, JKM, JHT, dan JP", "JKK, JKM, dan JHT", "Hanya JKK dan JKM"];

const N = 25;

/** Jumlah vektor semua kantor per periode: larik [periode][25]. */
export function total(rows, nPer) {
  const out = Array.from({ length: nPer }, () => new Array(N).fill(0));
  for (const k of rows) for (let p = 0; p < nPer; p++) {
    const v = k.v[p];
    for (let i = 0; i < N; i++) out[p][i] += v[i];
  }
  return out;
}

const at = (v, i) => (i < 0 ? 0 : v[i]);

/** Ringkasan satu vektor: program, segmen, paket, skala. */
export function ringkas(v) {
  const jkk = v[0] + v[1] + v[2], jht = v[3] + v[4] + v[5], jp = v[6];
  const seg = (p) => PROG[p].seg.map((i) => at(v, i));
  const skala = (p) => PROG[p].skala.map((i) => v[i]);
  return {
    jkk, jht, jp, seg, skala,
    paket: [jp, Math.max(jht - jp, 0), Math.max(jkk - jht, 0)],
    prog: (p) => ({ jkk, jht, jp })[p],
  };
}

/** Pecahan aman: null bila penyebut nol. */
export const bagi = (a, b) => (b > 0 ? a / b : null);

/** Pertumbuhan relatif dari a ke b. */
export const tumbuh = (a, b) => (a > 0 ? b / a - 1 : null);

/** Urutkan salinan baris menurut kunci (string atau fungsi), null di akhir. */
export function sortBy(rows, key, dir) {
  const get = typeof key === "function" ? key : (r) => r[key];
  const sgn = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const x = get(a), y = get(b);
    if (x == null && y == null) return 0;
    if (x == null) return 1;
    if (y == null) return -1;
    return (typeof x === "string" ? x.localeCompare(y) : x - y) * sgn;
  });
}

/** Ringkasan per kanwil untuk periode p dan pembanding q. */
export function perKanwil(rows, kanwil, p, q) {
  return kanwil.map((w) => {
    const ks = rows.filter((k) => k.w === w.kode);
    const t = total(ks, Math.max(p, q) + 1);
    return { kode: w.kode, nama: w.nama, n: ks.filter((k) => k.v[p][0] + k.v[p][1] + k.v[p][2] > 0).length, r: ringkas(t[p]), r0: ringkas(t[q]) };
  }).filter((w) => w.n > 0);
}
