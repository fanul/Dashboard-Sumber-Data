// Semua filter halaman memakai pemilih roda dasbor (wheelpick.js), bukan <select> bawaan.
import { PAIRS, FLAGS } from "../calc.js";
import { nf } from "../fmt.js";
import { wheelPick } from "../../../../js/ui/wheelpick.js";
import { state, update, scopeLabel, scopeRows } from "../state.js";
import { KW_SHOW } from "./kanwil.js";

const $ = (id) => document.getElementById(id);
const ICON = {
  cal: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  map: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  bld: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21V5l8-3v19M12 9l8 3v9M2 21h20"/></svg>',
};
const pickers = [];

export function initFilters() {
  const d = state.data;
  const kelas = [...new Set(d.kantor.map((k) => k.kl).filter(Boolean))].sort();
  const per = d.periode.map((p, i) => ({ value: i, label: p.label, cari: p.blth }));
  const mk = (id, cfg) => pickers.push(wheelPick($(id), cfg));

  mk("pk-per", { label: "Perbandingan", icon: ICON.cal, placeholder: "Ketik tahun, misal 2025",
    options: () => PAIRS.map((p, i) => ({ value: i, label: p.label })), get: () => state.pair, set: (v) => update({ pair: Number(v) }) });
  mk("pk-kw", { label: "Kanwil", icon: ICON.map, placeholder: "Ketik nama kanwil", empty: "Kanwil itu tidak ada.",
    options: () => [{ value: 0, label: "Semua kanwil" }, ...d.kanwil.map((w) => ({ value: w.kode, label: w.nama, cari: String(w.kode) }))],
    get: () => state.kw, set: (v) => update({ kw: Number(v) }), isDefault: (v) => !v });
  mk("pk-kl", { label: "Kelas", icon: ICON.bld, placeholder: "Ketik kelas, misal 3A",
    options: () => [{ value: "", label: "Semua kelas" }, ...kelas.map((k) => ({ value: k, label: k }))],
    get: () => state.kl, set: (v) => update({ kl: v }), isDefault: (v) => !v });
  mk("pk-ra", { label: "Rasio dari", variant: "inline", options: () => per, get: () => state.kwFrom,
    set: (v) => update({ kwFrom: Number(v), kwTo: Math.max(Number(v), state.kwTo) }), isDefault: (v) => Number(v) === 0 });
  mk("pk-rb", { label: "Rasio sampai", variant: "inline", options: () => per, get: () => state.kwTo,
    set: (v) => update({ kwTo: Number(v), kwFrom: Math.min(Number(v), state.kwFrom) }), isDefault: (v) => Number(v) === 2 });
  mk("pk-show", { label: "Tampilkan", variant: "inline", placeholder: "Ketik, misal memburuk",
    options: () => Object.entries(KW_SHOW).map(([value, x]) => ({ value, label: x.label })), get: () => state.kwShow,
    set: (v) => update({ kwShow: v }), isDefault: (v) => !v });
  mk("pk-flag", { label: "Tanda", variant: "inline", placeholder: "Ketik, misal lonjakan",
    options: () => [{ value: "", label: "Semua kantor" }, ...Object.entries(FLAGS).map(([value, f]) => ({ value, label: f.label, cari: f.desc }))],
    get: () => state.flag, set: (v) => update({ flag: v }), isDefault: (v) => !v });

  $("f-j0x").onclick = () => update({ j0x: !state.j0x });
  $("f-reset").onclick = () => update({ pair: 0, kw: 0, kl: "", j0x: true, q: "", flag: "", kwFrom: 0, kwTo: 2, kwShow: "" });
}

/** Samakan semua pemilih dan tombol dengan keadaan. */
export function renderFilters() {
  pickers.forEach((p) => p.render());
  $("f-j0x").setAttribute("aria-pressed", String(state.j0x));
  $("scope").textContent = `Cakupan: ${scopeLabel()} (${nf(scopeRows().length)} kode kantor). Semua angka dan grafik mengikuti filter ini. ` +
    "Tabel kanwil dan grafik asal tambahan tetap menampilkan semua kanwil dengan kanwil terpilih disorot. Bagian Temuan utama memakai seluruh data.";
}
