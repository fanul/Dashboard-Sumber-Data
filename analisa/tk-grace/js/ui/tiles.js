// Delapan kartu angka pastel untuk cakupan filter; angka bisa diklik untuk penjelasan.
import { MIN_TK, compare, series, byKanwil } from "../calc.js";
import { nf, short, pct, pp, growth, esc } from "../fmt.js";
import { state, pair, scopeRows, scopeMetrics } from "../state.js";
import { icon, PASTEL } from "./icons.js";
import { openDialog } from "./detail.js";

const $ = (id) => document.getElementById(id);
let defs = [];

const ch = (text, bad) => ({ text, bad });

function build() {
  const { a, b } = pair();
  const per = state.data.periode, yA = per[a].label, yB = per[b].label;
  const s = series(scopeRows()), m = compare(s, a, b);
  const ms = scopeMetrics().filter((x) => x.aA >= MIN_TK && x.aB >= MIN_TK);
  const worse = ms.filter((x) => x.dpp > 0).length;
  const share = m.da > 0 ? m.dg / m.da : null;
  const ups = scopeMetrics().filter((x) => x.dg > 0).sort((p, q) => q.dg - p.dg);
  const top15 = ups.slice(0, 15).reduce((t, x) => t + x.dg, 0);
  const conc = m.dg > 0 ? top15 / m.dg : null;
  const peak = state.kw
    ? ms.sort((p, q) => q.rB - p.rB)[0] && { nama: ms[0].k.n, r: ms[0].rB, jenis: "Kantor" }
    : (() => { const w = byKanwil(scopeRows(), state.data.kanwil, a, b).sort((p, q) => q.rB - p.rB)[0]; return w && { nama: w.nama, r: w.rB, jenis: "Kanwil" }; })();
  const per3 = (f) => per.map((p, i) => ({ k: p.label, v: f(i) }));
  return [
    { c: "ungu", ic: "users", lb: `TK aktif ${yB}`, v: short(m.aB), full: nf(m.aB), unit: "orang", ch: ch(`${growth(m.ga)} dari ${yA}`, m.ga < 0),
      kv: per3((i) => nf(s.a[i])), txt: "Jumlah TK BPU berstatus aktif, termasuk yang sedang dalam masa tenggang (grace)." },
    { c: "hijau", ic: "act", lb: `TK membayar ${yB}`, v: short(m.pB), full: nf(m.pB), unit: "orang", ch: ch(`${growth(m.gp)} dari ${yA}`, m.gp < 0),
      kv: per3((i) => nf(s.a[i] - s.g[i])), txt: "TK aktif dikurangi TK grace: peserta yang masa berlakunya belum habis." },
    { c: "oranye", ic: "clock", lb: `TK grace ${yB}`, v: short(m.gB), full: nf(m.gB), unit: "orang", ch: ch(`${growth(m.gg)} dari ${yA}`, m.gg > 0),
      kv: per3((i) => nf(s.g[i])), txt: "TK aktif yang masa berlakunya sudah lewat sebelum tanggal 1 bulan blth, tetapi statusnya masih aktif karena dalam masa tenggang." },
    { c: "pink", ic: "pct", lb: `Rasio grace ${yB}`, v: pct(m.rB), full: pct(m.rB, 2), unit: `${nf(m.gB)} grace dari ${nf(m.aB)} TK aktif`, ch: ch(`${pp(m.dpp)} dari ${pct(m.rA)}`, m.dpp > 0),
      kv: per3((i) => pct(s.a[i] ? s.g[i] / s.a[i] : null)), txt: "Porsi TK aktif yang berstatus grace. Turunnya rasio belum tentu membaik: TK grace yang tidak membayar sampai masa tenggang habis keluar dari status aktif." },
    { c: "kuning", ic: "grow", lb: "Tambahan TK aktif berupa grace", v: share == null ? "-" : pct(share, 0), full: share == null ? "TK aktif turun" : pct(share, 1),
      unit: m.da > 0 ? `${nf(m.dg)} dari ${nf(m.da)} tambahan TK aktif` : `TK aktif turun ${nf(Math.abs(m.da))}`, ch: ch(share == null ? "TK aktif tidak bertambah" : share > 0.5 ? "Lebih dari separuh tambahan belum membayar" : "Mayoritas tambahan membayar", share == null || share > 0.5),
      txt: `Dari perubahan TK aktif ${yA} ke ${yB}, berapa bagian yang berupa TK grace. Angka di atas 50% berarti pertumbuhan TK aktif sebagian besar belum diikuti pembayaran.` },
    { c: "biru", ic: "bld", lb: "Kantor dengan rasio memburuk", v: `${nf(worse)} dari ${nf(ms.length)}`, full: `${nf(worse)} kantor`, unit: `kantor dengan TK aktif minimal ${nf(MIN_TK)}`, ch: ch(`${pct(ms.length ? worse / ms.length : null, 0)} kantor rasionya naik`, worse > ms.length / 2),
      txt: `Kantor yang rasio grace ${yB} lebih tinggi daripada ${yA}. Kantor kecil tidak dihitung agar rasio tidak bising.` },
    { c: "cyan", ic: "clip", lb: `${peak ? peak.jenis : "Kanwil"} dengan rasio tertinggi`, v: peak ? pct(peak.r) : "-", full: peak ? pct(peak.r, 2) : "-", unit: peak ? peak.nama : "", ch: { text: peak ? peak.nama : "", bad: true },
      txt: state.kw ? `Kantor dengan rasio grace ${yB} tertinggi di kanwil terpilih (TK aktif minimal ${nf(MIN_TK)}).` : `Kanwil dengan rasio grace ${yB} tertinggi.` },
    { c: "violet", ic: "wal", lb: "Porsi 15 kantor teratas", v: conc == null ? "-" : pct(conc, 0), full: conc == null ? "-" : pct(conc, 1), unit: "dari kenaikan bersih TK grace", ch: ch(conc == null ? "TK grace tidak naik" : conc > 0.4 ? "Masalah terpusat di sedikit kantor" : "Kenaikan menyebar", conc != null && conc > 0.4),
      txt: "Jumlah tambahan TK grace dari 15 kantor dengan kenaikan terbesar dibagi kenaikan bersih TK grace di cakupan ini. Bisa lebih dari 100% kalau kantor lain justru turun." },
  ];
}

export function renderTiles() {
  defs = build();
  const el = $("tiles");
  el.removeAttribute("aria-busy");
  el.innerHTML = defs.map((d, i) => {
    const p = PASTEL[d.c];
    return `<div class="tile" style="--a:${p.aksen};--t:${p.latar};--n:${i}"><div class="ico">${icon(d.ic)}</div>` +
      `<p class="lb">${esc(d.lb)}</p><button class="num" data-t="${i}" aria-haspopup="dialog" title="${esc(d.full)}">${esc(d.v)}</button>` +
      `<span class="ch${d.ch.bad ? " dn" : ""}">${esc(d.ch.text)}</span></div>`;
  }).join("");
}

export function initTiles() {
  $("tiles").addEventListener("click", (e) => {
    const t = e.target.closest(".tile");
    if (!t) return;
    const d = defs[Number(t.querySelector(".num").dataset.t)];
    const kv = d.kv ? `<div class="kvs">${d.kv.map((x) => `<div><small>${esc(x.k)}</small><b>${esc(x.v)}</b></div>`).join("")}</div>` : "";
    openDialog({
      icon: d.ic, accent: PASTEL[d.c], title: d.lb, subtitle: state.kw || state.kl || !state.j0x ? "Sesuai filter halaman" : "Seluruh kantor",
      html: `<div class="big">${esc(d.full)}</div><p class="unit">${esc(d.unit)}</p>${kv}<p>${esc(d.txt)}</p>`,
    });
  });
}
