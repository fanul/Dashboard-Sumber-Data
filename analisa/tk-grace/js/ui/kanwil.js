// Tabel ringkasan per kanwil: filter baris, rentang kolom rasio, urutkan, klik baris untuk memfilter halaman.
import { byKanwil, compare, series, sortBy } from "../calc.js";
import { nf, pct, pp, growth, tone, goodTone, esc } from "../fmt.js";
import { state, update, pair, baseRows } from "../state.js";

const $ = (id) => document.getElementById(id);

/** Pilihan "Tampilkan" pada tabel kanwil. `nas` adalah ringkasan nasional untuk pembanding. */
export const KW_SHOW = {
  "": { label: "Semua kanwil", ok: () => true },
  buruk: { label: "Rasio memburuk", ok: (w) => w.dpp > 0 },
  baik: { label: "Rasio membaik", ok: (w) => w.dpp <= 0 },
  bayar: { label: "TK membayar turun", ok: (w) => w.dp < 0 },
  atas: { label: "Rasio di atas nasional", ok: (w, nas) => w.rB > nas.rB },
  grace: { label: "Grace naik lebih cepat dari aktif", ok: (w) => (w.gg ?? 0) > (w.ga ?? 0) },
};

function spark(r) {
  const vals = r.map((v) => v ?? 0), max = Math.max(0.01, ...vals);
  const pts = vals.map((v, i) => [4 + i * 26, 22 - (v / max) * 18]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join("");
  return `<svg class="spark" width="60" height="26" viewBox="0 0 60 26" aria-hidden="true"><path d="${d}"/>${pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="2.5"/>`).join("")}</svg>`;
}

/** Kolom tabel kanwil sesuai perbandingan dan rentang rasio terpilih (dipakai juga oleh export CSV). */
export function kanwilCols() {
  const { a, b } = pair();
  const per = state.data.periode, yA = per[a].label, yB = per[b].label;
  const range = per.map((p, i) => ({ p, i })).filter(({ i }) => i >= state.kwFrom && i <= state.kwTo);
  return [
    { key: "nama", label: "Kanwil", l: 1, fmt: (w) => `<span class="nm kw">${esc(w.nama)}</span>`, raw: (w) => w.nama },
    { key: "n", label: "Kantor", fmt: (w) => nf(w.n), raw: (w) => w.n },
    { key: "aA", label: `TK aktif ${yA}`, fmt: (w) => nf(w.aA), raw: (w) => w.aA },
    { key: "aB", label: `TK aktif ${yB}`, fmt: (w) => nf(w.aB), raw: (w) => w.aB },
    { key: "ga", label: "Tumbuh aktif", fmt: (w) => `<span class="${goodTone(w.ga)}">${growth(w.ga)}</span>`, raw: (w) => w.ga },
    { key: "gp", label: "Tumbuh membayar", fmt: (w) => `<span class="${goodTone(w.gp)}">${growth(w.gp)}</span>`, raw: (w) => w.gp },
    { key: "gB", label: `TK grace ${yB}`, fmt: (w) => nf(w.gB), raw: (w) => w.gB },
    ...range.map(({ p, i }) => ({ key: (w) => w.r[i], id: `r${i}`, label: `Rasio ${p.label}`, fmt: (w) => pct(w.r[i]), raw: (w) => w.r[i] })),
    { key: "spark", label: "Tren rasio", sort: false, fmt: (w) => spark(w.r), raw: null },
    { key: "dpp", label: "Perubahan rasio", fmt: (w) => `<span class="pp ${tone(w.dpp)}">${pp(w.dpp)}</span>`, raw: (w) => w.dpp },
    { key: "share", label: "Porsi kenaikan grace", fmt: (w) => pct(w.share), raw: (w) => w.share },
  ];
}

/** Baris kanwil setelah filter "Tampilkan" dan urutan, serta baris nasional. */
export function kanwilRows() {
  const { a, b } = pair();
  const base = baseRows();
  const s = series(base), nas = compare(s, a, b);
  const tot = { nama: "Nasional", n: base.filter((k) => k.a[b] > 0).length, ...nas, s, share: 1, r: [0, 1, 2].map((i) => (s.a[i] ? s.g[i] / s.a[i] : null)) };
  const show = KW_SHOW[state.kwShow] || KW_SHOW[""];
  const all = byKanwil(base, state.data.kanwil, a, b);
  const c = kanwilCols();
  const col = c.find((x) => (x.id || x.key) === state.sortKw.key) || c.find((x) => x.key === "dpp");
  return { rows: sortBy(all.filter((w) => show.ok(w, nas)), col.key, state.sortKw.dir), all, tot, c };
}

export function renderKanwil() {
  const { rows, all, tot, c } = kanwilRows();
  const head = c.map((x) => {
    const id = x.id || x.key, sorted = id === state.sortKw.key;
    return `<th class="${x.l ? "l" : ""}" ${x.sort === false ? "" : `data-k="${esc(id)}" tabindex="0"`} ${sorted ? `aria-sort="${state.sortKw.dir === "asc" ? "ascending" : "descending"}"` : ""} scope="col">${esc(x.label)}</th>`;
  }).join("");
  const body = rows.map((w) => `<tr data-w="${w.kode}" tabindex="0" class="${state.kw === w.kode ? "on" : ""}">${c.map((x) => `<td class="${x.l ? "l" : ""}">${x.fmt(w)}</td>`).join("")}</tr>`).join("")
    || `<tr><td colspan="${c.length}"><div class="empty">Tidak ada kanwil yang cocok dengan filter "${esc(KW_SHOW[state.kwShow].label)}".</div></td></tr>`;
  $("tb-kw").innerHTML = `<thead><tr>${head}</tr></thead><tbody>${body}</tbody><tfoot><tr>${c.map((x) => `<td class="${x.l ? "l" : ""}">${x.fmt(tot)}</td>`).join("")}</tr></tfoot>`;
  const per = state.data.periode;
  const span = state.kwFrom === state.kwTo ? per[state.kwFrom].label : `${per[state.kwFrom].label} sampai ${per[state.kwTo].label}`;
  $("kw-hint").textContent = `Menampilkan ${nf(rows.length)} dari ${nf(all.length)} kanwil, rasio ${span}. ` +
    "Klik judul kolom untuk mengurutkan, klik baris untuk memfilter seluruh halaman. Baris nasional selalu memakai semua kanwil.";
}

export function initKanwil() {
  const tb = $("tb-kw");
  const sort = (th) => {
    const k = th.dataset.k, same = state.sortKw.key === k;
    update({ sortKw: { key: k, dir: same && state.sortKw.dir === "desc" ? "asc" : "desc" } });
  };
  const pick = (tr) => {
    const w = Number(tr.dataset.w);
    if (w) update({ kw: state.kw === w ? 0 : w });
  };
  tb.addEventListener("click", (e) => {
    const th = e.target.closest("th[data-k]");
    if (th) return sort(th);
    const tr = e.target.closest("tbody tr[data-w]");
    if (tr) pick(tr);
  });
  tb.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const th = e.target.closest("th[data-k]"), tr = e.target.closest("tbody tr[data-w]");
    if (th || tr) e.preventDefault();
    if (th) sort(th);
    else if (tr) pick(tr);
  });
}
