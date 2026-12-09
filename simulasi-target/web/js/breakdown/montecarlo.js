// Panel Simulasi Monte Carlo: sebaran proyeksi nasional terhadap target, lalu rentang target dan peluang tercapai
// per kanwil. Angka dari /api/monte-carlo (simtarget/services/monte_carlo.py), dihitung dengan pilihan yang sama.
import { state } from "../core/state.js";
import { val, full, pct, nf, esc } from "../core/fmt.js";
import { PASTEL } from "../ui/icons.js";
import { bindTips } from "../ui/tip.js";
import { langkaHtml } from "./montecarlo-langka.js";

const $ = (id) => document.getElementById(id);
const unit = () => (state.data.indikator === "iuran" ? "rupiah" : "orang");
const C = { bawah: PASTEL.ungu.aksen, atas: PASTEL.hijau.aksen, target: PASTEL.pink.aksen };

/** Ringkasan Monte Carlo satu kantor, atau undefined bila simulasi belum selesai. */
export const mcKantor = (kode) => state.mc?.kantor?.find((r) => r.kode === kode);

const nada = (p) => (p >= 0.5 ? "down" : p >= 0.25 ? "flat" : "up");
export const peluangHtml = (p) => (p == null ? "-" : `<span class="pp ${nada(p)}">${pct(p, 0)}</span>`);

function histogram(n, s) {
  const W = 900, H = 210, L = 20, B = 170, max = Math.max(...n.histogram), lo = n.tepi[0], hi = n.tepi.at(-1);
  const x = (v) => L + ((v - lo) / (hi - lo)) * (W - 2 * L), bw = (W - 2 * L) / n.histogram.length;
  const bars = n.histogram.map((c, i) => {
    const h = (c / max) * (B - 30), tengah = (n.tepi[i] + n.tepi[i + 1]) / 2;
    return `<g class="hit" tabindex="0" data-tip="${i}"><rect class="mark" x="${x(n.tepi[i]) + 1}" y="${B - h}" width="${bw - 2}" height="${h}" rx="4" ` +
      `fill="${tengah >= n.target ? C.atas : C.bawah}"/></g>`;
  }).join("");
  const xt = Math.min(Math.max(x(n.target), L), W - L);
  const tanda = [["P10", n.p10], ["P50", n.p50], ["P90", n.p90]].map(([t, v]) =>
    `<text class="lbl" x="${x(v)}" y="${B + 18}" text-anchor="middle">${t} ${esc(val(v, s))}</text>`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sebaran proyeksi nasional">${bars}` +
    `<path d="M${xt} 12V${B}" stroke="${C.target}" stroke-width="3" stroke-dasharray="6 5"/>` +
    `<text class="val" x="${xt + (xt > W - 200 ? -8 : 8)}" y="24" text-anchor="${xt > W - 200 ? "end" : "start"}" fill="${C.target}">Target ${esc(val(n.target, s))}</text>${tanda}</svg>`;
}

function tabel(rows, s) {
  const urut = [...rows].sort((a, b) => a.peluang - b.peluang);
  const resmi = Object.fromEntries(state.data.kanwil.map((w) => [w.kanwil, w.target]));
  return `<div class="scroll"><table class="tbl"><thead><tr><th class="l">Kanwil</th><th>Target resmi</th>` +
    `<th title="Target bila proyeksi nasional dan forecast kantor meleset sesuai deviasi-error uji mundurnya">Rentang target P10 sampai P90</th>` +
    `<th title="Hasil tanpa usaha tambahan: proyeksi nasional acak x porsi forecast acak">Hasil alami P50</th><th>Peluang tercapai</th><th title="Peluang tercapai bila tahun bencana dan durian runtuh ikut diundi">Peluang dengan kejadian langka</th></tr></thead><tbody>` +
    urut.map((r) => `<tr><td class="l">${esc(r.kanwil)}</td><td title="${esc(full(resmi[r.kanwil], s))}"><b>${val(resmi[r.kanwil], s)}</b></td>` +
      `<td>${val(r.target_p10, s)} sampai ${val(r.target_p90, s)}</td><td>${val(r.alami_p50, s)}</td><td>${peluangHtml(r.peluang)}</td><td>${peluangHtml(r.peluang_langka)}</td></tr>`).join("") +
    `</tbody></table></div>`;
}

export function renderMc() {
  const m = state.mc, s = unit();
  if (!m) return void ($("mc").innerHTML = `<p class="sub">Menghitung ${nf(2000)} putaran simulasi…</p>`);
  if (m.gagal) return void ($("mc").innerHTML = `<p class="sub">Simulasi gagal dihitung.</p>`);
  const n = m.nasional;
  $("mc").innerHTML = `<p class="sub">${nf(m.putaran)} putaran acak. Setiap putaran mengacak proyeksi nasional (simpangan baku ` +
    `${pct(m.sd_nasional, 1)} dari rentang 80% model ${esc(m.model_nasional)}) dan forecast setiap kantor (simpangan baku dari MAPE uji mundurnya). ` +
    `Hasil alami adalah capaian bila tren berjalan tanpa usaha tambahan; peluang tercapai adalah bagian putaran yang hasil alaminya ` +
    `menyentuh target resmi.</p>` +
    `<p>Nasional: peluang target ${esc(val(n.target, s))} tercapai dengan tren saja <b>${pct(n.peluang, 1)}</b>. ` +
    `Separuh putaran berakhir di bawah ${esc(val(n.p50, s))}.</p>` +
    `<span class="legend"><span><i style="background:${C.bawah}"></i>Di bawah target</span><span><i style="background:${C.atas}"></i>Menyentuh target</span>` +
    `<span><i style="background:${C.target}"></i>Target nasional</span></span><div class="chart svgc" id="mc-hist">${histogram(n, s)}</div>` +
    `<h4>Per kanwil, peluang terendah di atas</h4>${tabel(m.kanwil, s)}` + langkaHtml(m, s) +
    `<p class="sm">Deviasi-error antarkantor dianggap saling bebas; seed ${m.seed} supaya hasilnya sama setiap dibuka. Peluang per kantor ada di kolom tabel kantor.</p>`;
  bindTips($("mc-hist"), (k) => {
    const i = Number(k);
    return { title: `${val(n.tepi[i], s)} sampai ${val(n.tepi[i + 1], s)}`, rows: [{ label: "Putaran", value: nf(n.histogram[i]) },
      { label: "Bagian", value: pct(n.histogram[i] / m.putaran, 1) }] };
  });
}
