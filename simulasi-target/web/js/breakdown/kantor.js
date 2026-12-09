// Tabel target per kantor: saring, urutkan, 25 baris per halaman, klik baris untuk rincian perhitungan.
import { state, update } from "../core/state.js";
import { val, pct, nf, esc, growth, goodTone } from "../core/fmt.js";
import { openDialog } from "../ui/detail.js";
import { PASTEL } from "../ui/icons.js";
import { scoped } from "./filters.js";
import { nk } from "../ui/naskah.js";
import { mcKantor, peluangHtml } from "./montecarlo.js";
import { GEMBOK, kunciKantorHtml } from "./kunci.js";
import { kantorRinci, analisaLayer } from "../core/api.js";
import { kartuKantor } from "../kanwil/layer-kantor.js";
import { tampilRinci, rinciMemuat } from "./kantor-rinci.js";
import { hideTip } from "../ui/tip.js";

const PROG = { tk_jkk: "TK JKK", tk_jht: "TK JHT", tk_jp: "TK JP", iuran: "iuran" };

const $ = (id) => document.getElementById(id);
const PER_PAGE = 25;
const unit = () => (state.data.indikator === "iuran" ? "rupiah" : "orang");

const COLS = [
  { key: "nama", label: "Kantor", l: 1, fmt: (r) => `<span class="code">${esc(r.kode)}</span><span class="nm">${r.dikunci ? `<span title="Target dikunci">${GEMBOK}</span>` : ""}${esc(r.nama)}</span>` },
  { key: "kanwil", label: "Kanwil", l: 1, fmt: (r) => esc(r.kanwil) },
  { key: "realisasi", label: "Realisasi", fmt: (r, s) => val(r.realisasi, s) },
  { key: "tumbuh", label: "Tumbuh setahun", fmt: (r) => `<span class="${goodTone(r.tumbuh)}">${growth(r.tumbuh)}</span>` },
  { key: "model", label: "Model kantor", l: 1, fmt: (r) => `<span class="pp ${r.lolos ? "down" : "flat"}" title="MAPE backtest ${pct(r.mape, 1)}">${nk(r.model, r.model, `data-kc="${esc(r.kode)}"`)}</span>` },
  { key: "porsi", label: "Porsi", fmt: (r) => pct(r.porsi, 3) },
  { key: "baseline", label: "Baseline", fmt: (r, s) => val(r.baseline, s) },
  { key: "bobot_gap", label: "Bobot gap", fmt: (r) => pct(r.bobot_gap, 3) },
  { key: "alokasi_gap", label: "Alokasi gap", fmt: (r, s) => val(r.alokasi_gap, s) },
  { key: "target", label: "Target", fmt: (r, s) => `<b>${val(r.target, s)}</b>` },
  { key: "target_jakon", label: "Target Jakon", j: 1, fmt: (r, s) => val(r.target_jakon, s) },
  { key: "target_total", label: "Target total", j: 1, fmt: (r, s) => `<b>${val(r.target_total, s)}</b>` },
  { key: "peluang", label: "Peluang", fmt: (r) => (state.mc ? peluangHtml(r.peluang) : "…") },
];

const cols = () => COLS.filter((c) => !c.j || state.data.jakon).map((c) => (c.key === "target" && state.data.jakon ? { ...c, label: "Target non-Jakon" } : c));

export function tableRows() {
  const q = state.q.trim().toLowerCase(), { key, dir } = state.sortKc;
  let rows = scoped(state.data.kantor).filter((r) => r.realisasi > 0 || r.target !== 0 || r.target_jakon > 0)
    .map((r) => ({ ...r, peluang: mcKantor(r.kode)?.peluang, tumbuh: r.riwayat.at(-2) > 0 ? r.riwayat.at(-1) / r.riwayat.at(-2) - 1 : null }));
  if (q) rows = rows.filter((r) => `${r.kode} ${r.nama}`.toLowerCase().includes(q));
  const sgn = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => (typeof a[key] === "string" ? a[key].localeCompare(b[key]) : (a[key] ?? -1e18) - (b[key] ?? -1e18)) * sgn);
}

export function renderKantor() {
  const rows = tableRows(), s = unit();
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE)), page = Math.min(state.page, pages - 1);
  const COL = cols();
  const head = COL.map((c) => `<th class="${c.l ? "l" : ""}" data-k="${c.key}" tabindex="0" scope="col" ` +
    `${state.sortKc.key === c.key ? `aria-sort="${state.sortKc.dir === "asc" ? "ascending" : "descending"}"` : ""}>${c.label}</th>`).join("");
  const body = rows.slice(page * PER_PAGE, (page + 1) * PER_PAGE).map((r) =>
    `<tr data-k="${esc(r.kode)}" tabindex="0">${COL.map((c) => `<td class="${c.l ? "l" : ""}">${c.fmt(r, s)}</td>`).join("")}</tr>`).join("");
  $("tb-kc").innerHTML = `<thead><tr>${head}</tr></thead><tbody>${body || `<tr><td class="l" colspan="${COL.length}">Tidak ada kantor yang cocok.</td></tr>`}</tbody>`;
  const all = scoped(state.data.kantor).filter((r) => r.realisasi > 0 || r.target !== 0 || r.target_jakon > 0).length;
  $("kc-hint").textContent = `Menampilkan ${nf(rows.length)} dari ${nf(all)} kantor${state.q ? ` yang cocok dengan "${state.q}"` : ""}. ` +
    "Klik judul kolom untuk mengurutkan, klik baris untuk rincian perhitungan.";
  $("pager").innerHTML = `<span class="sm">Halaman ${page + 1} dari ${pages}</span>` +
    `<button class="nb" data-p="${page - 1}" ${page === 0 ? "disabled" : ""}>Sebelumnya</button>` +
    `<button class="nb" data-p="${page + 1}" ${page >= pages - 1 ? "disabled" : ""}>Berikutnya</button>`;
}

function detail(kode) {
  const r = state.data.kantor.find((x) => x.kode === kode), d = state.data, s = unit(), n = d.nasional;
  if (!r) return;
  const nama = PROG[d.indikator] || d.indikator;
  openDialog({ icon: "bld", accent: PASTEL.oranye, title: `${r.nama} (${r.kode})`, subtitle: `Kanwil ${r.kanwil}${r.kelas ? ` · ${r.kelas}` : ""} · target ${d.tahun}`,
    html: `<div id="kr" data-kode="${esc(r.kode)}">${rinciMemuat()}</div>` +
      `<section class="kr-sec"><h4>Lima lapis dan tuas peluang kantor ini</h4><div id="kr-layer" data-kode="${esc(r.kode)}"><p class="sm">Menghitung peluang dengan tuas…</p></div></section>` +
      `<section class="kr-sec"><h4>Kunci target ${esc(nama)}</h4>${kunciKantorHtml(r)}</section>` +
      `<details class="kr-det"><summary>Cara menghitung target ${esc(nama)} kantor ini</summary>` +
      `<div class="kvs"><div><small>Realisasi terakhir</small><b>${val(r.realisasi, s)}</b></div><div><small>Porsi nasional</small><b>${pct(r.porsi, 3)}</b></div>` +
      `<div><small>Baseline</small><b>${val(r.baseline, s)}</b></div><div><small>Alokasi gap</small><b>${val(r.alokasi_gap, s)}</b></div>` +
      (r.kolam ? `<div><small>Potensi</small><b>${val(r.kolam, s)}</b></div><div><small>Cakupan potensi</small><b>${pct(r.realisasi / r.kolam, 0)}</b></div>` : "") + `</div>` +
      `<h4>Riwayat posisi Desember</h4><div class="kvs">${d.tahun_riwayat.map((y, j) => `<div><small>${y}</small><b>${val(r.riwayat[j], s)}</b></div>`).join("")}</div>` +
      `<p>${nk("greedy_kantor", "Uji per kantor")} memilih ${nk(r.model, r.model, `data-kc="${esc(r.kode)}"`)} (MAPE backtest ${pct(r.mape, 1)}, ${r.lolos ? "lolos" : "tidak lolos; dipakai yang terbaik"}). Klik nama model untuk naskah dan animasinya.</p>` +
      `<h4>Perhitungan</h4><p>${esc(d.dasar_label)} Baseline kantor ini ${val(r.baseline, s)}.<br>` +
      `Alokasi gap = gap nasional ${val(n.gap, s)} x bobot gap ${pct(r.bobot_gap, 3)} = ${val(r.alokasi_gap, s)}.<br>` +
      `Target = baseline + alokasi gap, dibulatkan dengan metode sisa terbesar agar jumlah semua kantor tepat sama dengan target nasional.</p>` +
      (d.jakon ? `<p>Jakon: target Jakon nasional ${val(d.jakon.target, s)} dibagi menurut ${esc(d.jakon.dasar)} = ${val(r.target_jakon, s)} ` +
        `(proyeksi Jakon kantor ini ${val(r.baseline_jakon, s)}). Data kantor tidak memuat peserta Jakon, jadi bagian ini belum bisa diuji mundur.</p>` : "") +
      mcHtml(mcKantor(r.kode), r, s) + `<p class="sm">${esc(d.metode_label)}</p></details>` });
  $("dlg").classList.add("kantor");
  $("dlg").append($("tip"));  // dialog ada di lapisan atas; tooltip harus di dalamnya agar terlihat
  analisaLayer().then((a) => { const el = $("kr-layer"); if (el?.dataset.kode === r.kode) el.innerHTML = kartuKantor(a, r.kode); })
    .catch(() => { const el = $("kr-layer"); if (el?.dataset.kode === r.kode) el.innerHTML = `<p class="warn">Analisa lima lapis gagal dimuat.</p>`; });
  kantorRinci(r.kode, state.ind, state.met, state.lap, state.dasar, state.tahun, state.model, state.rumus)
    .then((x) => { const el = $("kr"); if (el?.dataset.kode === r.kode) tampilRinci(el, x, d.indikator); })
    .catch((e) => { const el = $("kr"); if (el?.dataset.kode === r.kode) el.innerHTML = `<p class="warn">Rincian semua program gagal dimuat: ${esc(e.message)}</p>`; });
}

function mcHtml(m, r, s) {
  if (!m) return "";
  return `<h4>Simulasi Monte Carlo</h4><p>Dari ${nf(state.mc.putaran)} putaran acak, target kantor ini berkisar ${val(m.target_p10, s)} sampai ` +
    `${val(m.target_p90, s)} (P10 sampai P90). Bila tren berjalan tanpa usaha tambahan, hasilnya di tengah ${val(m.alami_p50, s)}, ` +
    `sehingga peluang menyentuh target resmi ${val(r.target, s)} adalah ${peluangHtml(m.peluang)}.</p>`;
}

export function initKantor() {
  $("pager").addEventListener("click", (e) => { const b = e.target.closest("button[data-p]"); if (b) update({ page: Number(b.dataset.p) }); });
  const act = (e) => {
    if (e.target.closest("[data-nk]")) return;
    const th = e.target.closest("th[data-k]");
    if (th) { const k = th.dataset.k, same = state.sortKc.key === k; return update({ sortKc: { key: k, dir: same && state.sortKc.dir === "desc" ? "asc" : "desc" } }); }
    const tr = e.target.closest("tbody tr[data-k]");
    if (tr) detail(tr.dataset.k);
  };
  $("tb-kc").addEventListener("click", act);
  $("dlg").addEventListener("close", () => { $("dlg").classList.remove("kantor"); hideTip(); document.body.append($("tip")); });
  $("tb-kc").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(e); } });
}
