// Semua filter halaman memakai pemilih roda dasbor (wheelpick.js), bukan <select> bawaan.
import { PROG } from "../calc.js";
import { nf } from "../fmt.js";
import { wheelPick } from "../../../../js/ui/wheelpick.js";
import { state, update, scopeLabel, scopeRows, perLabel } from "../state.js";

const $ = (id) => document.getElementById(id);
const SVG = (d) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  cal: SVG('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  map: SVG('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  bld: SVG('<path d="M4 21V5l8-3v19M12 9l8 3v9M2 21h20"/>'),
  prog: SVG('<path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5"/>'),
};
const pickers = [];

export function initFilters() {
  const d = state.data, last = d.periode.length - 1;
  const kelas = [...new Set(d.kantor.map((k) => k.kl).filter(Boolean))].sort();
  const per = () => d.periode.map((p, i) => ({ value: i, label: p.label, cari: p.blth }));
  const mk = (id, cfg) => pickers.push(wheelPick($(id), cfg));

  mk("pk-per", { label: "Posisi", icon: ICON.cal, placeholder: "Ketik tahun, misal 2025", options: per,
    get: () => state.per, set: (v) => update({ per: Number(v) }), isDefault: (v) => Number(v) === last });
  mk("pk-ban", { label: "Dibanding", icon: ICON.cal, placeholder: "Ketik tahun", options: per,
    get: () => state.banding, set: (v) => update({ banding: Number(v) }), isDefault: (v) => Number(v) === last - 1 });
  mk("pk-kw", { label: "Kanwil", icon: ICON.map, placeholder: "Ketik nama kanwil", empty: "Kanwil itu tidak ada.",
    options: () => [{ value: 0, label: "Semua kanwil" }, ...d.kanwil.map((w) => ({ value: w.kode, label: w.nama, cari: String(w.kode) }))],
    get: () => state.kw, set: (v) => update({ kw: Number(v) }), isDefault: (v) => !v });
  mk("pk-kl", { label: "Kelas", icon: ICON.bld, placeholder: "Ketik kelas, misal 3A",
    options: () => [{ value: "", label: "Semua kelas" }, ...kelas.map((k) => ({ value: k, label: k }))],
    get: () => state.kl, set: (v) => update({ kl: v }), isDefault: (v) => !v });
  mk("pk-prog", { label: "Program", icon: ICON.prog, placeholder: "Ketik program",
    options: () => Object.entries(PROG).map(([value, p]) => ({ value, label: p.label })),
    get: () => state.prog, set: (v) => update({ prog: v }), isDefault: (v) => v === "jkk" });
  const sat = () => [{ value: "pct", label: "Porsi (%)" }, { value: "org", label: "Orang" }];
  for (const id of ["pk-sat-kw", "pk-sat-kc"]) {
    mk(id, { label: "Satuan", variant: "inline", options: sat, get: () => state.satuan, set: (v) => update({ satuan: v }), isDefault: (v) => v === "pct" });
  }
  $("f-reset").onclick = () => update({ per: last, banding: last - 1, kw: 0, kl: "", prog: "jkk", satuan: "pct", q: "" });
}

export function renderFilters() {
  pickers.forEach((p) => p.render());
  $("scope").textContent = `Cakupan: ${scopeLabel()} (${nf(scopeRows().length)} kode kantor), posisi Desember ${perLabel()} ` +
    `dibanding ${perLabel(state.banding)}. Komposisi segmen dan skala memakai program ${PROG[state.prog].label}. ` +
    "Tabel kanwil tetap menampilkan semua kanwil dengan kanwil terpilih disorot.";
}
