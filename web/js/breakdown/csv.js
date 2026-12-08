// Export CSV tabel kantor dan kanwil dengan angka lengkap, sesuai indikator, metode, dan filter.
import { state } from "../core/state.js";
import { download } from "../ui/csv.js";
import { tableRows } from "./kantor.js";
import { kanwilRows } from "./kanwil.js";

const label = () => `${state.data.indikator} ${state.data.tahun}, metode ${state.data.metode}, baseline ${state.data.dasar}, lapisan ${state.data.lapisan}`;

export function initCsv() {
  document.getElementById("btn-csv").addEventListener("click", () => download(
    `breakdown_${state.data.indikator}_${state.data.tahun}_kantor.csv`,
    ["kode_kantor", "nama_kantor", "kanwil", "kelas", ...state.data.tahun_riwayat.map((y) => `realisasi_${y}`), "model_kantor", "mape_kantor",
      "porsi", "baseline", "bobot_gap", "alokasi_gap", "target", "target_jakon", "target_total"],
    tableRows().map((r) => [r.kode, r.nama, r.kanwil, r.kelas || "", ...r.riwayat, r.model, r.mape ?? "", r.porsi, r.baseline, r.bobot_gap, r.alokasi_gap, r.target,
      r.target_jakon, r.target_total]),
    label()));
  document.getElementById("btn-csv-kw").addEventListener("click", () => download(
    `breakdown_${state.data.indikator}_${state.data.tahun}_kanwil.csv`,
    ["kanwil", "realisasi", "porsi", "baseline", "alokasi_gap", "target", "target_jakon", "target_total"],
    kanwilRows().map((r) => [r.kanwil, r.realisasi, r.porsi, r.baseline, r.alokasi_gap, r.target, r.target_jakon, r.target_total]), label()));
}
