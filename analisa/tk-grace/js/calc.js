// Hitungan rasio, pertumbuhan, tanda kantor, dan agregat kanwil. Fungsi murni.

export const PAIRS = [
  { a: 1, b: 2, label: "2025 ke 2026" },
  { a: 0, b: 1, label: "2024 ke 2025" },
  { a: 0, b: 2, label: "2024 ke 2026" },
];

/** Kantor kecil (TK aktif di bawah batas ini) tidak diberi tanda agar rasio tidak bising. */
export const MIN_TK = 5000;

export const FLAGS = {
  lonjak: { label: "Lonjakan grace", desc: "Rasio grace naik 20 poin persen atau lebih." },
  bayar: { label: "TK membayar turun", desc: "TK yang membayar turun lebih dari 10%." },
  bersih: { label: "Kemungkinan pembersihan data", desc: "Rasio turun 15 pp atau lebih sementara TK aktif turun lebih dari 25%. Rasio membaik karena TK grace keluar, bukan karena membayar." },
  tinggi: { label: "Rasio di atas 50%", desc: "Lebih dari separuh TK aktif berstatus grace pada periode akhir." },
};

const ratio = (g, a) => (a > 0 ? g / a : null);
const rel = (b, a) => (a > 0 ? b / a - 1 : null);

/** Ringkasan satu kumpulan kantor di satu periode. */
export function total(rows, i) {
  let a = 0, g = 0;
  for (const k of rows) { a += k.a[i]; g += k.g[i]; }
  return { a, g, p: a - g, r: ratio(g, a) };
}

/** Metrik perbandingan periode A ke B untuk satu kantor atau satu agregat {a:[], g:[]}. */
export function compare(k, A, B) {
  const aA = k.a[A], aB = k.a[B], gA = k.g[A], gB = k.g[B];
  const pA = aA - gA, pB = aB - gB, rA = ratio(gA, aA), rB = ratio(gB, aB);
  return {
    aA, aB, gA, gB, pA, pB, rA, rB,
    dpp: rA != null && rB != null ? rB - rA : null,
    da: aB - aA, dg: gB - gA, dp: pB - pA,
    ga: rel(aB, aA), gg: rel(gB, gA), gp: rel(pB, pA),
  };
}

/** Daftar tanda untuk satu kantor pada perbandingan A ke B. */
export function flagsOf(m) {
  if (m.aB < MIN_TK) return [];
  const f = [];
  if (m.aA >= MIN_TK && m.dpp != null && m.dpp >= 0.2) f.push("lonjak");
  if (m.pA >= 3000 && m.pB < m.pA * 0.9) f.push("bayar");
  if (m.aA >= MIN_TK && m.dpp != null && m.dpp <= -0.15 && m.aB < m.aA * 0.75) f.push("bersih");
  if (m.rB != null && m.rB >= 0.5) f.push("tinggi");
  return f;
}

/** Gabungkan kantor menjadi seri {a:[3], g:[3]}. */
export function series(rows) {
  const s = { a: [0, 0, 0], g: [0, 0, 0] };
  for (const k of rows) for (let i = 0; i < 3; i++) { s.a[i] += k.a[i]; s.g[i] += k.g[i]; }
  return s;
}

/** Agregat per kanwil, lengkap dengan porsi kenaikan grace terhadap total yang diberikan. */
export function byKanwil(rows, kanwil, A, B) {
  const all = compare(series(rows), A, B);
  return kanwil.map((w) => {
    const sub = rows.filter((k) => k.w === w.kode);
    const s = series(sub);
    const m = compare(s, A, B);
    return {
      ...w, ...m, s, n: sub.filter((k) => k.a[B] > 0).length,
      r: [0, 1, 2].map((i) => ratio(s.g[i], s.a[i])),
      share: all.dg ? m.dg / all.dg : null,
      graceShare: ratio(m.gB, all.gB),
    };
  }).filter((w) => w.s.a.some((v) => v > 0));
}

/** Urutkan salinan daftar berdasarkan kunci; nilai kosong selalu di bawah. */
export function sortBy(list, key, dir) {
  const get = typeof key === "function" ? key : (x) => x[key];
  return [...list].sort((x, y) => {
    const a = get(x), b = get(y);
    if (a == null && b == null) return 0;
    if (a == null) return 1;
    if (b == null) return -1;
    const c = typeof a === "string" ? a.localeCompare(b, "id") : a - b;
    return dir === "asc" ? c : -c;
  });
}

/** Korelasi peringkat Spearman sederhana (tanpa koreksi nilai kembar). */
export function spearman(xs, ys) {
  const rank = (v) => {
    const idx = v.map((x, i) => [x, i]).sort((p, q) => p[0] - q[0]);
    const r = new Array(v.length);
    idx.forEach(([, i], j) => { r[i] = j; });
    return r;
  };
  const n = xs.length;
  if (n < 3) return null;
  const rx = rank(xs), ry = rank(ys);
  let d2 = 0;
  for (let i = 0; i < n; i++) d2 += (rx[i] - ry[i]) ** 2;
  return 1 - (6 * d2) / (n * (n * n - 1));
}
