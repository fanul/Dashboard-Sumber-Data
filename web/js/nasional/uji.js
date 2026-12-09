// Tabel uji greedy: setiap model yang dicoba berurutan, metrik backtest, uji residual, dan alasan gagal.
import { state } from "../core/state.js";
import { pct, nf, esc } from "../core/fmt.js";
import { ind } from "./filters.js";
import { nk } from "../ui/naskah.js";

const $ = (id) => document.getElementById(id);
const p3 = (v) => (v == null ? "-" : nf(v, 3));
const TAMPIL = 5;
let semua = false;

/** Urutan paling cocok: model terpilih, lalu yang lolos, lalu sisanya; di tiap kelompok MAPE backtest terkecil dulu. */
function urut(uji) {
  const kunci = (u) => [u.dipilih ? 0 : u.lolos ? 1 : 2, u.metrik.mape ?? Infinity];
  return [...uji].sort((a, b) => { const x = kunci(a), y = kunci(b); return x[0] - y[0] || x[1] - y[1]; });
}

function pcell(v, alpha) {
  if (v == null) return `<td><span class="pp flat">-</span></td>`;
  return `<td><span class="pp ${v > alpha ? "down" : "up"}">${p3(v)}</span></td>`;
}

export function renderUji() {
  const i = ind(), a = state.data.aturan_uji;
  const head = ["Model", nk("mape", "MAPE"), nk("mape", "MAPE h1"), nk("mape", "MAPE h2"), nk("relatif_naive", "Relatif naive"),
    nk("theil_u", "Theil U"), nk("ljung_box", "Ljung-Box p"), nk("shapiro", "Shapiro p"), nk("bias", "Bias p"), nk("greedy", "Hasil"),
    nk("smape_wape", "sMAPE"), nk("smape_wape", "WAPE"), nk("arah", "Arah"), nk("cakupan", "Cakupan 80%"), nk("cakupan", "Winkler"),
    nk("mase", "MASE"), nk("dm", "DM p")];
  const INFO = 12;
  const rank = urut(i.uji), lihat = semua ? rank : rank.slice(0, TAMPIL);
  const body = lihat.map((u, n) => {
    const m = u.metrik, mapeOk = m.mape != null && m.mape <= a.mape_maks;
    const hasil = u.dipilih ? `<b>${u.lolos ? "Lolos, dipakai" : "Dipakai (terbaik, tidak lolos)"}</b>` : (u.lolos ? "Lolos" : "Gagal");
    return `<tr class="${u.dipilih ? "on" : ""}" title="${esc(u.alasan.join("; "))}">` +
      `<td class="l mdl"><span class="nm">${n + 1}. ${nk(u.model, u.deskripsi)}</span><br><span class="sm">${esc(u.alasan.join("; ") || "Lolos semua gerbang")}</span></td>` +
      `<td><span class="pp ${mapeOk ? "down" : "up"}">${pct(m.mape, 2)}</span></td><td>${pct(m.mape_h1, 2)}</td><td>${pct(m.mape_h2, 2)}</td>` +
      `<td class="sm">${m.relatif_naive == null ? "-" : nf(m.relatif_naive, 2)}</td>` +
      (u.model === "naive" ? `<td><span class="pp flat">patokan</span></td>` : `<td><span class="pp ${(m.theil_u ?? 9) < 1 ? "down" : "up"}">${m.theil_u == null ? "-" : nf(m.theil_u, 2)}</span></td>`) +
      pcell(u.uji.ljung_box_p, a.alpha) + pcell(u.uji.shapiro_p, a.alpha) + pcell(u.uji.bias_p, a.alpha) + `<td class="l">${hasil}</td>` +
      [pct(m.smape, 2), pct(m.wape, 2), m.arah == null ? "-" : pct(m.arah, 0),
        m.cakupan80 == null ? "-" : `${pct(m.cakupan80, 0)} <span class="sm">(normal ${pct(m.cakupan80_normal, 0)})</span>`,
        m.winkler == null ? "-" : pct(m.winkler, 1), m.mase == null ? "-" : nf(m.mase, 2), m.dm_p == null ? "-" : p3(m.dm_p)]
        .map((v) => `<td class="sm">${v}</td>`).join("") + `</tr>`;
  }).join("");
  $("tb-uji").innerHTML = `<thead><tr>${head.map((h, j) => `<th class="${j === 0 || j === 10 ? "l" : j >= INFO ? "sm" : ""}">${h}</th>`).join("")}</tr></thead><tbody>${body}</tbody>`;
  const more = $("uji-more");
  more.hidden = i.uji.length <= TAMPIL;
  more.textContent = semua ? `Tampilkan ${TAMPIL} teratas saja` : `Tampilkan semua ${i.uji.length} model`;
  more.setAttribute("aria-expanded", String(semua));
  const pick = i.uji.find((u) => u.dipilih);
  const nl = i.uji.filter((u) => u.lolos).length;
  const stop = pick.lolos ? `${nl} model lolos semua gerbang; dipakai ${pick.model} karena MAPE-nya paling kecil di antara yang lolos.`
    : "Tidak ada model yang lolos semua gerbang, jadi dipakai model dengan MAPE backtest terendah (naive ikut dihitung). Anggap proyeksinya lebih tidak pasti.";
  $("uji-sub").textContent = `Semua model diuji dari yang paling sederhana. Gerbang: MAPE backtest paling besar ${pct(a.mape_maks, 0)}, ` +
    `Theil U di bawah 1 (lebih akurat dari naive), residual tidak berautokorelasi dan normal, serta proyeksi tidak bias (alpha ${a.alpha}). ` +
    `Kolom setelah Hasil hanya informasi. Cakupan 80% = bagian titik uji mundur yang jatuh di pita conformal bila pitanya dibuat dari titik lain; dalam kurung pita normal lama. ` +
    `Backtest rolling origin mulai ${a.asal_backtest_awal}, horizon ${a.horizon} tahun. ${stop}`;
  const ch = (i.chow || []).map((c) => `${c.patah}: F ${nf(c.f, 2)}, p ${p3(c.p)} (${c.p <= a.alpha ? "ada patahan" : "tidak terbukti patah"})`);
  if (ch.length) $("uji-sub").textContent += ` Uji Chow laju tumbuh mulai ${ch.join("; ")}.`;
  const k = i.uji_kantor;
  const kt = k ? ` Uji per kantor (seri 2022 sampai realisasi terakhir, backtest 1 tahun): ${k.lolos} dari ${k.kantor_diuji} kantor lolos ` +
    `(MAPE paling besar 10%, lebih akurat dari naive, dan lolos uji gabungan bias dan autokorelasi semua kantor), MAPE median ${pct(k.mape_median, 1)}. Rinciannya di halaman Breakdown.` : "";
  const ks = i.kurva_s;
  const kst = ks ? `${ks.redam ? " Sejak tahun proyeksi pertama laju tumbuh diperlambat sebanding sisa ruang potensi (makin penuh, makin lambat)." : ""}` +
    ` Untuk tahun jauh, setelah ${ks.mulai} laju tumbuh beralih bertahap ke kurva ${ks.model} dengan plafon potensi ${nf(ks.plafon, 0)} (penuh mulai ${ks.penuh}).` : "";
  $("uji-sub").textContent += kt + kst;
  $("uji-hint").innerHTML = `${i.uji.length} model dicoba, diurutkan dari yang paling cocok · klik nama model atau uji untuk naskahnya · ${nk("greedy", "prosedur seleksi")} · ${nk("rentang80", "rentang 80%")}`;
}

export function initUji() {
  $("uji-more").addEventListener("click", () => { semua = !semua; renderUji(); });
}
