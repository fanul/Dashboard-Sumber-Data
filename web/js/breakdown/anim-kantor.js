// Animasi hitungan target satu kantor di naskah breakdown: riwayat dan ramalan kantor, potongan baseline dari
// proyeksi nasional, potongan gap, lalu kolom target dibanding realisasi. Semua angka dari baris kantor di payload
// /api/breakdown (sama dengan tabel), tidak ada yang dihitung ulang selain persen pertumbuhan.
import { tube } from "../ui/clay.js";
import { A, T, kepala, label, rapikan, sumbu, titik } from "../ui/adegan.js";
import { nf, pct, tiny, val } from "../core/fmt.js";

const LEBAR = 820, X0 = 70;
const lengkap = (v, s) => (s === "rupiah" ? `Rp${nf(v)}` : nf(v));
const jalur = (pts) => pts.map(([x, y], k) => `${k ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

export async function adeganKantor(pg, r, d, s) {
  const ket = await kepala(pg, `Dari target nasional ke ${r.nama}`, `Kanwil ${r.kanwil} · target ${d.tahun} · ${d.metode_label}`);
  await ramalan(pg, r, d, s, ket);
  const n = d.nasional;
  const dasar = d.dasar === "tren" ? "bagian kantor dari jumlah ramalan semua kantor" : "bagian kantor dari realisasi semua kantor";
  await potong(pg, ket, `Langkah 2: baseline kantor = proyeksi nasional × ${dasar}.`, `Proyeksi nasional ${d.tahun} = ${val(n.baseline, s)}`,
    n.baseline, r.porsi_dasar, r.baseline, "hijau", "Baseline kantor", s);
  if (n.gap < 0) await ket("Gap negatif: target nasional di bawah proyeksi, jadi bagian gap mengurangi baseline.", A.pink);
  await potong(pg, ket, "Langkah 3: bagian gap = gap nasional × bobot gap kantor.",
    `Gap nasional = target ${val(n.target, s)} − proyeksi ${val(n.baseline, s)} = ${val(n.gap, s)}`,
    n.gap, r.bobot_gap, r.alokasi_gap, "pink", "Bagian gap", s);
  await kolom(pg, r, d, s, ket);
}

async function ramalan(pg, r, d, s, ket) {
  const th = d.tahun_riwayat.filter((_, j) => r.riwayat[j] > 0), y = r.riwayat.filter((v) => v > 0);
  if (!y.length) return;
  const rr = rapikan(Math.min(...y, r.proyeksi_kantor ?? y.at(-1)) * 0.9, Math.max(...y, r.proyeksi_kantor ?? 0) * 1.06, 4);
  await ket("Langkah 1: riwayat kantor ini dan ramalan dari rumusnya sendiri.");
  const { px, py, g } = sumbu(pg, { x: 90, y: 160, w: 440, h: 300 }, th[0], d.tahun, rr.lo, rr.hi, rr.step, (v) => (s === "rupiah" ? val(v, s) : tiny(v)));
  await pg.muncul(g, 400);
  const pts = th.map((t, k) => [px(t), py(y[k])]);
  const garis = pg.el("g", {}, tube(jalur(pts), "pg", "ungu", { w: 4 }));
  const dots = pg.el("g");
  pts.forEach(([x, yy]) => titik(pg, x, yy, "ungu", 6, dots));
  await Promise.all([pg.gambar(garis, 1000), pg.muncul(dots, 1000)]);
  const semua = [g, garis, dots];
  const info = [`Rumus kantor: ${r.model}`];
  if (r.proyeksi_kantor != null) {
    const u = [px(d.tahun), py(r.proyeksi_kantor)];
    const ram = pg.el("g", {}, tube(jalur([pts.at(-1), u]), "pg", "oranye", { w: 3, dash: "7 6" }));
    titik(pg, ...u, "oranye", 6.5, ram);
    await pg.muncul(ram, 700, 4);
    semua.push(ram);
    info.push(`Ramalan ${d.tahun}: ${lengkap(r.proyeksi_kantor, s)}`);
  }
  if (r.mape != null) info.push(`Meleset saat uji mundur: ${pct(r.mape, 1)}`, ...(r.lolos ? ["lulus uji"] : ["tidak lulus, tetap dipakai", "karena melesetnya paling kecil"]));
  const kartu = pg.el("g");
  info.forEach((t, k) => pg.teks(580, 230 + k * 30, t, { uk: k ? 15 : 17, tebal: !k, kelas: k >= 3 ? "mut" : "" }, kartu));
  await pg.muncul(kartu, 700, 6);
  semua.push(kartu);
  await pg.tunggu(1800);
  await Promise.all(semua.map((e) => pg.hilang(e, 400)));
}

/** Batang angka nasional, irisan milik kantor yang diperbesar, rumus kali, lalu label hasil. */
async function potong(pg, ket, kalimat, judul, total, porsi, hasil, pair, nama, s) {
  await ket(kalimat);
  const g = pg.el("g");
  const jt = pg.teks(X0, 178, judul, { uk: 17, tebal: true }, g);
  const batang = pg.el("rect", { x: X0, y: 192, width: LEBAR, height: 40, rx: 10, fill: T.ungu, stroke: A.ungu, "stroke-width": 1.5 }, "", g);
  await Promise.all([pg.muncul(jt, 400), pg.tumbuh(batang, 700)]);
  const lebar = Math.max(LEBAR * Math.abs(porsi), 3);
  const iris = pg.el("rect", { x: X0, y: 192, width: lebar, height: 40, rx: 4, fill: `url(#pgV-${pair})` }, "", g);
  await pg.tumbuh(iris, 600);
  const zoom = pg.el("rect", { x: X0, y: 292, width: 190, height: 44, rx: 10, fill: `url(#pgV-${pair})`, filter: "url(#pgsh)" }, "", g);
  const tali = pg.el("path", { d: `M${X0} 232L${X0} 292M${X0 + lebar} 232L${X0 + 190} 292`, stroke: A[pair], "stroke-width": 1.5 }, "", g);
  const tz = pg.teks(X0 + 95, 320, pct(porsi, 3), { uk: 18, tebal: true, anchor: "middle", warna: "#ffffff" }, g);
  await Promise.all([pg.gambar(tali, 600), pg.muncul(zoom, 600), pg.muncul(tz, 600)]);
  const rumus = pg.teks(X0 + 220, 322, `${val(total, s)} × ${pct(porsi, 3)} = ${lengkap(hasil, s)}`, { uk: 22 }, g);
  await pg.muncul(rumus, 600, 6);
  const hasilL = label(pg, X0 + 230, 382, [`${nama}: ${lengkap(hasil, s)}`], pair);
  await pg.muncul(hasilL, 450, 6);
  await pg.tunggu(1600);
  await Promise.all([pg.hilang(g, 400), pg.hilang(hasilL, 400)]);
}

async function kolom(pg, r, d, s, ket) {
  await ket(`Langkah 4: target = baseline + bagian gap, dibandingkan dengan realisasi ${d.tahun_realisasi}.`);
  const maks = Math.max(r.realisasi || 0, r.baseline, r.target, r.proyeksi_kantor || 0);
  const k = 250 / maks, dasarY = 470;
  const bar = (x, v, pair, bawah = 0, alpha = 1) => pg.el("rect", { x, y: dasarY - (bawah + v) * k, width: 120, height: Math.max(v * k, 2),
    rx: 8, fill: `url(#pgV-${pair})`, "fill-opacity": alpha, filter: "url(#pgsh)" });
  const xr = 250, xt = 520, alok = r.alokasi_gap;
  const real = bar(xr, r.realisasi || 0, "ungu");
  await pg.tumbuh(real, 700, "bawah");
  const lr = pg.el("g");
  pg.teks(xr + 60, dasarY + 22, `Realisasi ${d.tahun_realisasi}`, { uk: 13, kelas: "mut", anchor: "middle" }, lr);
  pg.teks(xr + 60, dasarY + 44, lengkap(r.realisasi || 0, s), { uk: 17, tebal: true, anchor: "middle" }, lr);
  await pg.muncul(lr, 400);
  const b = bar(xt, alok < 0 ? r.target : r.baseline, "hijau");
  await pg.tumbuh(b, 700, "bawah");
  await pg.muncul(label(pg, xt + 140, dasarY - r.baseline * k / 2 + 5, [`Baseline kantor: ${lengkap(r.baseline, s)}`], "hijau"), 400);
  const g = bar(xt, Math.abs(alok), "pink", Math.min(r.baseline, r.target), alok < 0 ? 0.35 : 1);
  await pg.tumbuh(g, 600, "bawah");
  await pg.muncul(label(pg, xt + 140, dasarY - Math.max(r.baseline, r.target) * k + 12, [`Bagian gap: ${alok < 0 ? "−" : ""}${lengkap(Math.abs(alok), s)}`], "pink"), 400);
  const lt = pg.el("g");
  pg.teks(xt + 60, dasarY - Math.max(r.target, r.baseline) * k - 30, `Target ${d.tahun}`, { uk: 13, kelas: "mut", anchor: "middle" }, lt);
  pg.teks(xt + 60, dasarY - Math.max(r.target, r.baseline) * k - 10, lengkap(r.target, s), { uk: 20, tebal: true, anchor: "middle" }, lt);
  await pg.muncul(lt, 400, 6);
  if (r.proyeksi_kantor) {
    const yk = dasarY - r.proyeksi_kantor * k, ram = pg.el("g");
    pg.el("path", { d: `M${xr - 20} ${yk}H${xt + 130}`, stroke: A.oranye, "stroke-width": 2.5, "stroke-dasharray": "8 6" }, "", ram);
    pg.teks(xr - 28, yk - 4, "ramalan kantor", { uk: 12, warna: A.oranye, anchor: "end" }, ram);
    pg.teks(xr - 28, yk + 12, lengkap(r.proyeksi_kantor, s), { uk: 13, tebal: true, warna: A.oranye, anchor: "end" }, ram);
    await pg.muncul(ram, 600);
  }
  if (r.realisasi > 0) {
    const naik = r.target / r.realisasi - 1, ya = dasarY - 40, p = pg.el("g");
    pg.el("path", { d: `M${xr + 135} ${ya}H${xt - 18}`, stroke: A.violet, "stroke-width": 4, "stroke-linecap": "round" }, "", p);
    pg.el("path", { d: `M${xt - 22} ${ya - 8}L${xt - 8} ${ya}L${xt - 22} ${ya + 8}Z`, fill: A.violet }, "", p);
    pg.teks((xr + xt + 120) / 2, ya - 30, "perlu tumbuh", { uk: 13, warna: A.violet, anchor: "middle" }, p);
    pg.teks((xr + xt + 120) / 2, ya - 10, `${naik >= 0 ? "+" : ""}${pct(naik, 1)}`, { uk: 20, tebal: true, warna: A.violet, anchor: "middle" }, p);
    await Promise.all([pg.muncul(p, 500), pg.gambar(p, 700)]);
  }
  await ket(`Target kantor = ${lengkap(r.baseline, s)} ${alok >= 0 ? "+" : "−"} ${lengkap(Math.abs(alok), s)} = ${lengkap(r.target, s)}`, A.hijau);
  await pg.tunggu(2500);
}
