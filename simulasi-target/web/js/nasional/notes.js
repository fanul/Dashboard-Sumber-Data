// Tombol di bilah atas: sumber angka riwayat, catatan data, serta definisi dan metode; isinya muncul di pop up.
import { state } from "../core/state.js";
import { full, pct, esc } from "../core/fmt.js";
import { openDialog } from "../ui/detail.js";
import { PASTEL } from "../ui/icons.js";
import { ind } from "./filters.js";
import { nk } from "../ui/naskah.js";

const $ = (id) => document.getElementById(id);

function catatanHtml() {
  return `<ul class="notes">${[...state.data.catatan, `Target: ${state.data.sumber_ick}.`].map((c) => `<li>${esc(c)}</li>`).join("")}</ul>`;
}

function sumberHtml() {
  const i = ind();
  return `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Tahun</th><th>${esc(i.nama)}</th><th class="l">Sumber</th></tr></thead><tbody>` +
    i.riwayat.tahun.map((y, j) => `<tr><td class="l">${y}</td><td>${esc(full(i.riwayat.nilai[j], i.satuan))}</td>` +
      `<td class="l">${esc(i.riwayat.sumber[j])}</td></tr>`).join("") + `</tbody>` +
    (i.kecocokan_kantor.length ? `<tfoot><tr><td class="l" colspan="3">Kecocokan jumlah data per kantor dengan LPP: ` +
      i.kecocokan_kantor.map((k) => `${k.tahun} ${pct(k.selisih, 2)}`).join(", ") + `</td></tr></tfoot>` : "") + `</table></div>`;
}

const DEF = [
  ["Lapisan teknikal", "Proyeksi hanya dari pola seri waktu nasional (LPP posisi Desember). Semua kandidat diuji berurutan dari yang paling sederhana, lalu dipakai yang paling akurat (MAPE backtest terendah) di antara yang lolos semua gerbang bukti."],
  ["Backtest rolling origin", "Model dilatih sampai tahun asal, lalu memproyeksikan 1 dan 2 tahun ke depan, dan dibandingkan dengan realisasi. Diulang untuk setiap tahun asal. MAPE adalah rata-rata deviasi-error persen absolut."],
  ["Theil U dan relatif naive", "Theil U = akar rata-rata deviasi-error kuadrat model dibagi milik naive (tahun depan sama dengan tahun ini) pada titik yang sama; di bawah 1 berarti model menambah ketepatan. Theil U jadi gerbang karena menghukum meleset besar; relatif naive (rasio deviasi-error absolut) hanya informasi."],
  ["sMAPE, WAPE, arah", "sMAPE membagi deviasi-error dengan rata-rata forecast dan realisasi sehingga simetris. WAPE = jumlah deviasi-error dibagi jumlah realisasi. Arah = seberapa sering forecast menebak naik atau turun dengan benar. Ketiganya hanya informasi."],
  ["Uji Chow 2020 dan 2021", "Memeriksa apakah laju tumbuh seri patah mulai tahun pandemi: tren log sebelum dan sesudah tahun patah dibandingkan dengan satu tren untuk seluruh seri. p kecil berarti ada patahan, sehingga model dengan dummy pandemi atau model yang lentur lebih masuk akal."],
  ["Ljung-Box, Shapiro-Wilk, bias", "Residual yang masih berautokorelasi atau tidak normal menandakan pola yang belum tertangkap. Uji t memeriksa apakah proyeksi backtest cenderung terlalu tinggi atau rendah."],
  ["Rentang 80% conformal", "Proyeksi dikali 1 plus minus kuantil ke-80 deviasi-error persen backtest (peringkat ke-ceil((n+1) x 0,8)) untuk horizon yang sama, tanpa menganggap sebaran normal. Setelah 2 tahun dilebarkan x akar(h/2). Cakupan diuji ulang dengan leave-one-out pada titik backtest, bersama skor Winkler (lebar pita plus denda bila realisasi di luar pita)."],
  ["Bersarang JKK >= JHT >= JP", "Peserta JP pasti ikut JHT, JKK, dan JKM; peserta JHT pasti ikut JKK dan JKM. Bila proyeksi program anak melebihi induknya, proyeksinya dipangkas ke induk."],
  ["Lapisan makro dan geopolitik", "Pertumbuhan log tahunan indikator dijelaskan oleh variabel makro. Variabel dipilih greedy (hanya bila MAPE backtest turun) lalu dibandingkan dengan model teknikal pada titik backtest yang sama."],
  ["Gap", "Target nasional dikurangi proyeksi. Gap dibagi habis ke seluruh kantor cabang di halaman Breakdown Target."],
];

export function initMethod() {
  $("btn-sumber").addEventListener("click", () => openDialog({ icon: "clip", accent: PASTEL.biru, title: "Sumber angka riwayat",
    subtitle: `${ind().nama}, posisi Desember tiap tahun`, html: sumberHtml() }));
  $("btn-catatan").addEventListener("click", () => openDialog({ icon: "clip", accent: PASTEL.hijau, title: "Catatan data",
    subtitle: "Asal data, penyesuaian, dan batasannya", html: catatanHtml() }));
  $("btn-metode").addEventListener("click", () => openDialog({
    icon: "clip", accent: PASTEL.ungu, title: "Definisi dan metode", subtitle: "Cara membaca angka di halaman ini",
    html: `<dl>${DEF.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl><h4>Naskah akademik</h4><p>` +
      [["greedy", "Prosedur greedy"], ["mape", "Backtest dan MAPE"], ["relatif_naive", "Relatif naive"], ["mase", "MASE"], ["theil_u", "Theil U"], ["smape_wape", "sMAPE dan WAPE"], ["arah", "Hit rate arah"], ["cakupan", "Cakupan dan Winkler"], ["chow", "Uji Chow"], ["dm", "Diebold-Mariano"], ["ljung_box", "Ljung-Box"],
        ["shapiro", "Shapiro-Wilk"], ["bias", "Uji t bias"], ["rentang80", "Rentang 80%"], ["makro", "Model makro"]].map(([k, l]) => nk(k, l)).join(" · ") + `</p>`,
  }));
}
