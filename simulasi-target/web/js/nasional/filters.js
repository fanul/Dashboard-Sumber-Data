// Pemilih indikator dan lapisan (pemilih roda dasbor, bukan <select>).
import { wheelPick } from "../ui/wheelpick.js";
import { state, update } from "../core/state.js";
import { setTahun } from "../core/api.js";
import { ICON_TAHUN, opsiTahun } from "../ui/tahun.js";

const $ = (id) => document.getElementById(id);
const ICON = {
  ind: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M3 20h18M6 16v-3M11 16V9M16 16v-6"/></svg>',
  lap: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5"/></svg>',
};
export const LAPISAN = [
  { value: "teknikal", label: "Teknikal", cari: "statistik tren" },
  { value: "makro", label: "Teknikal + makro", cari: "ekonomi geopolitik" },
];
const pickers = [];

export function initFilters() {
  pickers.push(wheelPick($("pk-th"), {
    label: "Tahun simulasi", icon: ICON_TAHUN, placeholder: "Ketik tahun, misal 2035", options: () => opsiTahun(state.data.tahun_pilihan),
    get: () => state.tahun, set: (v) => { setTahun(v); update({ tahun: v }); }, isDefault: (v) => v === state.data.tahun_pilihan[0],
  }));
  pickers.push(wheelPick($("pk-ind"), {
    label: "Indikator", icon: ICON.ind, placeholder: "Ketik, misal JHT",
    options: () => state.data.indikator.map((i) => ({ value: i.key, label: i.nama, cari: i.key })),
    get: () => state.ind, set: (v) => update({ ind: v }),
  }));
  pickers.push(wheelPick($("pk-lap"), {
    label: "Lapisan", icon: ICON.lap, options: () => LAPISAN,
    get: () => state.lap, set: (v) => update({ lap: v }), isDefault: (v) => v === "teknikal",
  }));
}

export function renderFilters() {
  pickers.forEach((p) => p.render());
  const mk = state.data.makro.status === "siap";
  $("scope").textContent = state.lap === "makro" && !mk
    ? "Lapisan makro belum aktif karena data eksternal belum ada; yang tampil tetap proyeksi teknikal."
    : `Indikator dan lapisan terpilih berlaku untuk grafik dan tabel uji. Kartu di bawah merangkum keempat indikator.`;
}

export const ind = () => state.data.indikator.find((i) => i.key === state.ind);
