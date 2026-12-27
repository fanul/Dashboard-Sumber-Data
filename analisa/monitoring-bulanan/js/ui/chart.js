// Grafik garis per bulan: satu garis per tahun, sumbu x Januari sampai Desember.
import { state, update } from "../state.js";
import { metrik, perBulan, perTahun, warnaTahun, semuaTahun } from "../calc.js";
import { dropEvents } from "../analisa.js";
import { BLN, axis, lab, full, nf, esc } from "../fmt.js";
import { showTip, hideTip } from "./tip.js";

const $ = (id) => document.getElementById(id);
const W = 900, H = 380, ML = 66, MR = 46, MT = 18, MB = 36;
const X = (i) => ML + (i * (W - ML - MR)) / 11;
let model = null, hover = -1;

/** Kotak penanda drop event pada tiap garis tahun (hanya TK aktif). */
function kotak(ys, Y, drops) {
  return ys.filter((t) => drops.has(t.y)).map((t) => {
    const e = drops.get(t.y), x = X(e.i), y = Y(t.v[e.i]);
    return `<g class="dr"><rect x="${(x - 12).toFixed(1)}" y="${(y - 12).toFixed(1)}" width="24" height="24" rx="5" />` +
      `<text x="${x.toFixed(1)}" y="${(y + 26).toFixed(1)}">−${nf(Math.abs(e.pct) * 100, 1)}%</text></g>`;
  }).join("");
}

function nice(max) {
  if (max <= 0) return { top: 1, step: 0.25 };
  const raw = max / 4, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  return { top: Math.ceil(max / step) * step, step };
}

function lines(ys, Y, satuan) {
  return ys.map((t) => {
    const pts = t.v.map((x, i) => (x == null ? null : [X(i), Y(x)]));
    const d = pts.map((p, i) => (p ? `${i && pts[i - 1] ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}` : "")).join("");
    const ult = t.y === semuaTahun().at(-1);
    const c = warnaTahun(t.y);
    const dots = pts.map((p) => (p ? `<circle class="dt${ult ? " ult" : ""}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${ult ? 4 : 2.6}" style="fill:${c}"/>` : "")).join("");
    const nil = ult ? t.v.map((x, i) => (x == null ? "" : `<text class="vl" x="${X(i).toFixed(1)}" y="${(Y(x) - 10).toFixed(1)}">${lab(x, satuan)}</text>`)).join("") : "";
    return `<path class="ln${ult ? " ult" : ""}" d="${d}" style="stroke:${c}"/>${dots}${nil}`;
  }).join("");
}

function endLabels(ys, Y) {
  const pos = ys.map((t) => {
    const i = t.v.findLastIndex((x) => x != null);
    return i < 0 ? null : { y: t.y, px: X(i) + 7, py: Y(t.v[i]) };
  }).filter(Boolean).sort((a, b) => a.py - b.py);
  let prev = -99;
  return pos.map((p) => {
    const py = Math.max(p.py, prev + 12);
    prev = py;
    return `<text class="yl" x="${p.px.toFixed(1)}" y="${(py + 4).toFixed(1)}" style="fill:${warnaTahun(p.y)}">${p.y}</text>`;
  }).join("");
}

export function renderChart() {
  const m = metrik(), ys = perTahun(perBulan()).filter((t) => state.tahun.has(t.y));
  const max = Math.max(0, ...ys.flatMap((t) => t.v.filter((x) => x != null)));
  const { top, step } = nice(max), Y = (v) => MT + (1 - v / top) * (H - MT - MB);
  const drops = m.kode.startsWith("tk_aktif_") ? dropEvents(perTahun(perBulan())) : new Map();
  model = { ys, m, Y, drops };
  let g = "";
  for (let v = 0; v <= top + step / 2; v += step) {
    g += `<line class="gr" x1="${ML}" x2="${W - MR}" y1="${Y(v)}" y2="${Y(v)}"/><text class="al" x="${ML - 8}" y="${Y(v) + 4}">${axis(v, m.satuan)}</text>`;
  }
  g += BLN.map((b, i) => `<text class="ax" x="${X(i)}" y="${H - 12}">${b}</text>`).join("");
  $("grafik").innerHTML = ys.length
    ? `<svg viewBox="0 0 ${W} ${H}" role="img" tabindex="0" aria-label="Grafik garis ${esc(m.nama)} per bulan, satu garis per tahun. Gunakan panah kiri dan kanan untuk memilih bulan.">` +
      `${g}${lines(ys, Y, m.satuan)}${kotak(ys, Y, drops)}${endLabels(ys, Y)}<g id="ov"></g></svg>`
    : '<div class="empty">Pilih sedikitnya satu tahun.</div>';
  $("grafik-sub").textContent = `${m.nama}${m.jenis === "kum" && state.mode === "bln" ? " per bulan" : ""}, ${ys.length} dari ${semuaTahun().length} tahun. Arahkan kursor ke grafik untuk membandingkan seluruh tahun pada bulan yang sama.${drops.size ? " Kotak menandai bulan dengan penurunan terdalam pada setiap tahun dibandingkan bulan yang sama pada tahun sebelumnya (hanya jika terjadi penurunan)." : ""}`;
  overlay();
}

function overlay() {
  const ov = $("ov");
  if (!ov || !model) return;
  if (hover < 0) { ov.innerHTML = ""; return hideTip(); }
  const { ys, Y } = model;
  ov.innerHTML = `<line class="gd" x1="${X(hover)}" x2="${X(hover)}" y1="${MT}" y2="${H - MB}"/>` +
    ys.filter((t) => t.v[hover] != null).map((t) => `<circle class="pt" cx="${X(hover)}" cy="${Y(t.v[hover])}" r="4.5" style="fill:${warnaTahun(t.y)}"/>`).join("");
}

function tip(i, x, y) {
  const { ys, m, drops } = model;
  const rows = ys.filter((t) => t.v[i] != null).sort((a, b) => b.v[i] - a.v[i])
    .map((t) => ({ color: warnaTahun(t.y), label: drops.get(t.y)?.i === i ? `${t.y} ▼ drop` : String(t.y), value: full(t.v[i], m.satuan) }));
  showTip(x, y, { title: BLN[i], rows, note: (m.satuan === "rupiah" ? "Angka rupiah penuh." : "Angka orang penuh.") + (drops.size ? " ▼ drop = penurunan terdalam pada tahun tersebut dibandingkan tahun sebelumnya." : "") });
}

export function initChart() {
  const box = $("grafik");
  const at = (e) => {
    const r = box.querySelector("svg").getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    return Math.min(11, Math.max(0, Math.round(((px - ML) / (W - ML - MR)) * 11)));
  };
  box.addEventListener("pointermove", (e) => {
    if (!box.querySelector("svg") || !model) return;
    hover = at(e); overlay(); tip(hover, e.clientX, e.clientY);
  });
  box.addEventListener("pointerleave", () => { hover = -1; overlay(); });
  box.addEventListener("keydown", (e) => {
    if (!model || !["ArrowLeft", "ArrowRight", "Escape"].includes(e.key)) return;
    e.preventDefault();
    const dir = e.key === "ArrowRight" ? 1 : -1;
    hover = e.key === "Escape" ? -1 : Math.min(11, Math.max(0, (hover < 0 ? (dir > 0 ? -1 : 12) : hover) + dir));
    overlay();
    const r = box.querySelector("svg").getBoundingClientRect();
    if (hover >= 0) tip(hover, r.left + (X(hover) / W) * r.width, r.top + 40);
  });
  box.addEventListener("focusout", () => { hover = -1; overlay(); });
}

/** Tombol tahun: sekaligus legenda warna garis. */
export function renderChips() {
  const ys = semuaTahun(), last = ys.at(-1);
  $("tahun").innerHTML = ys.map((y) => `<button class="nb chip" data-y="${y}" aria-pressed="${state.tahun.has(y)}"><i style="background:${warnaTahun(y)}"></i>${y}</button>`).join("") +
    `<button class="nb" data-set="all">Semua tahun</button><button class="nb" data-set="5">5 tahun terakhir</button><button class="nb" data-set="1">Hanya ${last}</button>`;
}

export function initChips() {
  $("tahun").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const ys = semuaTahun(), t = new Set(state.tahun);
    if (b.dataset.y) { const y = Number(b.dataset.y); t.has(y) ? t.delete(y) : t.add(y); }
    else if (b.dataset.set === "all") ys.forEach((y) => t.add(y));
    else { t.clear(); ys.slice(b.dataset.set === "5" ? -5 : -1).forEach((y) => t.add(y)); }
    update({ tahun: t });
  });
}
