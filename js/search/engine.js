// Pencarian indikator dengan vektor TF-IDF atas kata dan trigram huruf,
// sehingga salah ketik ringan tetap menemukan indikator yang tepat. Tanpa DOM.

const normalize = (s) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ");

/** Tambahkan fitur kata (bobot w) dan trigram huruf (bobot w*gramWeight) ke map. */
function features(text, w, map, gramWeight = 0.35) {
  for (const word of normalize(text).split(/\s+/).filter(Boolean)) {
    map.set(`w:${word}`, (map.get(`w:${word}`) || 0) + w);
    const padded = `  ${word} `;
    for (let i = 0; i < padded.length - 2; i++) {
      const key = `g:${padded.slice(i, i + 3)}`;
      map.set(key, (map.get(key) || 0) + w * gramWeight);
    }
  }
  return map;
}

/**
 * Bangun indeks dari daftar dokumen [{ fields: [[teks, bobot], ...] }].
 * Kembalikan fungsi rank(query) -> [{ i, s }] urut skor menurun.
 */
export function buildIndex(docs) {
  const maps = docs.map((d) => d.fields.reduce((m, [text, w]) => features(text || "", w, m), new Map()));
  const df = new Map();
  for (const m of maps) for (const k of m.keys()) df.set(k, (df.get(k) || 0) + 1);
  const idf = (k) => Math.log(1 + (maps.length + 1) / ((df.get(k) || 0) + 1));
  const vector = (m) => {
    const v = new Map();
    let norm = 0;
    for (const [k, x] of m) {
      const y = x * idf(k);
      v.set(k, y);
      norm += y * y;
    }
    norm = Math.sqrt(norm) || 1;
    for (const [k, y] of v) v.set(k, y / norm);
    return v;
  };
  const vectors = maps.map(vector);
  return (query) => {
    const q = vector(features(query, 0.6, new Map(), 1));
    return vectors.map((v, i) => {
      let s = 0;
      for (const [k, x] of q) s += x * (v.get(k) || 0);
      return { i, s };
    }).sort((a, b) => b.s - a.s);
  };
}
