// Bab 12 animasi kantor: analisa khusus kantor ini dari angkanya sendiri. Strategi BAU bertumpu pada segmen apa,
// tambahan dari mana, faktor X (kenaikan yang dibutuhkan dibanding kenaikan alami P50), dan uji wajar faktor X
// dengan ekonometrika panel (peluang dan seberapa sering laju setinggi itu pernah terjadi).
import { A, label, paragraf } from "../ui/adegan.js";
import { nf, pct, val } from "../core/fmt.js";

const WAJAR = 1.5, BERAT = 3;

/** Angka analisa: segmen andalan, segmen tercepat, gap terbesar, faktor X, dan status kewajarannya. */
export function analisa(r, m) {
  const sg = Object.keys(r.segmen_real || {}), tot = sg.reduce((t, k) => t + r.segmen_real[k], 0);
  const andalan = sg.length ? sg.reduce((a, b) => (r.segmen_real[b] > r.segmen_real[a] ? b : a)) : null;
  const laju = (k) => (r.segmen_lalu?.[k] > 0 ? r.segmen_real[k] / r.segmen_lalu[k] - 1 : null);
  const cepat = sg.filter((k) => laju(k) != null && r.segmen_real[k] >= 0.05 * tot).sort((a, b) => laju(b) - laju(a))[0] ?? null;
  const gapSeg = (k) => (r.segmen?.[k] ?? 0) - (r.segmen_baseline?.[k] ?? 0);
  const tambah = sg.length ? sg.reduce((a, b) => (gapSeg(b) > gapSeg(a) ? b : a)) : null;
  const naikAlami = m.alami_p50 - r.realisasi, naikPerlu = r.target - r.realisasi;
  const x = naikAlami > 0 ? naikPerlu / naikAlami : null, e = m.eko;
  const tanya = x == null ? naikPerlu > 0 : x > BERAT || (e?.pernah != null && e.pernah < 0.05);
  const status = naikPerlu <= 0 ? "aman" : tanya ? "tanya" : x <= WAJAR ? "wajar" : "berat";
  return { tot, andalan, cepat, laju, tambah, gapSeg, x, naikAlami, naikPerlu, status, e };
}

export function babAnalisa(l, c, b) {
  const { r, s, ket } = c, m = b?.m || c.mc?.kantor?.find((x) => x.kode === r.kode);
  if (!m || !r.realisasi) return;
  const a = analisa(r, m), isi = [];
  l.bab("Analisa cabang");
  ket(`Bab ${c.u?.peserta ? 13 : 12} · Apa arti semua angka ini untuk ${r.nama}?`);
  l.tunggu(1500);
  const kartuIni = (y, baris, pair) => { const g = label(l, 80, y, baris, pair, "start", 14); isi.push(g); return g; };
  if (a.andalan) {
    const k = kartuIni(158, ["Strategi BAU bertumpu pada", `${a.andalan}: ${pct(r.segmen_real[a.andalan] / a.tot, 0)} realisasi ${c.d.tahun_realisasi}` +
      (a.cepat ? `; tumbuh paling cepat ${a.cepat} (${a.laju(a.cepat) >= 0 ? "+" : ""}${pct(a.laju(a.cepat), 1)} setahun)` : "")], "ungu");
    ket("Ini tumpuan yang sudah berjalan. Kalau segmen ini melambat, target ikut terancam.");
    l.bunyi("pop", 0).muncul(k, 450, 8).tunggu(3800);
  }
  if (a.tambah && a.gapSeg(a.tambah) > 0) {
    const sisa = r.kolam ? Math.max(r.kolam - r.realisasi, 0) : null;
    const k = kartuIni(222, ["Yang perlu ditambah untuk menaikkan peluang", `segmen ${a.tambah}: target ${val(r.segmen[a.tambah], s)}, baseline ${val(r.segmen_baseline[a.tambah], s)}, kurang ${val(a.gapSeg(a.tambah), s)}` +
      (sisa ? `; sisa potensi kab/kota ${val(sisa, s)}` : "")], "biru");
    ket(`Kekurangan terbesar ada di ${a.tambah}. Kejar dari sisa potensi yang belum terdaftar.`);
    l.bunyi("pop", 2).muncul(k, 450, 8).tunggu(3800);
  }
  const fx = a.x == null ? (a.naikPerlu > 0 ? "tren tidak naik, seluruh kenaikan harus dari usaha tambahan" : "target tidak di atas realisasi")
    : `${val(a.naikPerlu, s)} ÷ ${val(a.naikAlami, s)} = ${nf(a.x, 2)} kali`;
  const k3 = kartuIni(286, ["Faktor X: kenaikan yang dibutuhkan ÷ kenaikan alami (P50)", fx], a.status === "tanya" ? "pink" : a.status === "berat" ? "kuning" : "hijau");
  ket(a.x == null ? "Faktor X tidak bisa dihitung karena tren kantor tidak naik." : `Butuh usaha ${nf(a.x, 1)} kali dari kenaikan alami supaya target tercapai.`);
  l.bunyi("pop", 4).muncul(k3, 450, 8).tunggu(4000);
  if (a.e) {
    const k4 = kartuIni(350, ["Uji wajar dengan ekonometrika panel", `perlu tumbuh ${pct(a.e.tumbuh_perlu, 1)} setahun, model memperkirakan ${pct(a.e.tumbuh_model, 1)}; ` +
      `laju setinggi itu pernah dicapai ${pct(a.e.pernah ?? 0, 0)} kantor-tahun dulu`], "violet");
    ket("Ekonometrika melihat semua kantor di masa lalu: seberapa sering laju sebesar ini benar terjadi.");
    l.bunyi("pop", 6).muncul(k4, 450, 8).tunggu(4500);
  }
  const putus = {
    aman: "Target tidak di atas realisasi: cukup jaga kinerja yang ada.",
    wajar: `Faktor X di bawah ${nf(WAJAR, 1)}: target wajar, cukup dorongan kecil di segmen yang kurang.`,
    berat: `Faktor X antara ${nf(WAJAR, 1)} dan ${nf(BERAT, 0)}: target berat, perlu program tambahan yang jelas di segmen yang kurang.`,
    tanya: "Tanda tanya: kenaikan yang diminta jauh di atas tren dan jarang pernah terjadi. Perlu ditinjau ulang, atau dijelaskan sumber tambahannya.",
  }[a.status];
  const p = paragraf(l, 82, 430, `Kesimpulan ${r.nama}: ${putus}${a.e && a.e.r2 < 0.2 ? ` Ekonometrika hanya menjelaskan ${pct(a.e.r2, 0)} variasi, jadi pakai sebagai rambu, bukan keputusan akhir.` : ""}`, 800, 13, { tebal: true });
  ket(a.status === "tanya" ? "Faktor X terlalu besar." : "Ringkasan untuk kantor ini.", a.status === "tanya" ? A.pink : a.status === "berat" ? A.oranye : A.hijau);
  l.bunyi(a.status === "tanya" ? "gagal" : "hasil").muncul(p.g, 500).tunggu(8000);
  l.bersama(...[...isi, p.g].map((e) => (q) => q.hilang(e, 300)));
}
