// Tabel target per kantor: saring, urutkan, 25 baris per halaman, klik baris untuk rincian perhitungan.
import { state, update } from "../core/state.js";
import { val, full, pct, nf, esc } from "../core/fmt.js";
import { openDialog } from "../ui/detail.js";
import { PASTEL } from "../ui/icons.js";
import { scoped } from "./filters.js";

const $ = (id) => document.getElementById(id);
const PER_PAGE = 25;
const unit = () => (state.data.indikator === "iuran" ? "rupiah" : "orang");

const COLS = [
  { key: "nama", label: "Kantor", l: 1, fmt: (r) => `<span class="code">${esc(r.kode)}</span><span class="nm">${esc(r.nama)}</span>` },
  { key: "kanwil", label: "Kanwil", l: 1, fmt: (r) => esc(r.kanwil) },
  { key: "realisasi", label: "Realisasi", fmt: (r, s) => val(r.realisasi, s) },
  { key: "porsi", label: "Porsi", fmt: (r) => pct(r.porsi, 3) },
  { key: "baseline", label: "Baseline", fmt: (r, s) => val(r.baseline, s) },
  { key: "bobot_gap", label: "Bobot gap", fmt: (r) => pct(r.bobot_gap, 3) },
  { key: "alokasi_gap", label: "Alokasi gap", fmt: (r, s) => val(r.alokasi_gap, s) },
  { key: "target", label: "Target", fmt: (r, s) => `<b>${val(r.target, s)}</b>` },
];

export function tableRows() {
  const q = state.q.trim().toLowerCase(), { key, dir } = state.sortKc;
  let rows = scoped(state.data.kantor).filter((r) => r.realisasi > 0 || r.target !== 0);
  if (q) rows = rows.filter((r) => `${r.kode} ${r.nama}`.toLowerCase().includes(q));
  const sgn = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => (typeof a[key] === "string" ? a[key].localeCompare(b[key]) : a[key] - b[key]) * sgn);
}

export function renderKantor() {
  const rows = tableRows(), s = unit();
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE)), page = Math.min(state.page, pages - 1);
  const head = COLS.map((c) => `<th class="${c.l ? "l" : ""}" data-k="${c.key}" tabindex="0" scope="col" ` +
    `${state.sortKc.key === c.key ? `aria-sort="${state.sortKc.dir === "asc" ? "ascending" : "descending"}"` : ""}>${c.label}</th>`).join("");
  const body = rows.slice(page * PER_PAGE, (page + 1) * PER_PAGE).map((r) =>
    `<tr data-k="${esc(r.kode)}" tabindex="0">${COLS.map((c) => `<td class="${c.l ? "l" : ""}">${c.fmt(r, s)}</td>`).join("")}</tr>`).join("");
  $("tb-kc").innerHTML = `<thead><tr>${head}</tr></thead><tbody>${body || `<tr><td class="l" colspan="${COLS.length}">Tidak ada kantor yang cocok.</td></tr>`}</tbody>`;
  const all = scoped(state.data.kantor).filter((r) => r.realisasi > 0 || r.target !== 0).length;
  $("kc-hint").textContent = `Menampilkan ${nf(rows.length)} dari ${nf(all)} kantor${state.q ? ` yang cocok dengan "${state.q}"` : ""}. ` +
    "Klik judul kolom untuk mengurutkan, klik baris untuk rincian perhitungan.";
  $("pager").innerHTML = `<span class="sm">Halaman ${page + 1} dari ${pages}</span>` +
    `<button class="nb" data-p="${page - 1}" ${page === 0 ? "disabled" : ""}>Sebelumnya</button>` +
    `<button class="nb" data-p="${page + 1}" ${page >= pages - 1 ? "disabled" : ""}>Berikutnya</button>`;
}

function detail(kode) {
  const r = state.data.kantor.find((x) => x.kode === kode), d = state.data, s = unit(), n = d.nasional;
  if (!r) return;
  openDialog({ icon: "bld", accent: PASTEL.oranye, title: `${r.nama} (${r.kode})`, subtitle: `Kanwil ${r.kanwil}${r.kelas ? ` · ${r.kelas}` : ""}`,
    html: `<div class="big">${esc(full(r.target, s))}</div><p class="unit">Target ${d.tahun}</p>` +
      `<div class="kvs"><div><small>Realisasi (sumber_data.xlsx)</small><b>${val(r.realisasi, s)}</b></div><div><small>Porsi nasional</small><b>${pct(r.porsi, 3)}</b></div>` +
      `<div><small>Baseline</small><b>${val(r.baseline, s)}</b></div><div><small>Alokasi gap</small><b>${val(r.alokasi_gap, s)}</b></div></div>` +
      `<h4>Perhitungan</h4><p>Baseline = proyeksi nasional ${val(n.baseline, s)} x porsi ${pct(r.porsi, 3)} = ${val(r.baseline, s)}.<br>` +
      `Alokasi gap = gap nasional ${val(n.gap, s)} x bobot gap ${pct(r.bobot_gap, 3)} = ${val(r.alokasi_gap, s)}.<br>` +
      `Target = baseline + alokasi gap, dibulatkan dengan metode sisa terbesar agar jumlah semua kantor tepat sama dengan target nasional.</p>` +
      `<p class="sm">${esc(d.metode_label)}</p>` });
}

export function initKantor() {
  $("pager").addEventListener("click", (e) => { const b = e.target.closest("button[data-p]"); if (b) update({ page: Number(b.dataset.p) }); });
  const act = (e) => {
    const th = e.target.closest("th[data-k]");
    if (th) { const k = th.dataset.k, same = state.sortKc.key === k; return update({ sortKc: { key: k, dir: same && state.sortKc.dir === "desc" ? "asc" : "desc" } }); }
    const tr = e.target.closest("tbody tr[data-k]");
    if (tr) detail(tr.dataset.k);
  };
  $("tb-kc").addEventListener("click", act);
  $("tb-kc").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(e); } });
}
