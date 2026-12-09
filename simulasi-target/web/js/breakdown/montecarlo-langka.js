// Bagian panel Monte Carlo untuk kejadian di luar kebiasaan: durian runtuh (miring kanan) dan bencana (miring kiri).
// Angka dari mc.langka (simtarget/services/kejadian_langka.py): parameter dari laju tumbuh nasional, sebaran normal dan campuran.
import { val, pct, nf, esc } from "../core/fmt.js";
import { PASTEL } from "../ui/icons.js";

const C = { normal: PASTEL.ungu.aksen, campuran: PASTEL.oranye.aksen, target: PASTEL.pink.aksen };
const koma = (v, n = 2) => v.toFixed(n).replace(".", ",");

function bandingan(L, s, target) {
  const W = 900, H = 200, B = 160, n = L.normal, c = L.campuran, tepi = n.tepi, lo = tepi[0], hi = tepi.at(-1);
  const max = Math.max(...n.histogram, ...c.histogram), x = (v) => 20 + ((v - lo) / (hi - lo)) * (W - 40), bw = (W - 40) / n.histogram.length;
  const bar = (h, i, w, fill, extra) => `<rect x="${x(tepi[i]) + (extra ? 1 : bw * 0.1)}" y="${B - (h / max) * (B - 24)}" width="${bw * w}" height="${(h / max) * (B - 24)}" rx="4" fill="${fill}"${extra || ""}/>`;
  const xt = Math.min(Math.max(x(target), 20), W - 20);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sebaran proyeksi nasional: normal dan campuran kejadian langka">` +
    n.histogram.map((h, i) => bar(h, i, 0.8, C.normal, ' fill-opacity=".55"')).join("") +
    c.histogram.map((h, i) => `<rect x="${x(tepi[i]) + 1}" y="${B - (h / max) * (B - 24)}" width="${bw - 2}" height="${(h / max) * (B - 24)}" rx="4" fill="none" stroke="${C.campuran}" stroke-width="2.5"/>`).join("") +
    `<path d="M${xt} 12V${B}" stroke="${C.target}" stroke-width="3" stroke-dasharray="6 5"/><text class="val" x="${xt + (xt > W - 200 ? -8 : 8)}" y="22" text-anchor="${xt > W - 200 ? "end" : "start"}" fill="${C.target}">Target ${esc(val(target, s))}</text>` +
    [["P5", c.p5], ["P95", c.p95]].map(([t, v]) => `<text class="lbl" x="${x(v)}" y="${B + 18}" text-anchor="middle">${t} gabungan ${esc(val(v, s))}</text>`).join("") + `</svg>`;
}

export function langkaHtml(m, s) {
  const L = m.langka;
  if (!L) return "";
  const P = L.parameter, ev = (nama, e) => e.tahun.length ? e.tahun.map((t, i) => `<tr><td class="l">${nama}</td><td>${t}</td><td>${pct(e.laju[i], 1)}</td><td>${e.dampak[i] >= 0 ? "+" : "−"}${pct(Math.abs(e.dampak[i]), 1)}</td><td>${pct(e.peluang, 1)}</td></tr>`).join("") : `<tr><td class="l">${nama}</td><td colspan="4">tidak ada tahun yang menyimpang jauh</td></tr>`;
  const baris = (nama, x, w) => `<tr><td class="l"><span class="pp ${w}">${nama}</span></td><td><b>${pct(x.peluang, 1)}</b></td><td>${val(x.p5, s)}</td><td>${val(x.p50, s)}</td><td>${val(x.p95, s)}</td><td>${val(x.es5, s)}</td><td>${koma(x.miring)}</td></tr>`;
  return `<h4>Bila ada kejadian di luar kebiasaan</h4><p class="sub">Lonceng normal simetris dan ekornya tipis, jadi hampir tidak pernah memunculkan tahun seperti pandemi (bencana, ekor kiri) atau lonjakan sekali jalan (durian runtuh, ekor kanan). ` +
    `Untuk itu dipakai <b>campuran rezim dengan lompatan acak</b> (jump-diffusion ala Merton): tiap putaran adalah tahun biasa (lonceng seperti di atas), tahun bencana, atau tahun durian runtuh. ` +
    `Peluang dan besar dampak tidak dikarang: dibaca dari laju tumbuh nasional ${P.tahun_awal} sampai ${P.tahun_akhir}. Laju yang menyimpang lebih dari ${koma(P.ambang, 1)} simpangan robust dari median ${pct(P.median, 1)} dihitung sebagai kejadian.</p>` +
    `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Kejadian</th><th>Tahun</th><th>Laju tumbuh</th><th>Dampak pada tingkat nasional</th><th>Peluang per tahun</th></tr></thead><tbody>${ev("Bencana (kiri)", P.bencana)}${ev("Durian runtuh (kanan)", P.durian)}</tbody></table></div>` +
    `<span class="legend"><span><i style="background:${C.normal}"></i>Normal</span><span><i style="background:${C.campuran}"></i>Campuran kejadian langka</span><span><i style="background:${C.target}"></i>Target nasional</span></span>` +
    `<div class="chart svgc">${bandingan(L, s, m.nasional.target)}</div>` +
    `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Sebaran</th><th>Peluang tercapai</th><th>P5</th><th>P50</th><th>P95</th><th title="Rata-rata hasil di 5% putaran terburuk">Rata-rata 5% terburuk</th><th title="Kemiringan: positif = ekor kanan lebih panjang, negatif = ekor kiri">Kemiringan</th></tr></thead><tbody>` +
    `${baris("Normal", L.normal, "flat")}${baris("Campuran", L.campuran, "up")}</tbody></table></div>` +
    `<p class="sm">Dampak mengenai tingkat nasional sehingga semua kantor ikut bergeser; porsi antarkantor tetap dari simulasi normal. Kejadian tercatat hanya ${nf(P.bencana.tahun.length)} bencana dan ${nf(P.durian.tahun.length)} durian runtuh dalam ${nf(P.n_tahun)} tahun, jadi peluang dan besar dampaknya kasar. ` +
    `Skew-normal, skew-t, dan teori nilai ekstrem tidak dipakai karena butuh puluhan kejadian ekor.</p>`;
}
