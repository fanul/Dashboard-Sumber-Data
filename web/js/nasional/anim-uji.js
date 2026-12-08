// Animasi uji mundur di naskah nasional: tutup data sesudah tahun asal, ramal, buka kenyataan, ukur meleset,
// hitung MAPE terhadap batas, lalu proyeksi dengan pita 80%. Titik uji mundur datang dari /api/uji-mundur
// (fungsi backtest yang sama dengan tabel uji), jadi angka di animasi sama dengan angka di halaman.
import { tube } from "../ui/clay.js";
import { A, kepala, label, rapikan, sumbu, titik } from "../ui/adegan.js";
import { pct, tiny, val } from "../core/fmt.js";

const KOTAK = { x: 96, y: 150, w: 800, h: 330 };
const jalur = (pts) => pts.map(([x, y], k) => `${k ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

export async function adeganUji(pg, d) {
  const s = d.satuan, pr = d.proyeksi, th = d.tahun, y = d.nilai;
  const band = Array.isArray(pr.bawah) && pr.bawah.every((v) => v != null);
  const semua = [...y, ...pr.nilai, ...d.bt.map((b) => b.prediksi), ...(band ? [...pr.bawah, ...pr.atas] : [])];
  const pad = (Math.max(...semua) - Math.min(...semua)) * 0.06;
  const r = rapikan(Math.min(...semua) - pad, Math.max(...semua) + pad);
  const x0 = th[0], x1 = Math.max(th.at(-1), ...pr.tahun);
  const ket = await kepala(pg, `Uji mundur rumus ${d.model}`, `${d.nama}: seberapa jauh rumus ini meleset kalau dipakai di masa lalu?`);
  const { px, py, g } = sumbu(pg, KOTAK, x0, x1, r.lo, r.hi, r.step, (v) => (s === "rupiah" ? val(v, s) : tiny(v)));
  await pg.muncul(g, 500);

  await ket(`Titik ungu: realisasi ${th[0]} sampai ${th.at(-1)}.`);
  const nyata = th.map((t, k) => [px(t), py(y[k])]);
  const garis = pg.el("g", {}, tube(jalur(nyata), "pg", "ungu", { w: 4 }));
  const dots = pg.el("g");
  nyata.forEach(([x, yy]) => titik(pg, x, yy, "ungu", 5.5, dots));
  await Promise.all([pg.gambar(garis, 1300), pg.muncul(dots, 1300)]);
  await pg.tunggu(400);

  const asal = [...new Set(d.bt.map((b) => b.asal))].sort((a, b) => a - b);
  const pes = [];
  const tally = pg.teks(KOTAK.x + 14, KOTAK.y + 18, "", { uk: 15, tebal: true });
  for (const [k, a] of asal.entries()) {
    const pelan = k === 0, akhir = k === asal.length - 1, kali = pelan ? 1 : 0.35;
    const titikA = d.bt.filter((b) => b.asal === a), ia = th.indexOf(a);
    if (pelan) await ket(`Langkah 1: pura-pura sekarang tahun ${a}. Data sesudahnya ditutup.`);
    const xl = px(a + 0.5);
    const tutup = pg.el("rect", { x: xl, y: KOTAK.y - 4, width: KOTAK.x + KOTAK.w - xl + 4, height: KOTAK.h + 8, class: "pg-tutup" });
    await pg.muncul(tutup, 500 * kali);
    if (pelan) await ket(`Langkah 2: rumus ${d.model} meramal ${a + 1} hanya dari data sampai ${a} (oranye).`);
    const ram = [[px(a), py(y[ia])], ...titikA.map((b) => [px(b.asal + b.h), py(b.prediksi)])];
    const ramal = pg.el("g", {}, tube(jalur(ram), "pg", "oranye", { w: 3, dash: "7 6" }));
    ram.slice(1).forEach(([x, yy]) => titik(pg, x, yy, "oranye", 5, ramal));
    await pg.muncul(ramal, 800 * kali, 4);
    if (pelan) await ket("Langkah 3: buka kenyataan, ukur jarak ramalan ke realisasi (garis pink).");
    await pg.hilang(tutup, 400 * kali);
    const galat = pg.el("g");
    titikA.forEach((b, j) => {
      const [x, yp] = ram[j + 1], yn = py(b.aktual), pe = Math.abs(b.prediksi - b.aktual) / b.aktual;
      pes.push(pe);
      pg.el("path", { d: `M${x} ${yp}V${yn}`, stroke: A.pink, "stroke-width": 4, "stroke-linecap": "round" }, "", galat);
      if (pelan || akhir) pg.teks(x + 8, (yp + yn) / 2 + 4, pct(pe, 1), { uk: 13, tebal: true, warna: A.pink }, galat);
    });
    tally.textContent = `Titik diuji: ${pes.length}   Rata-rata meleset: ${pct(pes.reduce((t, v) => t + v, 0) / pes.length, 2)}`;
    await Promise.all([pg.gambar(galat, 700 * kali), pg.muncul(galat, 300 * kali), pg.muncul(tally, 300 * kali)]);
    if (pelan) {
      await pg.tunggu(900);
      await ket("Ulangi untuk setiap tahun di masa lalu.");
    }
    await Promise.all([pg.hilang(ramal, 300 * kali), pg.hilang(galat, 300 * kali)]);
  }
  await pg.tunggu(400);
  await mape(pg, d, ket, tally);
  await proyeksi(pg, d, ket, px, py, band);
}

async function mape(pg, d, ket, tally) {
  if (d.mape == null) return;
  const lulus = d.mape <= d.mape_maks, w = lulus ? A.hijau : A.pink;
  await ket("MAPE = rata-rata dari |ramalan − nyata| ÷ nyata, dari semua titik di atas.");
  await pg.hilang(tally, 250);
  const kotak = label(pg, KOTAK.x + 18, KOTAK.y + 22,
    [`MAPE = ${pct(d.mape, 2)} ${lulus ? "≤" : ">"} batas ${pct(d.mape_maks, 0)}`, lulus ? "lulus batas akurasi" : "di atas batas akurasi"],
    lulus ? "hijau" : "pink");
  kotak.querySelector("text").setAttribute("fill", w);
  await pg.muncul(kotak, 500, 6);
  await pg.tunggu(1800);
  await pg.hilang(kotak, 300);
}

async function proyeksi(pg, d, ket, px, py, band) {
  const pr = d.proyeksi, th = d.tahun, s = d.satuan;
  if (!pr.tahun.length) return;
  const awal = [px(th.at(-1)), py(d.nilai.at(-1))];
  const pts = pr.tahun.map((t, k) => [px(t), py(pr.nilai[k])]);
  if (band) {
    await ket("Pita biru: rentang keyakinan 80%, lebarnya dari besar meleset saat uji mundur.");
    const atas = [awal, ...pr.tahun.map((t, k) => [px(t), py(pr.atas[k])])];
    const bawah = pr.tahun.map((t, k) => [px(t), py(pr.bawah[k])]).reverse();
    const pita = pg.el("path", { d: `${jalur([...atas, ...bawah])}Z`, fill: A.biru, "fill-opacity": 0.22 });
    pg.svg.insertBefore(pita, pg.svg.querySelector(".pg-sumbu").nextSibling);
    await pg.muncul(pita, 800);
  } else {
    await ket(`Ramalan rumus ${d.model} dengan semua data. Rentang 80% hanya dihitung untuk rumus yang dipakai.`);
  }
  const garis = pg.el("g", {}, tube(jalur([awal, ...pts]), "pg", "biru", { w: 4, dash: "8 6" }));
  const ujung = titik(pg, ...pts.at(-1), "biru", 7);
  await Promise.all([pg.muncul(garis, 800), pg.muncul(ujung, 800)]);
  const baris = [`Proyeksi ${pr.tahun.at(-1)}: ${val(pr.nilai.at(-1), s)}`];
  if (band) baris.push(`80% yakin antara ${val(pr.bawah.at(-1), s)} dan ${val(pr.atas.at(-1), s)}`);
  const [ux, uy] = pts.at(-1);
  await pg.muncul(label(pg, ux - 16, Math.max(uy - 44, 136), baris, "biru", "end"), 500, 6);
  await pg.tunggu(1500);
}
