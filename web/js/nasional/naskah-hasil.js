// Bagian "Hasil pada data ini" untuk naskah di halaman Target Nasional: angka uji dari indikator yang sedang dipilih.
import { state } from "../core/state.js";
import { pct, nf, val, esc } from "../core/fmt.js";
import { ind } from "./filters.js";

const p3 = (v) => (v == null ? "tidak bisa diuji" : nf(v, 3));
const keputusan = (p, a) => (p == null ? "-" : p > a ? "tidak menolak H₀" : "menolak H₀");

function tabel(head, rows) {
  return `<div class="scroll"><table class="tbl dtbl"><thead><tr>${head.map((h, k) => `<th class="${k ? "" : "l"}">${h}</th>`).join("")}</tr></thead>` +
    `<tbody>${rows.map((r) => `<tr>${r.map((c, k) => `<td class="${k ? "" : "l"}">${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

function satuModel(u, a) {
  const m = u.metrik, t = u.uji;
  return `<p>Indikator <b>${esc(ind().nama)}</b>, urutan uji ke-${u.urutan}. ${u.dipilih ? "<b>Model ini dipakai untuk proyeksi.</b>" : ""}</p>` +
    `<div class="kvs"><div><small>Titik backtest</small><b>${m.n ?? 0}</b></div><div><small>MAPE</small><b>${pct(m.mape, 2)}</b></div>` +
    `<div><small>MAPE h1 / h2</small><b>${pct(m.mape_h1, 2)} / ${pct(m.mape_h2, 2)}</b></div><div><small>RMSPE</small><b>${pct(m.rmspe, 2)}</b></div>` +
    `<div><small>MPE (arah bias)</small><b>${pct(m.mpe, 2)}</b></div><div><small>Relatif naive</small><b>${m.relatif_naive == null ? "-" : nf(m.relatif_naive, 3)}</b></div>` +
    `<div><small>Gagal fit di backtest</small><b>${m.gagal_fit ?? 0}</b></div></div>` +
    tabel(["Uji", "p-value", `Keputusan (α = ${a.alpha})`], [
      ["Ljung-Box (lag 2)", p3(t.ljung_box_p), keputusan(t.ljung_box_p, a.alpha)],
      ["Shapiro-Wilk", p3(t.shapiro_p), keputusan(t.shapiro_p, a.alpha)],
      ["Uji t bias", p3(t.bias_p), keputusan(t.bias_p, a.alpha)]]) +
    `<p><b>${u.lolos ? "Lolos semua gerbang." : "Tidak lolos:"}</b> ${esc(u.alasan.join("; "))}</p>`;
}

const KOLOM = {
  ljung_box: ["Ljung-Box p", (u) => u.uji.ljung_box_p, true],
  shapiro: ["Shapiro-Wilk p", (u) => u.uji.shapiro_p, true],
  bias: ["Uji t bias p", (u) => u.uji.bias_p, true],
  mape: ["MAPE", (u) => u.metrik.mape, false],
  relatif_naive: ["Relatif naive", (u) => u.metrik.relatif_naive, false],
};

function perModel(kode, a) {
  const [lb, f, isP] = KOLOM[kode];
  const rows = ind().uji.map((u) => {
    const v = f(u);
    const s = v == null ? "-" : isP ? p3(v) : kode === "mape" ? pct(v, 2) : nf(v, 3);
    const ok = v == null ? "-" : isP ? keputusan(v, a.alpha) : kode === "mape" ? (v <= a.mape_maks ? "di bawah batas" : "di atas batas") : v < 1 ? "lebih akurat dari naive" : "tidak lebih akurat";
    return [`${u.urutan}. ${esc(u.model)}${u.dipilih ? " (dipakai)" : ""}`, s, ok];
  });
  return `<p>Indikator <b>${esc(ind().nama)}</b>, semua model yang dicoba sampai pencarian berhenti.</p>` + tabel(["Model", lb, "Tafsiran"], rows);
}

export function hasilNasional(kode) {
  const a = state.data.aturan_uji, i = ind();
  const u = i.uji.find((x) => x.model === kode);
  if (u) return satuModel(u, a);
  if (KOLOM[kode]) return perModel(kode, a);
  if (kode === "greedy") {
    const pick = i.uji.find((x) => x.dipilih);
    return `<p>Indikator <b>${esc(i.nama)}</b>: ${i.uji.length} model dicoba, terpilih <b>${esc(pick.model)}</b> ` +
      `(${pick.lolos ? "lolos semua gerbang" : "tidak ada yang lolos; MAPE terendah"}). Batas MAPE ${pct(a.mape_maks, 0)}, α ${a.alpha}, ` +
      `asal backtest ${a.asal_backtest_awal}, horizon ${a.horizon} tahun.</p>` +
      tabel(["Model", "MAPE", "Hasil"], i.uji.map((x) => [`${x.urutan}. ${esc(x.model)}`, pct(x.metrik.mape, 2), x.lolos ? "Lolos" : esc(x.alasan[0] || "Gagal")]));
  }
  if (kode === "rentang80") {
    const pr = i.proyeksi;
    return tabel(["Tahun", "Bawah", "Proyeksi", "Atas"], pr.tahun.map((y, k) => [y, val(pr.bawah[k], i.satuan), val(pr.nilai[k], i.satuan), val(pr.atas[k], i.satuan)]));
  }
  if (kode === "makro") {
    const h = state.data.makro.hasil?.[i.key];
    return h ? `<p>Variabel terpilih: ${esc(h.variabel.join(", ") || "tidak ada")}. MAPE makro ${pct(h.metrik.mape, 2)} dibanding teknikal ${pct(h.metrik_teknikal.mape, 2)}.</p>`
      : `<p>Lapisan makro belum punya hasil untuk ${esc(i.nama)}.</p>`;
  }
  return "";
}
