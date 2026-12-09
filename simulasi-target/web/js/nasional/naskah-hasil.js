// Bagian "Simulasi dengan data ini" untuk naskah di halaman Target Nasional: langkah hitung dengan angka indikator
// yang sedang dipilih, ditulis dalam kalimat biasa. Rumus sederhana (naive, drift, linear, log-linear) dihitung ulang di sini.
import { state } from "../core/state.js";
import { pct, nf, val, full, esc } from "../core/fmt.js";
import { ind } from "./filters.js";
import { blokAnimasi, daftarAdegan } from "../ui/animasi.js";
import { ujiMundur } from "../core/api.js";
import { adeganUji } from "./anim-uji.js";

const p3 = (v) => nf(v, 3);
const lulusP = (p, a) => p != null && p > a;

function tabel(head, rows) {
  return `<div class="scroll"><table class="tbl dtbl"><thead><tr>${head.map((h, k) => `<th class="${k ? "" : "l"}">${h}</th>`).join("")}</tr></thead>` +
    `<tbody>${rows.map((r) => `<tr>${r.map((c, k) => `<td class="${k ? "" : "l"}">${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

/** Garis kuadrat terkecil sederhana: nilai = a + b * (tahun - tahun pertama). */
function ols(xs, ys) {
  const n = xs.length, mx = xs.reduce((s, v) => s + v, 0) / n, my = ys.reduce((s, v) => s + v, 0) / n;
  const b = xs.reduce((s, v, k) => s + (v - mx) * (ys[k] - my), 0) / xs.reduce((s, v) => s + (v - mx) ** 2, 0);
  return { a: my - b * mx, b };
}

/** Langkah hitung forecast tahun simulasi untuk rumus yang bisa dihitung ulang di browser. */
function langkah(kode, i, th) {
  const yr = i.riwayat.tahun, y = i.riwayat.nilai, s = i.satuan, n = y.length, h = th - yr.at(-1), t = yr.map((v) => v - yr[0]);
  if (kode === "naive") return [`Angka terakhir (${yr.at(-1)}) adalah <b>${full(y.at(-1), s)}</b>.`, `Forecast ${th} sama dengan angka itu: <b>${full(y.at(-1), s)}</b>.`];
  if (kode === "drift") {
    const d = (y.at(-1) - y[0]) / (n - 1);
    return [`Kenaikan dari ${yr[0]} (${val(y[0], s)}) sampai ${yr.at(-1)} (${val(y.at(-1), s)}) dibagi ${n - 1} tahun = <b>${val(d, s)} per tahun</b>.`,
      `Forecast ${th} = ${val(y.at(-1), s)} + ${h} × ${val(d, s)} = <b>${full(y.at(-1) + h * d, s)}</b>.`];
  }
  if (kode === "linear") {
    const { a, b } = ols(t, y);
    return [`Garis lurus yang paling dekat ke ${n} titik realisasi naik <b>${val(b, s)} per tahun</b>.`,
      `Garis itu diperpanjang sampai ${th}: <b>${full(a + b * (th - yr[0]), s)}</b>.`];
  }
  if (kode === "loglinear") {
    const { a, b } = ols(t, y.map(Math.log));
    return [`Laju pertumbuhan tetap yang paling cocok dengan ${n} titik realisasi adalah <b>${pct(Math.exp(b) - 1, 2)} per tahun</b>.`,
      `Garis pertumbuhan itu diperpanjang sampai ${th}: <b>${full(Math.exp(a + b * (th - yr[0])), s)}</b>.`];
  }
  return null;
}

function simModel(u, i, a) {
  const m = u.metrik, t = u.uji, s = i.satuan, th = state.data.tahun_target, y = i.riwayat.nilai, yr = i.riwayat.tahun;
  const pr = i.proyeksi, kPr = pr.tahun.indexOf(th);
  const step = [`Data yang dipakai: realisasi ${esc(i.nama)} ${yr[0]} sampai ${yr.at(-1)} (${y.length} tahun), terakhir <b>${full(y.at(-1), s)}</b>.`];
  const hit = langkah(u.model, i, th);
  if (hit) step.push(...hit);
  else if (u.dipilih && kPr >= 0) step.push(`Rumus ini dihitung di server (statsmodels). Forecastnya untuk ${th}: <b>${full(pr.nilai[kPr], s)}</b>.`);
  else step.push("Forecast rumus ini hanya dihitung bila rumus ini yang dipakai; di sini yang dinilai adalah hasil ujinya.");
  if (m.n) {
    step.push(`Uji mundur ke masa lalu dengan ${m.n} titik: rata-rata meleset <b>${pct(m.mape, 2)}</b>. ` +
      `Untuk ukuran seri sekarang, itu kira-kira <b>± ${val(m.mape * y.at(-1), s)}</b>. Batasnya ${pct(a.mape_maks, 0)}, jadi ${m.mape <= a.mape_maks ? "lulus" : "tidak lulus"}.`);
    if (m.mpe != null) step.push(`Arah melesetnya rata-rata ${m.mpe < 0 ? "terlalu rendah" : "terlalu tinggi"} ${pct(Math.abs(m.mpe), 2)}.`);
  }
  if (m.theil_u != null) step.push(`Theil U (kesalahan kuadrat dibanding naive, syarat kedua): ${nf(m.theil_u, 2)}, ${m.theil_u < 1 ? "lebih tepat dari naive" : "tidak lebih tepat"}.`);
  if (m.relatif_naive != null) step.push(`Dibanding tebakan "sama dengan tahun lalu", kesalahannya ${m.relatif_naive < 1 ? `${pct(1 - m.relatif_naive, 0)} lebih kecil` : `${pct(m.relatif_naive - 1, 0)} lebih besar`} (nilai ${nf(m.relatif_naive, 2)}).`);
  const uji = [["pola kesalahan (Ljung-Box)", t.ljung_box_p], ["sebaran kesalahan (Shapiro-Wilk)", t.shapiro_p], ["kecondongan (uji t)", t.bias_p]];
  step.push("Pemeriksaan kesalahan: " + uji.map(([lb, p]) => p == null ? `${lb} tidak bisa diuji` :
    `${lb} p = ${p3(p)}, ${lulusP(p, a.alpha) ? "lulus" : "tidak lulus"}`).join("; ") + ".");
  step.push(u.lolos ? "<b>Kesimpulan: lulus semua ujian.</b>" : `<b>Kesimpulan: tidak lulus.</b> ${esc(u.alasan.join("; "))}.`);
  if (u.dipilih) step.push(`<b>Rumus inilah yang dipakai untuk proyeksi ${esc(i.nama)}.</b>`);
  return `<ol class="nk-sim">${step.map((x) => `<li>${x}</li>`).join("")}</ol>`;
}

const KOLOM = {
  ljung_box: ["Ljung-Box p", (u) => u.uji.ljung_box_p, true],
  shapiro: ["Shapiro-Wilk p", (u) => u.uji.shapiro_p, true],
  bias: ["Uji t bias p", (u) => u.uji.bias_p, true],
  mape: ["MAPE", (u) => u.metrik.mape, false],
  relatif_naive: ["Relatif naive", (u) => u.metrik.relatif_naive, false],
  theil_u: ["Theil U", (u) => u.metrik.theil_u, false],
};

function perModel(kode, i, a) {
  const [lb, f, isP] = KOLOM[kode], last = i.riwayat.nilai.at(-1);
  const rows = i.uji.map((u) => {
    const v = f(u);
    const s = v == null ? "-" : isP ? p3(v) : kode === "mape" ? `${pct(v, 2)} (± ${val(v * last, i.satuan)})` : nf(v, 2);
    const arti = v == null ? "tidak bisa diuji" : isP ? (v > a.alpha ? "lulus" : "tidak lulus")
      : kode === "mape" ? (v <= a.mape_maks ? "lulus" : "di atas batas") : v < 1 ? "lebih tepat dari patokan sederhana" : "tidak lebih tepat";
    return [`${u.urutan}. ${esc(u.model)}${u.dipilih ? " (dipakai)" : ""}`, s, arti];
  });
  const pick = i.uji.find((u) => u.dipilih), pv = f(pick);
  return `<p>Semua rumus yang dicoba untuk <b>${esc(i.nama)}</b>, lalu dipakai yang paling akurat di antara yang lulus. Rumus yang dipakai, ${esc(pick.model)}, ` +
    `${pv == null ? "tidak bisa diuji untuk ukuran ini" : `mendapat ${isP ? `p = ${p3(pv)}` : kode === "mape" ? pct(pv, 2) : nf(pv, 2)}`}.</p>` +
    tabel(["Rumus", lb, "Artinya"], rows);
}

function isiNasional(kode) {
  const a = state.data.aturan_uji, i = ind(), th = state.data.tahun_target, s = i.satuan;
  const u = i.uji.find((x) => x.model === kode);
  if (u) return simModel(u, i, a);
  if (KOLOM[kode]) return perModel(kode, i, a);
  if (kode === "greedy") {
    const pk = i.uji.find((x) => x.dipilih);
    return `<ol class="nk-sim">${i.uji.map((x) => `<li>${esc(x.model)}: ${x.lolos ? `<b>lulus</b>, MAPE ${pct(x.metrik.mape, 2)}${x.dipilih ? ", paling akurat di antara yang lulus" : ""}.`
      : `tidak lulus (${esc(x.alasan[0] || "")}).`}</li>`).join("")}</ol>` +
      `<p>Hasil untuk ${esc(i.nama)}: dipakai <b>${esc(pk.model)}</b>${pk.lolos ? "" : " (tidak ada yang lulus, jadi dipakai MAPE terendah)"}.</p>`;
  }
  if (kode === "rentang80") {
    const pr = i.proyeksi, k = pr.tahun.indexOf(th);
    const m = i.uji.find((x) => x.dipilih).metrik;
    return `<p>Lebar pita diambil dari deviasi-error uji mundur tanpa menganggap sebarannya normal (conformal): 1 tahun ke depan ± ${pct(m.conformal_h1, 1)}, ` +
      `2 tahun ± ${pct(m.conformal_h2 ?? m.conformal_h1, 1)}. Saat diuji ulang pada titik uji mundur, ${pct(m.cakupan80, 0)} realisasi jatuh di dalam pita.</p>` +
      `<p>Untuk ${th}, proyeksi ${esc(i.nama)} adalah <b>${full(pr.nilai[k], s)}</b>. Dengan keyakinan 80%, realisasinya diperkirakan antara ` +
      `<b>${full(pr.bawah[k], s)}</b> dan <b>${full(pr.atas[k], s)}</b>, selebar ${val(pr.atas[k] - pr.bawah[k], s)}.</p>` +
      tabel(["Tahun", "Bawah", "Proyeksi", "Atas"], pr.tahun.map((y, j) => [y, val(pr.bawah[j], s), val(pr.nilai[j], s), val(pr.atas[j], s)]));
  }
  if (kode === "makro") {
    const h = state.data.makro.hasil?.[i.key];
    return h ? `<p>Variabel ekonomi yang terpakai: ${esc(h.variabel.join(", ") || "tidak ada")}. Saat diuji mundur, rumus makro meleset rata-rata ` +
      `${pct(h.metrik.mape, 2)}, rumus teknikal ${pct(h.metrik_teknikal.mape, 2)}. ${h.lebih_baik ? "Rumus makro lebih tepat." : "Rumus teknikal tetap lebih tepat."}</p>`
      : `<p>Lapisan makro belum punya hasil untuk ${esc(i.nama)}.</p>`;
  }
  return "";
}

const ANIM = new Set(["greedy", "mape", "relatif_naive", "theil_u", "bias", "rentang80"]);

/** Animasi uji mundur untuk naskah rumus dan ukuran akurasi, lalu langkah hitung dalam kalimat. */
export function hasilNasional(kode) {
  const i = ind(), th = state.data.tahun_target, isi = isiNasional(kode);
  const rumus = i.uji.some((u) => u.model === kode);
  if (!rumus && !ANIM.has(kode)) return isi;
  const model = rumus ? kode : i.proyeksi.model;
  return blokAnimasi("nasional", { indikator: i.key, model, tahun: th },
    `Animasi per bab: data, cara kerja rumus ${model}, uji mundur, banding patokan naive, pemeriksaan selisih, pemilihan, dan proyeksi ${th} pada ${i.nama}.`) + isi;
}

daftarAdegan("nasional", async (q) => {
  const d = await ujiMundur(q);
  return (l) => adeganUji(l, d);
});
