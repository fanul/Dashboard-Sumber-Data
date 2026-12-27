// Semua filter memakai pemilih roda dasbor (wheelpick.js), bukan <select> bawaan.
import { wheelPick } from "../../../../js/ui/wheelpick.js";
import { state, update } from "../state.js";
import { METRIK, KOLEK, metrik, labelBulan, semuaTahun } from "../calc.js";

const $ = (id) => document.getElementById(id);
const SVG = (d) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  met: SVG('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  cal: SVG('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  map: SVG('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  seg: SVG('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-5.5 6-5.5s6 2 6 5.5M17 11a3 3 0 100-6M21 19c0-2.3-1.2-3.8-3-4.6"/>'),
  ska: SVG('<path d="M4 21V5l8-3v19M12 9l8 3v9M2 21h20"/>'),
  mode: SVG('<path d="M4 16l5-5 4 4 7-8"/>'),
};
const pickers = [];

export function initFilters() {
  const d = state.data, last = d.bulan.length - 1;
  const mk = (id, cfg) => pickers.push(wheelPick($(id), cfg));
  const dim = (nama, daftar) => [{ value: -1, label: `Semua ${nama}` }, ...daftar.map((x, i) => ({ value: i, label: x.nama, cari: x.kode }))];

  mk("pk-met", { label: "Indikator", icon: ICON.met, placeholder: "Ketik indikator, misal iuran",
    options: () => METRIK.map((m) => ({ value: m.kode, label: m.nama })),
    get: () => state.metrik, set: (v) => update({ metrik: v }), isDefault: (v) => v === "tk_aktif_jkk" });
  mk("pk-mode", { label: "Penyajian", icon: ICON.mode, placeholder: "Pilih penyajian",
    options: () => [{ value: "kum", label: "Kumulatif dari Januari (apa adanya)" }, { value: "bln", label: "Per bulan (selisih bulan ke bulan)" }],
    get: () => state.mode, set: (v) => update({ mode: v }), isDefault: (v) => v === "kum" });
  mk("pk-kol", { label: "Kolektibilitas", icon: ICON.mode, placeholder: "Ketik kolektibilitas, misal macet",
    options: () => [{ value: "", label: "Semua kolektibilitas" }, ...Object.entries(KOLEK).map(([value, label]) => ({ value, label }))],
    get: () => state.kol, set: (v) => update({ kol: v }), isDefault: (v) => !v });
  mk("pk-seg", { label: "Segmen", icon: ICON.seg, placeholder: "Ketik segmen, misal BPU", options: () => dim("segmen", d.segmen),
    get: () => state.seg, set: (v) => update({ seg: Number(v) }), isDefault: (v) => Number(v) < 0 });
  mk("pk-wil", { label: "Wilayah", icon: ICON.map, placeholder: "Ketik wilayah atau kode", empty: "Wilayah itu tidak ada.", options: () => dim("wilayah", d.wilayah),
    get: () => state.wil, set: (v) => update({ wil: Number(v) }), isDefault: (v) => Number(v) < 0 });
  mk("pk-ska", { label: "Skala usaha", icon: ICON.ska, placeholder: "Ketik skala usaha", options: () => dim("skala usaha", d.skala),
    get: () => state.ska, set: (v) => update({ ska: Number(v) }), isDefault: (v) => Number(v) < 0 });
  mk("pk-bln", { label: "Bulan acuan", icon: ICON.cal, placeholder: "Ketik bulan, misal Jun 2026",
    options: () => d.bulan.map((_, i) => ({ value: i, label: labelBulan(i), cari: d.bulan[i] })).reverse(),
    get: () => state.acuan, set: (v) => update({ acuan: Number(v) }), isDefault: (v) => Number(v) === last });
  $("f-reset").onclick = () => update({ metrik: "tk_aktif_jkk", mode: "kum", seg: -1, wil: -1, ska: -1, kol: "", acuan: last, tahun: new Set(semuaTahun()) });
}

export function renderFilters() {
  pickers.forEach((p) => p.render());
  const d = state.data, m = metrik();
  const pi = m.sumber === "piutang";
  $("pk-mode").hidden = m.jenis !== "kum";
  $("pk-kol").hidden = !pi;
  $("pk-seg").hidden = pi;
  const nama = (daftar, i, semua) => (i < 0 ? semua : daftar[i].nama);
  $("scope").textContent = `Cakupan: ${pi ? "tanpa segmen (piutang tidak memiliki kode segmen)" : nama(d.segmen, state.seg, "semua segmen")}, ${nama(d.wilayah, state.wil, "semua wilayah")}, ` +
    `${nama(d.skala, state.ska, "semua skala usaha").toLowerCase()}. ${m.nama}` +
    `${pi ? `, ${state.kol ? KOLEK[state.kol] : "semua kolektibilitas"}` : ""}${m.jenis === "kum" ? (state.mode === "kum" ? ", kumulatif dari Januari" : ", per bulan") : ""}. Bulan acuan kartu: ${labelBulan(state.acuan)}.`;
}
