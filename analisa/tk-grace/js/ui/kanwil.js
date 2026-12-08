// Tabel ringkasan per kanwil: bisa diurutkan, klik baris untuk memfilter halaman.
import { byKanwil, compare, series, sortBy } from "../calc.js";
import { nf, pct, pp, growth, tone, goodTone, esc } from "../fmt.js";
import { state, update, pair, baseRows } from "../state.js";

const $ = (id) => document.getElementById(id);

function spark(r) {
  const vals = r.map((v) => v ?? 0), max = Math.max(0.01, ...vals);
  const pts = vals.map((v, i) => [4 + i * 26, 22 - (v / max) * 18]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join("");
  return `<svg class="spark" width="60" height="26" viewBox="0 0 60 26" aria-hidden="true"><path d="${d}"/>${pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="2.5"/>`).join("")}</svg>`;
}

function cols(yA, yB, per) {
  return [
    { key: "nama", label: "Kanwil", l: 1, fmt: (w) => `<span class="nm kw">${esc(w.nama)}</span>` },
    { key: "n", label: "Kantor", fmt: (w) => nf(w.n) },
    { key: "aA", label: `TK aktif ${yA}`, fmt: (w) => nf(w.aA) },
    { key: "aB", label: `TK aktif ${yB}`, fmt: (w) => nf(w.aB) },
    { key: "ga", label: "Tumbuh aktif", fmt: (w) => `<span class="${goodTone(w.ga)}">${growth(w.ga)}</span>` },
    { key: "gp", label: "Tumbuh membayar", fmt: (w) => `<span class="${goodTone(w.gp)}">${growth(w.gp)}</span>` },
    { key: "gB", label: `TK grace ${yB}`, fmt: (w) => nf(w.gB) },
    ...per.map((p, i) => ({ key: (w) => w.r[i], id: `r${i}`, label: `Rasio ${p.label}`, fmt: (w) => pct(w.r[i]) })),
    { key: "spark", label: "Tren rasio", sort: false, fmt: (w) => spark(w.r) },
    { key: "dpp", label: `Perubahan rasio`, fmt: (w) => `<span class="pp ${tone(w.dpp)}">${pp(w.dpp)}</span>` },
    { key: "share", label: "Porsi kenaikan grace", fmt: (w) => pct(w.share) },
  ];
}

export function renderKanwil() {
  const { a, b } = pair();
  const per = state.data.periode;
  const base = baseRows();
  const list = byKanwil(base, state.data.kanwil, a, b);
  const c = cols(per[a].label, per[b].label, per);
  const col = c.find((x) => (x.id || x.key) === state.sortKw.key) || c[0];
  const rows = sortBy(list, col.key, state.sortKw.dir);
  const head = c.map((x) => {
    const id = x.id || x.key, sorted = id === state.sortKw.key;
    return `<th class="${x.l ? "l" : ""}" ${x.sort === false ? "" : `data-k="${esc(id)}" tabindex="0"`} ${sorted ? `aria-sort="${state.sortKw.dir === "asc" ? "ascending" : "descending"}"` : ""} scope="col">${esc(x.label)}</th>`;
  }).join("");
  const body = rows.map((w) => `<tr data-w="${w.kode}" tabindex="0" class="${state.kw === w.kode ? "on" : ""}">${c.map((x) => `<td class="${x.l ? "l" : ""}">${x.fmt(w)}</td>`).join("")}</tr>`).join("");
  const s = series(base), t = compare(s, a, b);
  const tot = { nama: "Nasional", n: base.filter((k) => k.a[b] > 0).length, ...t, s, share: 1, r: [0, 1, 2].map((i) => (s.a[i] ? s.g[i] / s.a[i] : null)) };
  $("tb-kw").innerHTML = `<thead><tr>${head}</tr></thead><tbody>${body}</tbody><tfoot><tr>${c.map((x) => `<td class="${x.l ? "l" : ""}">${x.fmt(tot)}</td>`).join("")}</tr></tfoot>`;
}

export function initKanwil() {
  const tb = $("tb-kw");
  const sort = (th) => {
    const k = th.dataset.k, same = state.sortKw.key === k;
    update({ sortKw: { key: k, dir: same && state.sortKw.dir === "desc" ? "asc" : "desc" } });
  };
  const pick = (tr) => {
    const w = Number(tr.dataset.w);
    update({ kw: state.kw === w ? 0 : w });
  };
  tb.addEventListener("click", (e) => {
    const th = e.target.closest("th[data-k]");
    if (th) return sort(th);
    const tr = e.target.closest("tbody tr");
    if (tr) pick(tr);
  });
  tb.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const th = e.target.closest("th[data-k]"), tr = e.target.closest("tbody tr");
    if (th || tr) e.preventDefault();
    if (th) sort(th);
    else if (tr) pick(tr);
  });
}
