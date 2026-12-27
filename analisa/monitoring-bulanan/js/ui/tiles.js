// Empat kartu pastel untuk bulan acuan: nilai, perubahan tahunan, perubahan bulanan, dan puncak.
import { state } from "../state.js";
import { metrik, perBulan, labelBulan, bagi, acuanEfektif } from "../calc.js";
import { short, full, growth, signed, esc } from "../fmt.js";
import { icon, PASTEL } from "./icons.js";

const $ = (id) => document.getElementById(id);

function build() {
  const m = metrik(), v = perBulan(), a = acuanEfektif(v), s = m.satuan;
  const sel = (x) => (x == null ? "tidak ada pembanding" : short(x, s));
  const ch = (now, then, ket) => {
    const g = then == null || now == null ? null : bagi(now - then, Math.abs(then));
    if (g == null) return { text: `Tidak ada pembanding ${ket}`, bad: false };
    const naik = now - then >= 0;
    return { text: `${growth(g)} (${signed(now - then, (x) => short(x, s))}) dari ${ket}`, bad: m.buruk ? naik && now !== then : !naik };
  };
  const yoy = a >= 12 ? v[a - 12] : null;
  const sama = m.sumber === "piutang" && a !== state.acuan ? ` (data terakhir; ${labelBulan(state.acuan)} tidak tersedia)` : "";
  const awalTahun = state.data.bulan[a].endsWith("-01");
  const mom = a > 0 && v[a - 1] != null && !(m.jenis === "kum" && state.mode === "kum" && awalTahun) ? v[a - 1] : null;
  const puncak = v.reduce((b, x, i) => (x != null && (v[b] == null || x > v[b]) ? i : b), 0);
  return [
    { c: "ungu", ic: "users", lb: `${m.nama} ${labelBulan(a)}${sama}`, v: v[a], t: short(v[a], s), ch: { text: m.ket, bad: false, plain: true } },
    { c: "biru", ic: "grow", lb: "Dibandingkan bulan yang sama tahun lalu", v: yoy, t: sel(yoy), ch: yoy == null ? { text: "Data tahun sebelumnya tidak tersedia", bad: false } : ch(v[a], yoy, labelBulan(a - 12)) },
    { c: "hijau", ic: "act", lb: "Dibandingkan bulan sebelumnya", v: mom, t: sel(mom), ch: mom == null ? { text: "Awal tahun kumulatif: tidak ada pembanding bulan sebelumnya", bad: false } : ch(v[a], mom, labelBulan(a - 1)) },
    { c: "oranye", ic: "clip", lb: "Nilai tertinggi dalam data", v: v[puncak], t: short(v[puncak], s), ch: { text: `Pada ${labelBulan(puncak)}`, bad: false, plain: true } },
  ];
}

export function renderTiles() {
  const el = $("tiles"), s = metrik().satuan;
  el.removeAttribute("aria-busy");
  el.innerHTML = build().map((d, i) => {
    const p = PASTEL[d.c];
    return `<div class="tile" style="--a:${p.aksen};--t:${p.latar};--n:${i}"><div class="ico">${icon(d.ic)}</div>` +
      `<p class="lb">${esc(d.lb)}</p><span class="num" title="${d.v == null ? "" : esc(full(d.v, s))}">${esc(d.t)}</span>` +
      `<span class="ch${d.ch.bad ? " dn" : ""}${d.ch.plain ? " pl" : ""}">${esc(d.ch.text)}</span></div>`;
  }).join("");
}
