// Bagian "Simulasi dengan data ini" untuk naskah di halaman Breakdown: hitungan target satu kantor cabang langkah demi
// langkah dengan angka sebenarnya (riwayat, rumus kantor, porsi, baseline, bagian gap, target), plus sebaran rumus semua kantor.
import { state } from "../core/state.js";
import { pct, nf, val, full, esc } from "../core/fmt.js";
import { tableRows } from "./kantor.js";
import { blokAnimasi, daftarAdegan } from "../ui/animasi.js";
import { adeganKantor } from "./anim-kantor.js";
import { analisaLayer, monteCarlo, ujiKantor } from "../core/api.js";

const satuan = () => (state.data.indikator === "iuran" ? "rupiah" : "orang");

function ols(xs, ys) {
  const n = xs.length, mx = xs.reduce((s, v) => s + v, 0) / n, my = ys.reduce((s, v) => s + v, 0) / n;
  const b = xs.reduce((s, v, k) => s + (v - mx) * (ys[k] - my), 0) / xs.reduce((s, v) => s + (v - mx) ** 2, 0);
  return { a: my - b * mx, b };
}

/** Kalimat cara rumus kantor sampai ke forecast-nya, dihitung ulang dari riwayat kantor yang terisi. */
function caraRumus(r, th, s) {
  const pairs = state.data.tahun_riwayat.map((y, j) => [y, r.riwayat[j]]).filter(([, v]) => v > 0);
  if (pairs.length < 2) return "Data kantor ini terlalu sedikit untuk diuji, jadi forecast-nya disamakan dengan angka terakhir.";
  const yr = pairs.map((p) => p[0]), y = pairs.map((p) => p[1]), h = th - yr.at(-1);
  if (r.model === "naive") return `Rumus <b>naive</b>: forecast ${th} sama dengan angka ${yr.at(-1)}, yaitu ${val(y.at(-1), s)}.`;
  if (r.model === "drift") {
    const d = (y.at(-1) - y[0]) / (y.length - 1);
    return `Rumus <b>drift</b>: rata-rata kenaikan ${yr[0]} sampai ${yr.at(-1)} = ${val(d, s)} per tahun, jadi ${val(y.at(-1), s)} + ${h} × ${val(d, s)}.`;
  }
  if (r.model === "linear") return `Rumus <b>linear</b>: garis lurus terdekat ke ${y.length} titik naik ${val(ols(yr, y).b, s)} per tahun, diperpanjang sampai ${th}.`;
  if (r.model === "loglinear") return `Rumus <b>log-linear</b>: pertumbuhan tetap ${pct(Math.exp(ols(yr, y.map(Math.log)).b) - 1, 1)} per tahun, diteruskan sampai ${th}.`;
  return `Rumus <b>${esc(r.model)}</b>.`;
}

function simKantor(r) {
  const d = state.data, s = satuan(), n = d.nasional, th = d.tahun;
  const sumReal = d.kantor.reduce((t, k) => t + (k.realisasi || 0), 0);
  const sumProy = d.kantor.reduce((t, k) => t + (k.proyeksi_kantor || 0), 0);
  const step = [
    `Riwayat posisi Desember ${esc(r.nama)}: ${d.tahun_riwayat.map((y, j) => `${y} <b>${val(r.riwayat[j], s)}</b>`).join(", ")}.`,
    `${caraRumus(r, th, s)} Hasilnya <b>${full(r.proyeksi_kantor, s)}</b> untuk ${th}. Saat diuji mundur satu tahun, rumus ini meleset ` +
      `${r.mape == null ? "(tidak bisa diuji)" : pct(r.mape, 1)}, ${r.lolos ? "lulus" : "tidak lulus; dipakai karena paling kecil melesetnya"}.`,
    `Bagian kantor ini dari realisasi semua kantor: ${val(r.realisasi, s)} ÷ ${val(sumReal, s)} = <b>${pct(r.porsi, 3)}</b>.`,
  ];
  if (d.dasar === "mint") {
    step.push(`Dasar baseline MinT: forecast nasional, kanwil, dan kantor digabung dengan bobot ketepatan masing-masing. Forecast kantor ini sendiri ${val(r.proyeksi_kantor, s)}; setelah digabung porsinya <b>${pct(r.porsi_dasar, 3)}</b>.`);
  }
  if (d.dasar === "tren") {
    step.push(`Dasar baseline "tren": bagian kantor dari jumlah forecast semua kantor = ${val(r.proyeksi_kantor, s)} ÷ ${val(sumProy, s)} = <b>${pct(r.porsi_dasar, 3)}</b>.`);
  }
  step.push(`Baseline = proyeksi nasional ${val(n.baseline, s)} × ${pct(r.porsi_dasar, 3)} = <b>${full(r.baseline, s)}</b>. ` +
    "Inilah angka yang diperkirakan tercapai kalau tidak ada dorongan tambahan.");
  step.push(`Gap nasional = target ${val(n.target, s)} − proyeksi ${val(n.baseline, s)} = <b>${val(n.gap, s)}</b>. ` +
    `Dengan metode ${esc(d.metode)}, bagian gap kantor ini ${pct(r.bobot_gap, 3)}, jadi ${val(n.gap, s)} × ${pct(r.bobot_gap, 3)} = <b>${full(r.alokasi_gap, s)}</b>.`);
  step.push(`Target kantor = baseline + bagian gap = ${val(r.baseline, s)} + ${val(r.alokasi_gap, s)} = <b>${full(r.target, s)}</b>. ` +
    "Angka dibulatkan dengan metode sisa terbesar supaya jumlah semua kantor tepat sama dengan target nasional.");
  if (r.realisasi > 0) {
    step.push(`Artinya kantor ini perlu tumbuh <b>${pct(r.target / r.realisasi - 1, 1)}</b> dari realisasi ${d.tahun_realisasi} (${val(r.realisasi, s)}). ` +
      `Forecast kantor sendiri ${val(r.proyeksi_kantor, s)}, jadi target ${r.target >= r.proyeksi_kantor ? "di atas" : "di bawah"} forecast-nya sebesar ${val(Math.abs(r.target - r.proyeksi_kantor), s)}.`);
  }
  return `<p><b>${esc(r.nama)} (${esc(r.kode)})</b>, kanwil ${esc(r.kanwil)}, target ${th}.</p><ol class="nk-sim">${step.map((x) => `<li>${x}</li>`).join("")}</ol>`;
}

function sebaran() {
  const u = state.data.uji_kantor, n = Math.max(u.kantor_diuji, 1);
  return `<h4>Semua kantor</h4><p>${nf(u.lolos)} dari ${nf(u.kantor_diuji)} kantor lulus uji; separuh kantor meleset kurang dari ${pct(u.mape_median, 1)}.</p><div class="kvs">` +
    Object.entries(u.model).map(([k, v]) => `<div><small>${esc(k)}</small><b>${nf(v)} kantor</b><small>${pct(v / n, 1)}</small></div>`).join("") + `</div>` +
    gabungan(u.gabungan);
}

const p3 = (v) => (v == null ? "-" : nf(v, 3));

/** Uji gabungan semua kantor per rumus: padanan uji residual nasional (stats/uji_gabungan.py). */
function gabungan(g) {
  if (!g) return "";
  const rows = Object.entries(g).map(([r, x]) => `<tr><td class="l">${esc(r)}</td><td>${nf(x.n)}</td><td>${pct(x.mape, 1)}</td><td>${pct(x.mpe, 1)}</td>` +
    `<td>${p3(x.bias_p)}</td><td>${x.autokorelasi_r == null ? "-" : nf(x.autokorelasi_r, 2)}</td><td>${p3(x.autokorelasi_p)}</td><td>${p3(x.jarque_bera_p)}</td>` +
    `<td>${p3(x.dm_p)}</td><td>${x.mase_median == null ? "-" : nf(x.mase_median, 2)}</td><td class="l">${r === "naive" ? "patokan" : x.lolos ? "lolos" : esc(x.alasan.join("; "))}</td></tr>`).join("");
  return `<h4>Uji gabungan semua kantor per rumus</h4><p class="sm">Satu kantor hanya punya 1 sampai 3 titik uji mundur, jadi uji bias, autokorelasi, ` +
    `normalitas, dan Diebold-Mariano dijalankan atas deviasi-error semua kantor sekaligus. Bias dan autokorelasi menjadi gerbang bila signifikan dan cukup besar ` +
    `(|rata-rata deviasi-error| ≥ 2%, |r| ≥ 0,2); Jarque-Bera, DM, dan MASE hanya informasi.</p><div class="scroll"><table class="tbl dtbl"><thead><tr>` +
    `<th class="l">Rumus</th><th>Titik</th><th>MAPE</th><th>Rata-rata deviasi-error</th><th>Bias p</th><th>r deviasi-error</th><th>Autokor. p</th><th>JB p</th><th>DM p</th><th>MASE</th><th class="l">Hasil</th>` +
    `</tr></thead><tbody>${rows}</tbody></table></div>`;
}

export function hasilBreakdown(_kode, el) {
  const kc = el?.dataset.kc;
  const r = state.data.kantor.find((x) => x.kode === kc) || tableRows()[0];
  if (!r) return state.data.uji_kantor ? sebaran() : "";
  const pilih = kc ? "" : `<p class="sm">Contoh memakai kantor teratas di tabel saat ini. Klik nama rumus di baris kantor lain untuk melihat hitungan kantor itu.</p>`;
  const anim = blokAnimasi("kantor", { kode: r.kode }, `Animasi per bab: rumus kantor diuji pada ${r.nama}, rekonsiliasi ke proyeksi nasional, uji bobot gap dan potensi, bagian gap, pembulatan, target, sampai peluang tercapainya dari Monte Carlo dan tuas lima lapis khusus kantor ini.`);
  return pilih + anim + simKantor(r) + (state.data.uji_kantor ? sebaran() : "");
}

daftarAdegan("kantor", async ({ kode }) => {
  const r = state.data.kantor.find((x) => x.kode === kode);
  if (!r) throw new Error(`kantor ${kode} tidak ada di data yang sedang tampil`);
  const mcSiap = state.mc && !state.mc.gagal ? state.mc : null;
  const [u, mc, layer] = await Promise.all([ujiKantor(kode, state.ind, state.tahun, r.target),
    mcSiap || monteCarlo(state.ind, state.met, state.lap, state.dasar, state.tahun, state.model, state.rumus).catch(() => null), state.ind === "tk_jkk" ? analisaLayer().catch(() => null) : null]);
  return (l) => adeganKantor(l, r, state.data, satuan(), u, mc, layer);
});
