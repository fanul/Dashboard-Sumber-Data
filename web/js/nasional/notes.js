// Catatan data, tabel sumber angka riwayat, dan dialog definisi serta metode.
import { state } from "../core/state.js";
import { full, pct, esc } from "../core/fmt.js";
import { openDialog } from "../ui/detail.js";
import { PASTEL } from "../ui/icons.js";
import { ind } from "./filters.js";
import { nk } from "../ui/naskah.js";

const $ = (id) => document.getElementById(id);

export function renderNotes() {
  $("catatan").innerHTML = [...state.data.catatan, `Target: ${state.data.sumber_ick}.`]
    .map((c) => `<li>${esc(c)}</li>`).join("");
}

export function renderSources() {
  const i = ind();
  $("tb-src").innerHTML = `<thead><tr><th class="l">Tahun</th><th>${esc(i.nama)}</th><th class="l">Sumber</th></tr></thead><tbody>` +
    i.riwayat.tahun.map((y, j) => `<tr><td class="l">${y}</td><td>${esc(full(i.riwayat.nilai[j], i.satuan))}</td>` +
      `<td class="l">${esc(i.riwayat.sumber[j])}</td></tr>`).join("") + `</tbody>` +
    (i.kecocokan_kantor.length ? `<tfoot><tr><td class="l" colspan="3">Kecocokan jumlah data per kantor dengan LPP: ` +
      i.kecocokan_kantor.map((k) => `${k.tahun} ${pct(k.selisih, 2)}`).join(", ") + `</td></tr></tfoot>` : "");
}

const DEF = [
  ["Lapisan teknikal", "Proyeksi hanya dari pola seri waktu nasional (LPP posisi Desember). Model dipilih dengan uji greedy: kandidat diuji berurutan dari yang paling sederhana, dan pencarian berhenti pada model pertama yang lolos semua gerbang bukti."],
  ["Backtest rolling origin", "Model dilatih sampai tahun asal, lalu memproyeksikan 1 dan 2 tahun ke depan, dan dibandingkan dengan realisasi. Diulang untuk setiap tahun asal. MAPE adalah rata-rata deviasi-error persen absolut."],
  ["Relatif naive", "Deviasi-error absolut rata-rata model dibagi deviasi-error model naive (tahun depan sama dengan tahun ini) pada titik yang sama. Di bawah 1 berarti model menambah ketepatan."],
  ["Ljung-Box, Shapiro-Wilk, bias", "Residual yang masih berautokorelasi atau tidak normal menandakan pola yang belum tertangkap. Uji t memeriksa apakah proyeksi backtest cenderung terlalu tinggi atau rendah."],
  ["Rentang 80%", "Proyeksi dikali 1 plus minus 1,28 kali RMSPE backtest untuk horizon yang sama."],
  ["Bersarang JKK >= JHT >= JP", "Peserta JP pasti ikut JHT, JKK, dan JKM; peserta JHT pasti ikut JKK dan JKM. Bila proyeksi program anak melebihi induknya, proyeksinya dipangkas ke induk."],
  ["Lapisan makro dan geopolitik", "Pertumbuhan log tahunan indikator dijelaskan oleh variabel makro. Variabel dipilih greedy (hanya bila MAPE backtest turun) lalu dibandingkan dengan model teknikal pada titik backtest yang sama."],
  ["Gap", "Target nasional dikurangi proyeksi. Gap dibagi habis ke seluruh kantor cabang di halaman Breakdown Target."],
];

export function initMethod() {
  $("btn-metode").addEventListener("click", () => openDialog({
    icon: "clip", accent: PASTEL.ungu, title: "Definisi dan metode", subtitle: "Cara membaca angka di halaman ini",
    html: `<dl>${DEF.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl><h4>Naskah akademik</h4><p>` +
      [["greedy", "Prosedur greedy"], ["mape", "Backtest dan MAPE"], ["relatif_naive", "Relatif naive"], ["mase", "MASE"], ["theil_u", "Theil U"], ["dm", "Diebold-Mariano"], ["ljung_box", "Ljung-Box"],
        ["shapiro", "Shapiro-Wilk"], ["bias", "Uji t bias"], ["rentang80", "Rentang 80%"], ["makro", "Model makro"]].map(([k, l]) => nk(k, l)).join(" · ") + `</p>`,
  }));
}
