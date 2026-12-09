// Filter halaman Breakdown memakai pemilih roda dasbor: indikator, metode alokasi gap, lapisan, model simulasi, dan kanwil.
import { wheelPick } from "../ui/wheelpick.js";
import { state, update } from "../core/state.js";
import { nf, pct, full } from "../core/fmt.js";
import { setTahun } from "../core/api.js";
import { ICON_TAHUN, opsiTahun } from "../ui/tahun.js";

const $ = (id) => document.getElementById(id);
const I = (p) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICON = {
  ind: I('<path d="M3 20h18M6 16v-3M11 16V9M16 16v-6"/>'),
  met: I('<path d="M12 3v6M12 9l-7 6M12 9l7 6M5 15v6M19 15v6"/>'),
  lap: I('<path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5"/>'),
  map: I('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
};
export const NAMA = { tk_jkk: "TK aktif total KPJ (JKK + Jakon)", tk_jht: "TK aktif JHT", tk_jp: "TK aktif JP", iuran: "Iuran" };
const MET = { proporsional: "Proporsional", ruang: "Ruang naik program", campuran: "Campuran 50:50", potensi_lokal: "Potensi lokal", kanwil: "Per kanwil dulu" };
const pickers = [];

export function initFilters() {
  const mk = (id, cfg) => pickers.push(wheelPick($(id), cfg));
  mk("pk-th", { label: "Tahun target", icon: ICON_TAHUN, placeholder: "Ketik tahun", options: () => opsiTahun(state.data.tahun_pilihan),
    get: () => state.tahun, set: (v) => { setTahun(v); update({ tahun: v, page: 0 }); }, isDefault: (v) => v === state.data.tahun_pilihan[0] });
  mk("pk-ind", { label: "Indikator", icon: ICON.ind, options: () => Object.entries(NAMA).map(([value, label]) => ({ value, label })),
    get: () => state.ind, set: (v) => update({ ind: v, page: 0 }) });
  mk("pk-met", { label: "Metode", icon: ICON.met, options: () => Object.entries(MET).filter(([k]) => k in state.metode).map(([value, label]) => ({ value, label, cari: state.metode[value] || "" })),
    get: () => state.met, set: (v) => update({ met: v, page: 0 }), isDefault: (v) => v === "potensi_lokal" });
  mk("pk-dasar", { label: "Baseline kantor", icon: ICON.ind, options: () => [{ value: "uji", label: "Pilihan uji mundur" }, { value: "tren", label: "Tren uji per kantor" },
    { value: "mint", label: "Rekonsiliasi MinT" }, { value: "porsi", label: "Porsi realisasi terakhir" }],
    get: () => state.dasar, set: (v) => update({ dasar: v }), isDefault: (v) => v === "uji" });
  mk("pk-lap", { label: "Lapisan", icon: ICON.lap, options: () => [{ value: "teknikal", label: "Teknikal" }, { value: "makro", label: "Teknikal + makro" }],
    get: () => state.lap, set: (v) => update({ lap: v }), isDefault: (v) => v === "teknikal" });
  mk("pk-model", { label: "Model nasional", icon: ICON.lap, placeholder: "Ketik nama model",
    options: () => [{ value: "", label: "Pilihan uji greedy" }, ...state.data.pilihan_model.map((m) => ({ value: m, label: m }))],
    get: () => state.model, set: (v) => update({ model: v, page: 0 }), isDefault: (v) => !v });
  mk("pk-rumus", { label: "Rumus kantor", icon: ICON.ind,
    options: () => [{ value: "", label: "Pilihan uji per kantor" }, ...state.data.pilihan_rumus.map((m) => ({ value: m, label: `Semua ${m}` }))],
    get: () => state.rumus, set: (v) => update({ rumus: v, page: 0 }), isDefault: (v) => !v });
  mk("pk-kw", { label: "Kanwil", icon: ICON.map, placeholder: "Ketik nama kanwil", empty: "Kanwil itu tidak ada.",
    options: () => [{ value: "", label: "Semua kanwil" }, ...state.data.kanwil.map((w) => ({ value: w.kanwil, label: w.kanwil }))],
    get: () => state.kw, set: (v) => update({ kw: v, page: 0 }), isDefault: (v) => !v });
  $("f-reset").onclick = () => update({ met: "potensi_lokal", lap: "teknikal", dasar: "uji", model: "", rumus: "", kw: "", q: "", page: 0 });
  const sync = (e) => update({ q: e.target.value, page: 0 });
  $("q").addEventListener("input", sync);
  $("q2").addEventListener("input", sync);
}

export function renderFilters() {
  pickers.forEach((p) => p.render());
  for (const id of ["q", "q2"]) if ($(id).value !== state.q) $(id).value = state.q;
  const d = state.data;
  $("scope").textContent = `${MET[d.metode]}: ${d.metode_label} ${d.dasar_label} Lapisan ${d.lapisan}. ` +
    `${state.kw ? `Tabel kantor dibatasi Kanwil ${state.kw}. ` : ""}${nf(d.kantor.length)} kode kantor.` + simulasi(d);
  const j = d.jakon, s = d.indikator === "iuran" ? "rupiah" : "orang";
  $("subjudul").textContent = (j ? `Target TK aktif total KPJ ${d.tahun} ${full(j.target_total, s)} = non-Jakon ${full(d.nasional.target, s)} ` +
    `+ Jakon ${full(j.target, s)}, dibagi habis ke seluruh kantor cabang. Non-Jakon: baseline dari proyeksi nasional, gap dibagi sesuai metode. ` +
    `Jakon: target dan proyeksi Jakon nasional dibagi menurut ${j.dasar}, karena data kantor tidak memuat peserta Jakon.`
    : `Target ${NAMA[d.indikator]} ${d.tahun} dibagi habis ke seluruh kantor cabang: baseline kantor dari proyeksi nasional, lalu gap nasional dibagi sesuai metode.`) +
    ` Realisasi kantor posisi Desember ${d.tahun_realisasi}.`;
}

function simulasi(d) {
  const m = d.model_nasional, t = [];
  if (!m.terpilih) t.push(` Simulasi model nasional ${m.model} (MAPE backtest ${pct(m.mape, 1)}, ${m.lolos ? "lolos uji" : `tidak lolos: ${m.alasan[0] || "-"}`}).`);
  if (d.rumus_kantor !== "terpilih") t.push(` Semua kantor dipaksa memakai ${d.rumus_kantor}; kantor yang datanya kurang tetap memakai pilihan uji.`);
  return t.join("");
}

export const scoped = (rows) => (state.kw ? rows.filter((r) => r.kanwil === state.kw) : rows);
