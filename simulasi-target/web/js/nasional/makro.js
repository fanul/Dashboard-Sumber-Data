// Panel lapisan makro/geopolitik: status data, seleksi variabel greedy, dan perbandingan backtest dengan teknikal.
import { state } from "../core/state.js";
import { pct, nf, val, esc } from "../core/fmt.js";
import { ind } from "./filters.js";
import { nk } from "../ui/naskah.js";

const $ = (id) => document.getElementById(id);

const USULAN = [
  ["Pertumbuhan PDB riil (%)", "World Bank WDI NY.GDP.MKTP.KD.ZG atau BPS; proyeksi 2026 sampai 2027 dari IMF WEO"],
  ["Inflasi IHK (%)", "BPS atau World Bank WDI FP.CPI.TOTL.ZG; proyeksi IMF WEO"],
  ["Pertumbuhan penduduk bekerja (%)", "BPS Sakernas Agustus (dirujuk ICK 2027: 147,7 juta pada 2026)"],
  ["Indeks risiko geopolitik (GPR)", "Caldara dan Iacoviello, rata-rata tahunan"],
  ["Harga minyak Brent (USD/barel)", "World Bank Pink Sheet atau EIA"],
  ["BI Rate akhir tahun (%)", "Bank Indonesia"],
];

function waiting(mk) {
  return `<p class="sub">${esc(mk.pesan)}</p><h4>Usulan sumber data (perlu persetujuan sebelum diunduh)</h4>` +
    `<ul class="notes">${USULAN.map(([a, b]) => `<li><b>${esc(a)}</b>: ${esc(b)}</li>`).join("")}</ul>` +
    `<p class="sm">Isi data/eksternal/makro.csv dengan kolom tahun, variabel, nilai, jenis (realisasi atau proyeksi), sumber. ` +
    `Lalu tekan muat ulang atau jalankan ulang aplikasi. Model makro akan diuji dengan backtest yang sama dengan model teknikal.</p>`;
}

export function renderMakro() {
  const mk = state.data.makro;
  $("mk-status").textContent = mk.status === "siap" ? "Data eksternal tersedia" : "Menunggu data eksternal";
  if (mk.status !== "siap") { $("makro").innerHTML = waiting(mk); return; }
  const i = ind(), h = mk.hasil[i.key];
  const steps = h.langkah.map((s) => `<tr><td class="l">${esc(s.variabel)}</td><td>${pct(s.mape, 2)}</td>` +
    `<td><span class="pp ${s.diterima ? "down" : "flat"}">${s.diterima ? "Diterima" : "Ditolak"}</span></td><td class="l">${esc(s.alasan)}</td></tr>`).join("");
  const coef = h.koefisien ? Object.entries(h.koefisien).map(([k, v]) => `<div><small>${esc(k)}</small><b>${nf(v, 4)}</b></div>`).join("") : "";
  const cmp = `<div class="rk"><div><small>MAPE teknikal (${esc(h.model_teknikal)})</small><b>${pct(h.metrik_teknikal.mape, 2)}</b></div>` +
    `<div><small>MAPE makro</small><b>${pct(h.metrik.mape, 2)}</b></div>` +
    `<div><small>Kesimpulan</small><b>${h.lebih_baik ? "Makro lebih akurat" : "Teknikal tetap lebih akurat"}</b></div></div>`;
  const pr = h.proyeksi ? `<p>Proyeksi makro ${state.data.tahun_target}: <b>${val(h.proyeksi.nilai.at(-1), i.satuan)}</b> ` +
    `(teknikal ${val(i.gap.teknikal, i.satuan)}).</p>` : `<p class="warn">${esc(h.catatan || "Proyeksi makro belum tersedia.")}</p>`;
  $("makro").innerHTML = `<p class="sub">Variabel diuji satu per satu dan hanya dipertahankan bila MAPE backtest turun (${nk("makro", "naskah model makro")}). ` +
    `Variabel terpilih: ${h.variabel.length ? esc(h.variabel.join(", ")) : "tidak ada"}.</p>${cmp}${pr}` +
    (coef ? `<h4>Koefisien dlog(y)</h4><div class="kvs">${coef}</div>` : "") +
    `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Variabel</th><th>MAPE</th><th>Keputusan</th><th class="l">Alasan</th></tr></thead><tbody>${steps}</tbody></table></div>` +
    `<p class="sm">Sumber: ${esc(mk.sumber.map((s) => `${s.variabel} (${s.sumber}, ${s.awal} sampai ${s.akhir})`).join("; "))}</p>`;
}
