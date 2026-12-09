// Bab 11 animasi kantor: peluang Monte Carlo dibandingkan dengan tiga cara lain (services/peluang_banding.py):
// rumus z normal, bootstrap deviasi-error historis, dan ekonometrika panel laju tumbuh kantor. Lalu kesimpulannya.
import { A, kartu, paragraf, pas } from "../ui/adegan.js";
import { nf, pct } from "../core/fmt.js";

const X0 = 540, LB = 260;

function daftar(m, mc) {
  return [
    ["Monte Carlo normal", `${nf(mc.putaran)} ulangan dengan angka acak lonceng (bab 9 dan 10)`, m.peluang, "ungu"],
    ["Rumus z", "tanpa ulangan: jarak target ke P50 dibaca di tabel lonceng", m.peluang_z, "biru"],
    ["Bootstrap historis", "angka acak diambil dari selisih forecast yang benar-benar pernah terjadi", m.peluang_bootstrap, "violet"],
    ["Ekonometrika panel", m.eko ? `regresi laju tumbuh semua kantor (${nf(m.eko.n)} kantor-tahun, R² ${nf(m.eko.r2, 2)})` : "data kantor kurang", m.eko?.peluang, "oranye"],
  ].filter((x) => x[2] != null && Number.isFinite(x[2]));
}

export function babBanding(l, c) {
  const { r, ket, mc } = c, m = mc?.kantor?.find((x) => x.kode === r.kode);
  if (!m || m.peluang_z == null) return null;
  const cara = daftar(m, mc);
  l.bab("Pembanding peluang", true);
  ket(`Bab 11 · Apakah peluang ${pct(m.peluang, 0)} masuk akal? Peluang dihitung ulang dengan ${cara.length - 1} cara lain yang asumsinya berbeda.`);
  l.tunggu(1800);
  const isi = [];
  cara.forEach(([nama, cr, p, pair], i) => {
    const y = 150 + i * 70, g = l.el("g");
    kartu(l, pair, g, 12).ukur(60, y - 6, 840, 60);
    pas(l.teks(82, y + 18, nama, { uk: 14, tebal: true }, g), X0 - 110);
    pas(l.teks(82, y + 38, cr, { uk: 11, kelas: "mut" }, g), X0 - 100);
    l.el("rect", { x: X0, y: y + 6, width: LB, height: 22, rx: 8, fill: "#ffffff", "fill-opacity": 0.7 }, "", g);
    const b = l.el("rect", { x: X0, y: y + 6, width: Math.max(LB * p, 3), height: 22, rx: 8, fill: `url(#pgL-${pair})`, filter: "url(#pgsh)" });
    const t = l.teks(X0 + LB + 14, y + 23, pct(p, 0), { uk: 17, tebal: true, warna: A[pair] });
    ket(`${nama}: ${cr}.`);
    l.bunyi("pop", i * 2).muncul(g, 400, 6).tumbuh(b, 800).muncul(t, 300).tunggu(3800);
    isi.push(g, b, t);
  });
  const ps = cara.map((x) => x[2]), lo = Math.min(...ps), hi = Math.max(...ps), rata = ps.reduce((a, b) => a + b, 0) / ps.length;
  const seia = hi - lo <= 0.15, yk = 150 + cara.length * 70 + 14;
  const teks = `Kesimpulan: ${cara.length} cara memberi ${pct(lo, 0)} sampai ${pct(hi, 0)}, rata-rata ${pct(rata, 0)}. ` +
    (seia ? "Rentangnya sempit, jadi angka peluang ini cukup kokoh walau asumsinya diganti. "
      : "Rentangnya lebar, jadi angka peluang ini peka terhadap asumsi; pakai rentangnya, bukan satu angka. ") +
    (m.eko && m.eko.r2 < 0.2 ? `Ekonometrika hanya menjelaskan ${pct(m.eko.r2, 0)} naik-turun laju kantor, jadi dipakai sebagai pembanding saja.` : "");
  const p = paragraf(l, 64, yk + 4, teks, 820, 12, { tebal: true });
  ket(seia ? "Intinya: semua cara memberi angka yang mirip." : "Intinya: hasil antarcara cukup berbeda, jadi perhatikan rentangnya.", seia ? A.hijau : A.oranye);
  l.bunyi(seia ? "lulus" : "tik").muncul(p.g, 500).tunggu(7000);
  l.bersama(...[...isi, p.g].map((e) => (q) => q.hilang(e, 300)));
  return { m, lo, hi, rata };
}
