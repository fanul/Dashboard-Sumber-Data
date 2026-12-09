// Bab animasi kanwil: proyeksi tiap kanwil diuji dengan rumus dan gerbang statistik yang sama seperti cabang
// (skenario_kanwil.proyeksi: uji gabungan per rumus, lalu rumus terpilih per kanwil).
import { A, kartu, pas } from "../ui/adegan.js";
import { nf, pct, val } from "../core/fmt.js";
import { batang, grup, sembunyi, tampil } from "./anim-kanwil-alat.js";

export const RUMUS = { naive: "Naive (tahun depan = tahun ini)", drift: "Drift (kenaikan rata-rata)", linear: "Linear (garis lurus)", loglinear: "Log-linear (persen tetap)",
  theta: "Theta (posisi + separuh tren)", pool_nasional: "Ikut arah nasional" };
const PENDEK = { naive: "Naive", drift: "Drift", linear: "Linear", loglinear: "Log-linear", theta: "Theta", pool_nasional: "Ikut nasional" };

export function babProyeksi(l, c, no) {
  const { sk, s, ket } = c, pj = sk.proyeksi, gb = Object.entries(pj.gabungan), maks = Math.max(...gb.map(([, v]) => v.mape || 0)) * 2.3;
  l.bab("Proyeksi tiap kanwil", true);
  ket(`Bab ${no} · Skenario proyeksi melakukan forecasting tiap kanwil memakai rumus dan uji yang sama seperti cabang. Dulu rumusnya diuji bersama-sama: yang bias atau berpola tidak boleh dipakai.`);
  const g = grup(l);
  gb.forEach(([r, v], i) => batang(l, g, 160 + i * 40, PENDEK[r] || r, v.mape || 0, maks, v.lolos || r === "naive" ? "hijau" : "pink",
    `${pct(v.mape || 0, 1)}  ${r === "naive" ? "pembanding (tidak digerbang)" : v.lolos ? "lolos gerbang" : `gagal: ${v.alasan[0] || "-"}`}`, { tinggi: 18, tebal: v.lolos, warnaTeks: v.lolos ? A.hijau : A.pink, pudar: !v.lolos }));
  tampil(l, g, 1300).tunggu(1000);
  const k = l.el("g", { "data-pop": 1 });
  kartu(l, "violet", k, 14).ukur(60, 160 + gb.length * 40 + 8, 840, 70);
  pas(l.teks(80, 160 + gb.length * 40 + 36, "Gerbang gabungan: bias rata-rata deviasi-error dan autokorelasi antar tahun, diuji atas semua kanwil sekaligus.", { uk: 13, tebal: true }, k), 800);
  pas(l.teks(80, 160 + gb.length * 40 + 58, "Rumus yang gagal tidak dipakai di kanwil mana pun. Sisanya dipilih greedy: rumus pertama yang lolos, MAPE rendah, dan lebih jitu dari naive.", { uk: 11.5, kelas: "mut" }, k), 800);
  l.bunyi("pop", 2).muncul(k, 500, 8).tunggu(4500);
  sembunyi(l, g.gb, g.gt, k);
  ket(`Rumus terpilih tiap kanwil, lalu proyeksi ${pj.ke}. Porsi proyeksi ini menjadi porsi gap pada skenario proyeksi.`);
  const t = l.el("g", { "data-pop": 1 }), kw = pj.kanwil, kx = [80, 330, 450, 640, 820, 900];
  kartu(l, "biru", t, 14).ukur(50, 150, 860, 68 + kw.length * 26);
  ["Kanwil", "Rumus", "MAPE uji", `Realisasi`, `Proyeksi ${pj.ke}`, "Naik"].forEach((h, i) => l.teks(kx[i], 180, h, { uk: 12, tebal: true, kelas: "mut", anchor: i > 1 ? "end" : "start" }, t));
  kw.forEach((r, j) => [r.kanwil, `${PENDEK[r.model] || r.model}${r.lolos ? "" : " *"}`, r.mape == null ? "-" : pct(r.mape, 1), val(r.realisasi, s), val(r.proyeksi, s),
    r.realisasi ? `${r.proyeksi >= r.realisasi ? "+" : "−"}${nf(Math.abs(r.proyeksi / r.realisasi - 1) * 100, 1)}%` : "-"].forEach((x, i) =>
    l.teks(kx[i], 208 + j * 26, x, { uk: 12, tebal: i === 0 || i === 4, anchor: i > 1 ? "end" : "start", warna: i === 1 && !r.lolos ? A.pink : undefined }, t)));
  l.bunyi("pop", 3).muncul(t, 500, 8).tunggu(5200);
  ket("Tanda * berarti tidak ada rumus yang lolos semua gerbang, jadi dipakai yang MAPE-nya terendah, sama seperti aturan di cabang.");
  l.tunggu(2800);
  sembunyi(l, t);
}
