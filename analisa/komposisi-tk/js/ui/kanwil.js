// Tabel komposisi per kanwil: urutkan, klik baris untuk memfilter seluruh halaman, baris nasional di bawah.
import { perKanwil, ringkas, total, sortBy } from "../calc.js";
import { nf, esc } from "../fmt.js";
import { state, update, baseRows } from "../state.js";
import { komposisiCols, th, satuanNote } from "./cols.js";

const $ = (id) => document.getElementById(id);

/** Kolom, baris kanwil terurut, dan baris nasional (dipakai juga oleh export CSV). */
export function kanwilRows() {
  const base = baseRows(), p = state.per, q = state.banding;
  const all = perKanwil(base, state.data.kanwil, p, q);
  const t = total(base, state.data.periode.length);
  const nas = { nama: "Nasional", n: all.reduce((a, w) => a + w.n, 0), r: ringkas(t[p]), r0: ringkas(t[q]) };
  const c = [{ id: "nama", label: "Kanwil", l: 1, key: (w) => w.nama, fmt: (w) => `<span class="nm kw">${esc(w.nama)}</span>`, raw: (w) => w.nama },
    { id: "n", label: "Kantor", key: (w) => w.n, fmt: (w) => nf(w.n), raw: (w) => w.n }, ...komposisiCols()];
  const col = c.find((x) => x.id === state.sortKw.key) || c[2];
  return { c, rows: sortBy(all, col.key, state.sortKw.dir), nas };
}

export function renderKanwil() {
  const { c, rows, nas } = kanwilRows();
  const body = rows.map((w) => `<tr data-w="${w.kode}" tabindex="0" class="${state.kw === w.kode ? "on" : ""}">` +
    c.map((x) => `<td class="${x.l ? "l" : ""}">${x.fmt(w)}</td>`).join("") + `</tr>`).join("");
  $("tb-kw").innerHTML = `<thead><tr>${c.map((x) => th(x, state.sortKw)).join("")}</tr></thead><tbody>${body}</tbody>` +
    `<tfoot><tr>${c.map((x) => `<td class="${x.l ? "l" : ""}">${x.fmt(nas)}</td>`).join("")}</tr></tfoot>`;
  $("kw-hint").textContent = `Menampilkan ${nf(rows.length)} kanwil. ${satuanNote()} Klik judul kolom untuk mengurutkan, ` +
    "klik baris untuk memfilter seluruh halaman.";
}

export function initKanwil() {
  const tb = $("tb-kw");
  const act = (e) => {
    const h = e.target.closest("th[data-k]");
    if (h) {
      const k = h.dataset.k, same = state.sortKw.key === k;
      return update({ sortKw: { key: k, dir: same && state.sortKw.dir === "desc" ? "asc" : "desc" } });
    }
    const tr = e.target.closest("tbody tr[data-w]");
    if (tr) { const w = Number(tr.dataset.w); update({ kw: state.kw === w ? 0 : w }); }
  };
  tb.addEventListener("click", act);
  tb.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(e); } });
}
