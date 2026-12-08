// Bagian "Hasil pada data ini" untuk naskah di halaman Breakdown: sebaran model per kantor dan rincian kantor yang diklik.
import { state } from "../core/state.js";
import { pct, nf, val, esc } from "../core/fmt.js";

const MODEL = ["naive", "drift", "linear", "loglinear", "nol"];

function sebaran() {
  const u = state.data.uji_kantor, n = Math.max(u.kantor_diuji, 1);
  return `<p>Seluruh kantor untuk indikator yang dipilih: ${nf(u.lolos)} dari ${nf(u.kantor_diuji)} kantor lolos; ` +
    `MAPE median ${pct(u.mape_median, 1)}.</p><div class="kvs">` +
    Object.entries(u.model).map(([k, v]) => `<div><small>${esc(k)}</small><b>${nf(v)} kantor</b><small>${pct(v / n, 1)}</small></div>`).join("") + `</div>`;
}

function kantor(kode) {
  const r = state.data.kantor.find((x) => x.kode === kode);
  if (!r) return "";
  const s = state.data.indikator === "iuran" ? "rupiah" : "orang";
  return `<h4>${esc(r.nama)} (${esc(r.kode)})</h4><div class="kvs">` +
    `<div><small>Model terpilih</small><b>${esc(r.model)}</b></div><div><small>MAPE backtest 1 tahun</small><b>${pct(r.mape, 1)}</b></div>` +
    `<div><small>Status</small><b>${r.lolos ? "Lolos" : "Tidak lolos; dipakai yang terbaik"}</b></div><div><small>Baseline</small><b>${val(r.baseline, s)}</b></div></div>` +
    `<div class="kvs">${state.data.tahun_riwayat.map((y, j) => `<div><small>${y}</small><b>${val(r.riwayat[j], s)}</b></div>`).join("")}</div>`;
}

export function hasilBreakdown(kode, el) {
  if (!MODEL.includes(kode) && kode !== "greedy_kantor" && kode !== "mape" && kode !== "relatif_naive") return "";
  const kc = el?.dataset.kc;
  return (kc ? kantor(kc) : "") + (state.data.uji_kantor ? sebaran() : "");
}
