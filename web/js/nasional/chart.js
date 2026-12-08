// Grafik timeline bergaya grafik tahunan dasbor: batang clay per tahun (realisasi utuh, proyeksi berarsir dengan
// rentang 80%), penanda target ICK dan RKAT, dan satu label gap hanya di tahun simulasi (target ICK vs proyeksi).
import { state } from "../core/state.js";
import { val, full, esc } from "../core/fmt.js";
import { bindTips } from "../ui/tip.js";
import { PASTEL, WARNA } from "../ui/icons.js";
import { ind } from "./filters.js";
import { TGT, RKAT, targetPeta, compact, persen } from "./targets.js";

const $ = (id) => document.getElementById(id);
const H = 80;  // persen tinggi kolom untuk nilai tertinggi, sisanya ruang label
let cols = [];

function makroProj(i) {
  const h = state.data.makro.hasil?.[i.key];
  return state.lap === "makro" && h?.proyeksi ? h.proyeksi : null;
}

/** Satu baris data per tahun: nilai (realisasi atau proyeksi), rentang, target ICK dan RKAT. */
function baris(i) {
  const pr = i.proyeksi, mk = makroProj(i), tg = targetPeta(i, pr.tahun);
  const out = i.riwayat.tahun.map((yr, k) => ({ yr, v: i.riwayat.nilai[k], jenis: "Realisasi", src: i.riwayat.sumber[k] }));
  pr.tahun.forEach((yr, k) => {
    const m = mk ? mk.tahun.indexOf(yr) : -1, p = m >= 0 ? mk : pr, j = m >= 0 ? m : k;
    out.push({ yr, v: p.nilai[j], lo: p.bawah[j], hi: p.atas[j], proj: true,
      jenis: m >= 0 ? "Proyeksi makro" : `Proyeksi teknikal ${pr.model}` });
  });
  return out.map((r) => ({ ...r, ick: tg.ick.get(r.yr), rkat: tg.rkat.get(r.yr) }));
}

const pos = (v, top) => `${Math.max(0, (v / top) * H).toFixed(2)}%`;

function kolom(r, k, n, top, th, col, satuan, step) {
  const sim = r.yr === th, off = r.proj && !sim ? " off" : "";
  let extra = "";
  if (r.proj && r.lo != null) extra += `<span class="whisk" style="bottom:${pos(r.lo, top)};height:calc(${pos(r.hi, top)} - ${pos(r.lo, top)})"></span>`;
  if (r.rkat) extra += `<span class="tick rk" style="--tc:${RKAT};bottom:${pos(r.rkat.t, top)}"></span>`;
  if (r.ick) extra += `<span class="tick" style="--tc:${TGT};bottom:${pos(r.ick.t, top)}"></span>`;
  if (sim && r.ick) {
    const s = r.v - r.ick.t, lo = Math.min(r.v, r.ick.t), hi = Math.max(r.v, r.ick.t, r.hi ?? 0);
    extra += `<span class="gapln" style="--tc:${TGT};bottom:${pos(lo, top)};height:calc(${pos(Math.max(r.v, r.ick.t), top)} - ${pos(lo, top)})"></span>` +
      `<span class="gappill ${s < 0 ? "dn" : "up"}${k >= n - 2 ? " end" : ""}" style="bottom:${pos(hi, top)}">Gap ${esc(persen(r.v / r.ick.t - 1))}<small>${esc(compact(s, satuan))}</small></span>`;
  }
  const lab = k % step === 0 || sim ? r.yr : "";
  return `<button class="col${sim ? " on" : ""}${sim && r.ick ? " gp" : ""}${off}" data-tip="${k}" aria-label="${r.yr}: ${esc(r.jenis)} ${esc(full(r.v, satuan))}">` +
    `<span class="bt">${esc(val(r.v, satuan))}</span>` +
    `<span class="bar${r.proj ? " proj" : ""}" style="--bc:${col};height:${pos(r.v, top)}"></span>${extra}<span class="yl">${lab}</span></button>`;
}

export function renderChart() {
  const i = ind(), th = state.data.tahun_target, col = PASTEL[WARNA[i.key]].aksen;
  cols = baris(i);
  const top = Math.max(...cols.flatMap((r) => [r.v, r.hi ?? 0, r.ick?.t ?? 0, r.rkat?.t ?? 0]));
  const step = Math.ceil(cols.length / 16);
  $("chart").innerHTML = `<div class="bars tl" style="--n:${cols.length}">` +
    cols.map((r, k) => kolom(r, k, cols.length, top, th, col, i.satuan, step)).join("") + `</div>`;
  const lastY = i.riwayat.tahun.at(-1), adaRk = cols.some((r) => r.rkat), adaIck = cols.some((r) => r.ick);
  $("ch-title").textContent = `${i.nama}: riwayat, proyeksi, dan target`;
  $("ch-sub").textContent = `Batang utuh realisasi ${i.riwayat.tahun[0]} sampai ${lastY}; batang berarsir proyeksi ${i.proyeksi.model}` +
    ` dengan garis rentang 80% dari galat backtest. Garis melintang menandai target. Gap ditampilkan untuk ${th}: target ICK dibanding proyeksi.` +
    (state.lap === "makro" && !makroProj(i) ? " Proyeksi makro belum tersedia." : "");
  $("lg-chart").innerHTML = `<span><i style="background:${col}"></i>Realisasi</span>` +
    `<span><i style="background:repeating-linear-gradient(135deg,${col} 0 3px,var(--card) 3px 6px)"></i>Proyeksi</span>` +
    (adaIck ? `<span><i class="tk" style="background:${TGT}"></i>Target ICK</span>` : "") +
    (adaRk ? `<span><i class="tk" style="background:${RKAT}"></i>Target RKAT (LPP)</span>` : "");
  bindTips($("chart"), (k) => info(cols[Number(k)], i, col));
}

function info(r, i, col) {
  const rows = [{ color: col, label: r.jenis, value: val(r.v, i.satuan) }];
  if (r.proj && r.lo != null) rows.push({ label: "Rentang 80%", value: `${val(r.lo, i.satuan)} sampai ${val(r.hi, i.satuan)}` });
  for (const [g, c, nama] of [[r.ick, TGT, "ICK"], [r.rkat, RKAT, "RKAT"]]) {
    if (!g) continue;
    rows.push({ color: c, label: `Target ${nama}`, value: val(g.t, i.satuan) },
      { label: `Selisih ke ${nama}`, value: `${compact(r.v - g.t, i.satuan)} (${persen(r.v / g.t - 1)})` });
  }
  const src = [r.src, r.ick && `ICK: ${r.ick.src}`, r.rkat && `RKAT: ${r.rkat.src}`].filter(Boolean).join(". ");
  return { title: `${r.yr}`, rows, note: `${src}${src ? ". " : ""}${full(r.v, i.satuan)}` };
}
