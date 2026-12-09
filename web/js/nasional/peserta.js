// Panel peserta masuk dan keluar (TK JKK, JHT, JP): batang peserta baru dan keluar per tahun dengan laju keluar,
// proyeksi komponen dibanding model terpilih pada uji mundur yang sama, kebutuhan peserta baru untuk target, dan per
// segmen. Angka dari payload /api/nasional indikator[].peserta (services/peserta.py, stats/komponen.py).
import { val, nf, pct, esc } from "../core/fmt.js";
import { PASTEL } from "../ui/icons.js";
import { clayDefs } from "../ui/clay.js";
import { ind } from "./filters.js";

const $ = (id) => document.getElementById(id);

function batang(r) {
  const W = 760, H = 170, L = 10, B = 24, T = 24, n = r.tahun.length, w = (W - 2 * L) / n;
  const max = Math.max(...r.baru, ...r.keluar), h = (v) => (v / max) * (H - B - T);
  const kol = r.tahun.map((yr, k) => {
    const x = L + k * w, bw = (w - 26) / 2;
    return `<g filter="url(#psh)"><rect x="${x + 8}" y="${H - B - h(r.baru[k])}" width="${bw}" height="${h(r.baru[k])}" rx="6" fill="url(#pV-hijau)"/>` +
      `<rect x="${x + 12 + bw}" y="${H - B - h(r.keluar[k])}" width="${bw}" height="${h(r.keluar[k])}" rx="6" fill="url(#pV-pink)"/></g>` +
      `<text x="${x + w / 2}" y="${H - 8}" text-anchor="middle">${yr}</text>` +
      `<text x="${x + w / 2}" y="${T - 6}" text-anchor="middle" style="fill:${PASTEL.pink.aksen};font-weight:800">keluar ${pct(r.laju[k], 1)}</text>`;
  }).join("");
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Peserta baru dan keluar per tahun">${clayDefs("p")}${kol}</svg></div>`;
}

export function renderPeserta() {
  const i = ind(), p = i.peserta, box = $("peserta"), sec = $("peserta-p");
  if (!box) return;
  sec.hidden = !p;
  if (!p) return;
  const r = p.riwayat, s = i.satuan, th = p.tahun, akhir = r.tahun.at(-1), m = p.model || {};
  const perlu = p.perlu, ket = $("peserta-sub");
  ket.textContent = `Peserta baru = aktif Desember − aktif Desember tahun lalu + peserta keluar selama tahun itu. Laju keluar = keluar ÷ (aktif + keluar): ` +
    `dari semua yang pernah aktif di tahun itu, berapa yang keluar. Sumber: data kantor (jumlah semua kantor, TK non-Jakon), ${r.tahun[0] - 1} sampai ${akhir}.`;
  const kartu = [
    [`Proyeksi komponen ${th}`, val(p.proyeksi.aktif, s), `(aktif ${akhir} + baru ${val(p.proyeksi.baru, s)}) × (1 − ${pct(p.proyeksi.laju, 1)})`],
    [`Model terpilih (${esc(m.model || "")})`, val(m.proyeksi, s), m.mape != null ? `backtest yang sama: ${pct(m.mape, 1)} lawan komponen ${pct(p.uji.mape, 1)}` : ""],
    ["Backtest komponen", pct(p.uji.mape, 1), `${p.uji.n} pasang (${p.uji.pasang.map(([a, b]) => `${a}→${b}`).join(", ")}); naive ${pct(p.uji.mape_naive, 1)}`],
  ];
  if (perlu?.baru_perlu != null) {
    kartu.push([`Peserta baru perlu per tahun`, val(perlu.baru_perlu, s), `${nf(perlu.kali_baru_kini, 2)} kali ${akhir} (${val(r.baru.at(-1), s)}); tertinggi ${val(p.baru_tertinggi, s)}`],
      ["Tuas retensi", `+${val(perlu.tuas_1poin, s)}`, "tambahan aktif bila laju keluar turun 1 poin"]);
  }
  const seg = p.segmen.length > 1 ? `<div class="scroll"><table class="tbl dtbl"><thead><tr><th>Segmen ${akhir}</th><th>Aktif</th><th>Baru</th><th>Keluar</th><th>Laju keluar</th></tr></thead><tbody>` +
    p.segmen.map((g) => `<tr><td>${g.kode}</td><td>${val(g.aktif, s)}</td><td>${val(g.baru, s)}</td><td>${val(g.keluar, s)}</td>` +
      `<td>${pct(g.laju, 1)}${g.laju_lalu != null ? ` <span class="sm">(${g.laju >= g.laju_lalu ? "naik" : "turun"} dari ${pct(g.laju_lalu, 1)})</span>` : ""}</td></tr>`).join("") + "</tbody></table></div>" : "";
  box.innerHTML = `<div class="legend"><span><i style="background:${PASTEL.hijau.aksen}"></i>Peserta baru</span><span><i style="background:${PASTEL.pink.aksen}"></i>Peserta keluar</span></div>` +
    batang(r) + `<div class="kvs pk-ratio">${kartu.map(([a, b, c]) => `<div><small>${a}</small><b>${b}</b><span class="sm">${c}</span></div>`).join("")}</div>` + seg;
}
