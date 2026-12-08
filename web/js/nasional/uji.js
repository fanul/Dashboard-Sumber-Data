// Tabel uji greedy: setiap model yang dicoba berurutan, metrik backtest, uji residual, dan alasan gagal.
import { state } from "../core/state.js";
import { pct, nf, esc } from "../core/fmt.js";
import { ind } from "./filters.js";
import { nk } from "../ui/naskah.js";

const $ = (id) => document.getElementById(id);
const p3 = (v) => (v == null ? "-" : nf(v, 3));

function pcell(v, alpha) {
  if (v == null) return `<td><span class="pp flat">-</span></td>`;
  return `<td><span class="pp ${v > alpha ? "down" : "up"}">${p3(v)}</span></td>`;
}

export function renderUji() {
  const i = ind(), a = state.data.aturan_uji;
  const head = ["Model", nk("mape", "MAPE"), nk("mape", "MAPE h1"), nk("mape", "MAPE h2"), nk("relatif_naive", "Relatif naive"),
    nk("mase", "MASE"), nk("theil_u", "Theil U"), nk("dm", "DM p"), nk("ljung_box", "Ljung-Box p"), nk("shapiro", "Shapiro p"), nk("bias", "Bias p"), nk("greedy", "Hasil")];
  const body = i.uji.map((u) => {
    const m = u.metrik, mapeOk = m.mape != null && m.mape <= a.mape_maks;
    const hasil = u.dipilih ? `<b>${u.lolos ? "Lolos, dipakai" : "Dipakai (terbaik, tidak lolos)"}</b>` : (u.lolos ? "Lolos" : "Gagal");
    return `<tr class="${u.dipilih ? "on" : ""}" title="${esc(u.alasan.join("; "))}">` +
      `<td class="l mdl"><span class="nm">${u.urutan}. ${nk(u.model, u.deskripsi)}</span><br><span class="sm">${esc(u.alasan.join("; ") || "Lolos semua gerbang")}</span></td>` +
      `<td><span class="pp ${mapeOk ? "down" : "up"}">${pct(m.mape, 2)}</span></td><td>${pct(m.mape_h1, 2)}</td><td>${pct(m.mape_h2, 2)}</td>` +
      `<td>${m.relatif_naive == null ? "-" : nf(m.relatif_naive, 2)}</td>` +
      [m.mase, m.theil_u, m.dm_p].map((v, j) => `<td class="sm">${v == null ? "-" : j === 2 ? p3(v) : nf(v, 2)}</td>`).join("") +
      pcell(u.uji.ljung_box_p, a.alpha) + pcell(u.uji.shapiro_p, a.alpha) + pcell(u.uji.bias_p, a.alpha) + `<td class="l">${hasil}</td></tr>`;
  }).join("");
  $("tb-uji").innerHTML = `<thead><tr>${head.map((h, j) => `<th class="${j === 0 || j === 11 ? "l" : ""}">${h}</th>`).join("")}</tr></thead><tbody>${body}</tbody>`;
  const pick = i.uji.find((u) => u.dipilih);
  const stop = pick.lolos ? `Pencarian berhenti di urutan ${pick.urutan} karena model ini lolos semua gerbang.`
    : "Tidak ada model yang lolos semua gerbang, jadi dipakai model dengan MAPE backtest terendah. Anggap proyeksinya lebih tidak pasti.";
  $("uji-sub").textContent = `Model diuji satu per satu dari yang paling sederhana. Gerbang: MAPE backtest paling besar ${pct(a.mape_maks, 0)}, ` +
    `lebih akurat dari naive, residual tidak berautokorelasi dan normal, serta proyeksi tidak bias (alpha ${a.alpha}). MASE, Theil U, dan DM p hanya informasi. ` +
    `Backtest rolling origin mulai ${a.asal_backtest_awal}, horizon ${a.horizon} tahun. ${stop}`;
  const k = i.uji_kantor;
  const kt = k ? ` Uji per kantor (seri 2022 sampai realisasi terakhir, backtest 1 tahun): ${k.lolos} dari ${k.kantor_diuji} kantor lolos ` +
    `(MAPE paling besar 10%, lebih akurat dari naive, dan lolos uji gabungan bias dan autokorelasi semua kantor), MAPE median ${pct(k.mape_median, 1)}. Rinciannya di halaman Breakdown.` : "";
  const ks = i.kurva_s;
  const kst = ks ? `${ks.redam ? " Sejak tahun proyeksi pertama laju tumbuh diperlambat sebanding sisa ruang kolam potensi (makin penuh, makin lambat)." : ""}` +
    ` Untuk tahun jauh, setelah ${ks.mulai} laju tumbuh beralih bertahap ke kurva ${ks.model} dengan plafon kolam potensi ${nf(ks.plafon, 0)} (penuh mulai ${ks.penuh}).` : "";
  $("uji-sub").textContent += kt + kst;
  $("uji-hint").innerHTML = `${i.uji.length} model dicoba · klik nama model atau uji untuk naskahnya · ${nk("greedy", "prosedur greedy")} · ${nk("rentang80", "rentang 80%")}`;
}
