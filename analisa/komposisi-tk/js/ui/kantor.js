// Tabel komposisi per kantor cabang: saring, urutkan, halaman 25 baris, klik baris untuk detail kantor.
import { ringkas, sortBy } from "../calc.js";
import { nf, esc } from "../fmt.js";
import { state, update, scopeRows, kanwilName } from "../state.js";
import { komposisiCols, th, satuanNote } from "./cols.js";
import { openKantor } from "./detail.js";

const $ = (id) => document.getElementById(id);
const PER_PAGE = 25;

/** Kolom dan baris kantor setelah pencarian, sudah diurutkan (dipakai juga oleh export CSV). */
export function tableRows() {
  const c = [
    { id: "nama", label: "Kantor", l: 1, key: (m) => m.k.n, fmt: (m) => `<span class="code">${esc(m.k.k)}</span><span class="nm">${esc(m.k.n)}</span>`, raw: (m) => m.k.n },
    { id: "kw", label: "Kanwil", l: 1, key: (m) => kanwilName(m.k.w), fmt: (m) => esc(kanwilName(m.k.w)), raw: (m) => kanwilName(m.k.w) },
    { id: "kl", label: "Kelas", l: 1, key: (m) => m.k.kl, fmt: (m) => esc(m.k.kl || "-"), raw: (m) => m.k.kl },
    ...komposisiCols(),
  ];
  const q = state.q.trim().toLowerCase();
  let rows = scopeRows().map((k) => ({ k, r: ringkas(k.v[state.per]), r0: ringkas(k.v[state.banding]) })).filter((m) => m.r.jkk > 0 || m.r0.jkk > 0);
  const all = rows.length;
  if (q) rows = rows.filter((m) => `${m.k.k} ${m.k.n}`.toLowerCase().includes(q));
  const col = c.find((x) => x.id === state.sortKc.key) || c[3];
  return { c, rows: sortBy(rows, col.key, state.sortKc.dir), all };
}

export function renderKantor() {
  const { c, rows, all } = tableRows();
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE)), page = Math.min(state.page, pages - 1);
  const body = rows.slice(page * PER_PAGE, (page + 1) * PER_PAGE)
    .map((m) => `<tr data-k="${esc(m.k.k)}" tabindex="0">${c.map((x) => `<td class="${x.l ? "l" : ""}">${x.fmt(m)}</td>`).join("")}</tr>`).join("");
  $("tb-kc").innerHTML = `<thead><tr>${c.map((x) => th(x, state.sortKc)).join("")}</tr></thead>` +
    `<tbody>${body || `<tr><td class="l" colspan="${c.length}">Tidak ada kantor yang cocok.</td></tr>`}</tbody>`;
  $("kc-hint").textContent = `Menampilkan ${nf(rows.length)} dari ${nf(all)} kantor${state.q ? ` yang cocok dengan "${state.q}"` : ""}. ` +
    `${satuanNote()} Klik judul kolom untuk mengurutkan, klik baris untuk detail kantor.`;
  $("pager").innerHTML = `<span class="sm">${nf(rows.length)} kantor, halaman ${page + 1} dari ${pages}</span>` +
    `<button class="nb" data-p="${page - 1}" ${page === 0 ? "disabled" : ""}>Sebelumnya</button>` +
    `<button class="nb" data-p="${page + 1}" ${page >= pages - 1 ? "disabled" : ""}>Berikutnya</button>`;
}

export function initKantor() {
  $("q").addEventListener("input", (e) => update({ q: e.target.value }));
  $("pager").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-p]");
    if (b) update({ page: Number(b.dataset.p) });
  });
  const act = (e) => {
    const h = e.target.closest("th[data-k]");
    if (h) {
      const k = h.dataset.k, same = state.sortKc.key === k;
      return update({ sortKc: { key: k, dir: same && state.sortKc.dir === "desc" ? "asc" : "desc" } });
    }
    const tr = e.target.closest("tbody tr[data-k]");
    if (tr) openKantor(tr.dataset.k);
  };
  $("tb-kc").addEventListener("click", act);
  $("tb-kc").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(e); } });
}

export function syncSearch() {
  if ($("q").value !== state.q) $("q").value = state.q;
}
