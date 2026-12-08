// Tabel per kantor: cari, filter tanda, urutkan, halaman 25 baris, klik baris untuk detail.
import { FLAGS, sortBy } from "../calc.js";
import { nf, pct, pp, growth, tone, goodTone, esc } from "../fmt.js";
import { state, update, pair, scopeMetrics, kanwilName } from "../state.js";
import { openKantor } from "./detail.js";

const $ = (id) => document.getElementById(id);
const PER_PAGE = 25;

const flagHtml = (f) => f.map((x) => `<span class="flag f-${x}" title="${esc(FLAGS[x].desc)}">${esc(FLAGS[x].label)}</span>`).join("");

function cols(yA, yB) {
  return [
    { key: (m) => m.k.n, id: "nama", label: "Kantor", l: 1, fmt: (m) => `<span class="code">${esc(m.k.k)}</span><span class="nm">${esc(m.k.n)}</span>${flagHtml(m.flags)}` },
    { key: (m) => kanwilName(m.k.w), id: "kw", label: "Kanwil", l: 1, fmt: (m) => esc(kanwilName(m.k.w)) },
    { key: (m) => m.k.kl, id: "kl", label: "Kelas", l: 1, fmt: (m) => esc(m.k.kl || "-") },
    { key: "aA", label: `Aktif ${yA}`, fmt: (m) => nf(m.aA) },
    { key: "aB", label: `Aktif ${yB}`, fmt: (m) => nf(m.aB) },
    { key: "ga", label: "Tumbuh aktif", fmt: (m) => `<span class="${goodTone(m.ga)}">${growth(m.ga)}</span>` },
    { key: "gB", label: `Grace ${yB}`, fmt: (m) => nf(m.gB) },
    { key: "dg", label: "Tambahan grace", fmt: (m) => `${m.dg > 0 ? "+" : ""}${nf(m.dg)}` },
    { key: "rA", label: `Rasio ${yA}`, fmt: (m) => pct(m.rA) },
    { key: "rB", label: `Rasio ${yB}`, fmt: (m) => `<span class="minibar" style="width:${Math.round((m.rB || 0) * 40)}px"></span>${pct(m.rB)}` },
    { key: "dpp", label: "Perubahan rasio", fmt: (m) => `<span class="pp ${tone(m.dpp)}">${pp(m.dpp)}</span>` },
    { key: "gp", label: "Tumbuh membayar", fmt: (m) => `<span class="${goodTone(m.gp)}">${growth(m.gp)}</span>` },
  ];
}

/** Baris tabel setelah pencarian dan filter tanda, sudah diurutkan (dipakai juga oleh export CSV). */
export function tableRows() {
  const { a, b } = pair();
  const per = state.data.periode;
  const c = cols(per[a].label, per[b].label);
  const q = state.q.trim().toLowerCase();
  let rows = scopeMetrics().filter((m) => m.aA > 0 || m.aB > 0);
  if (q) rows = rows.filter((m) => `${m.k.k} ${m.k.n}`.toLowerCase().includes(q));
  if (state.flag) rows = rows.filter((m) => m.flags.includes(state.flag));
  const col = c.find((x) => (x.id || x.key) === state.sortKc.key) || c[7];
  return { rows: sortBy(rows, col.key, state.sortKc.dir), c };
}

function renderChips() {
  const all = scopeMetrics();
  const count = (f) => all.filter((m) => m.flags.includes(f)).length;
  const btn = (f, label, n) => `<button data-f="${f}" aria-pressed="${state.flag === f}">${esc(label)}<small>${nf(n)}</small></button>`;
  $("chips").innerHTML = btn("", "Semua kantor", all.length) +
    Object.entries(FLAGS).map(([f, v]) => btn(f, v.label, count(f))).join("");
}

export function renderKantor() {
  renderChips();
  const { rows, c } = tableRows();
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const page = Math.min(state.page, pages - 1);
  const head = c.map((x) => {
    const id = x.id || x.key, on = id === state.sortKc.key;
    return `<th class="${x.l ? "l" : ""}" data-k="${esc(id)}" tabindex="0" scope="col" ${on ? `aria-sort="${state.sortKc.dir === "asc" ? "ascending" : "descending"}"` : ""}>${esc(x.label)}</th>`;
  }).join("");
  const body = rows.slice(page * PER_PAGE, (page + 1) * PER_PAGE)
    .map((m) => `<tr data-k="${esc(m.k.k)}" tabindex="0">${c.map((x) => `<td class="${x.l ? "l" : ""}">${x.fmt(m)}</td>`).join("")}</tr>`).join("");
  $("tb-kc").innerHTML = `<thead><tr>${head}</tr></thead><tbody>${body || `<tr><td class="l" colspan="${c.length}">Tidak ada kantor yang cocok.</td></tr>`}</tbody>`;
  $("pager").innerHTML = `<span class="sm">${nf(rows.length)} kantor, halaman ${page + 1} dari ${pages}</span>` +
    `<button class="nb" data-p="${page - 1}" ${page === 0 ? "disabled" : ""}>Sebelumnya</button>` +
    `<button class="nb" data-p="${page + 1}" ${page >= pages - 1 ? "disabled" : ""}>Berikutnya</button>`;
}

export function initKantor() {
  $("q").addEventListener("input", (e) => update({ q: e.target.value }));
  $("chips").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) update({ flag: b.dataset.f });
  });
  $("pager").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-p]");
    if (b) update({ page: Number(b.dataset.p) });
  });
  const act = (e) => {
    const th = e.target.closest("th[data-k]");
    if (th) {
      const k = th.dataset.k, same = state.sortKc.key === k;
      return update({ sortKc: { key: k, dir: same && state.sortKc.dir === "desc" ? "asc" : "desc" } });
    }
    const tr = e.target.closest("tbody tr[data-k]");
    if (tr) openKantor(tr.dataset.k);
  };
  $("tb-kc").addEventListener("click", act);
  $("tb-kc").addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(e); }
  });
}

export function syncSearch() {
  if ($("q").value !== state.q) $("q").value = state.q;
}
