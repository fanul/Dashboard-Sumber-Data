// Kartu per indikator: proyeksi teknikal tahun target, target ICK, dan gap. Klik kartu untuk memilih indikator.
import { state, update } from "../core/state.js";
import { val, full, esc, growth, pct } from "../core/fmt.js";
import { icon, PASTEL, WARNA, IKON } from "../ui/icons.js";
import { openDialog } from "../ui/detail.js";

const $ = (id) => document.getElementById(id);

function tile(i, n) {
  const p = PASTEL[WARNA[i.key]], g = i.gap, th = state.data.tahun_target;
  const last = i.riwayat.nilai.at(-1);
  const ch = g.target == null
    ? { t: "Belum ada target nasional", bad: false }
    : { t: `Gap ${val(g.gap_teknikal, i.satuan)} ke target ${val(g.target, i.satuan)}`, bad: g.gap_teknikal > 0 };
  return `<div class="tile${i.key === state.ind ? " on" : ""}" style="--a:${p.aksen};--t:${p.latar};--n:${n}" data-k="${i.key}">` +
    `<div class="ico">${icon(IKON[i.key])}</div><p class="lb">${esc(i.nama)} ${th} (teknikal)</p>` +
    `<button class="num" aria-haspopup="dialog" title="${esc(full(g.teknikal, i.satuan))}">${esc(val(g.teknikal, i.satuan))}</button>` +
    `<span class="ch${ch.bad ? " dn" : ""}">${esc(ch.t)}</span>` +
    `<span class="sm2">${growth(g.teknikal / last - 1)} dari ${i.riwayat.tahun.at(-1)}</span></div>`;
}

function totalTile() {
  const t = state.data.total, p = PASTEL[WARNA.total];
  return `<div class="tile" style="--a:${p.aksen};--t:${p.latar};--n:5" data-k="total"><div class="ico">${icon(IKON.total)}</div>` +
    `<p class="lb">${esc(t.nama)} ${state.data.tahun_target} (teknikal)</p><button class="num" aria-haspopup="dialog" title="${esc(full(t.teknikal, "orang"))}">${esc(val(t.teknikal, "orang"))}</button>` +
    (t.target == null ? `<span class="ch">Belum ada target nasional</span>` :
      `<span class="ch${t.gap_teknikal > 0 ? " dn" : ""}">Gap ${esc(val(t.gap_teknikal, "orang"))} ke target ${esc(val(t.target, "orang"))}</span>`) +
    `<span class="sm2">JKK non-Jakon + Jakon</span></div>`;
}

/** Rincian TK aktif total: komponen non-Jakon dan Jakon, segmen target ICK, dan tautan ke pembagian kantor. */
function totalDialog() {
  const t = state.data.total, th = state.data.tahun_target, o = "orang";
  const komp = ["tk_jkk", "jakon"].map((k) => state.data.indikator.find((x) => x.key === k)).filter(Boolean);
  const baris = (nama, tek, tgt) => `<tr><td class="l">${esc(nama)}</td><td>${esc(val(tek, o))}</td><td>${tgt == null ? "-" : esc(val(tgt, o))}</td>` +
    `<td>${tgt == null ? "-" : esc(val(tgt - tek, o))}</td><td>${tgt == null ? "-" : pct(tek / tgt)}</td></tr>`;
  const seg = komp.flatMap((i) => Object.entries(i.ick?.rincian || {}));
  openDialog({
    icon: IKON.total, accent: PASTEL[WARNA.total], title: `${t.nama} ${th}`, subtitle: "TK aktif JKK non-Jakon + TK aktif Jasa Konstruksi",
    html: `<div class="big">${esc(full(t.target ?? t.teknikal, o))}</div><p class="unit">${t.target == null ? "Proyeksi teknikal" : `Target ${th}`}</p>` +
      `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">Komponen</th><th>Proyeksi teknikal</th><th>Target</th><th>Gap</th><th>Proyeksi / target</th></tr></thead>` +
      `<tbody>${komp.map((i) => baris(`${i.nama} (model ${i.proyeksi.model})`, i.gap.teknikal, i.gap.target)).join("")}</tbody>` +
      `<tfoot>${baris("Total", t.teknikal, t.target)}</tfoot></table></div>` +
      (seg.length ? `<h4>Target per segmen</h4><div class="kvs">${seg.map(([k, v]) => `<div><small>${esc(k)}</small><b>${esc(val(v, o))}</b><small>${pct(v / t.target)}</small></div>`).join("")}</div>` : "") +
      `<p>${esc(t.dasar)}</p><p>Total ini dibagi ke kantor cabang di <a href="breakdown.html">halaman Breakdown</a>: bagian non-Jakon lewat proyeksi dan uji per kantor, ` +
      `bagian Jakon menurut porsi potensi Jakon kabupaten/kota. Klik kartu komponen untuk rincian proyeksi masing-masing.</p>`,
  });
}

export function renderTiles() {
  const el = $("tiles");
  el.removeAttribute("aria-busy");
  el.innerHTML = totalTile() + state.data.indikator.map(tile).join("");
}

export function initTiles() {
  $("tiles").addEventListener("click", (e) => {
    const t = e.target.closest(".tile");
    if (!t || !t.dataset.k) return;
    if (t.dataset.k === "total") return totalDialog();
    const i = state.data.indikator.find((x) => x.key === t.dataset.k);
    if (!e.target.closest(".num")) return update({ ind: i.key });
    const g = i.gap, pr = i.proyeksi;
    const kv = pr.tahun.map((y, j) => `<div><small>${y} teknikal</small><b>${esc(val(pr.nilai[j], i.satuan))}</b></div>`).join("") +
      `<div><small>Target ${state.data.tahun_target}</small><b>${esc(val(g.target, i.satuan))}</b></div>`;
    const need = g.target == null ? "" : `<p>Untuk mencapai target, realisasi ${i.riwayat.tahun.at(-1)} harus tumbuh ` +
      `${growth(g.target / i.riwayat.nilai.at(-1) - 1)} dalam ${state.data.tahun_target - i.riwayat.tahun.at(-1)} tahun; ` +
      `proyeksi teknikal hanya ${growth(g.teknikal / i.riwayat.nilai.at(-1) - 1)}. Proyeksi mencapai ${pct(g.teknikal / g.target)} dari target.</p>`;
    openDialog({
      icon: IKON[i.key], accent: PASTEL[WARNA[i.key]], title: `${i.nama} ${state.data.tahun_target}`,
      subtitle: `Model terpilih: ${pr.model}`,
      html: `<div class="big">${esc(full(g.teknikal, i.satuan))}</div><p class="unit">Proyeksi teknikal, rentang 80% ` +
        `${esc(val(pr.bawah.at(-1), i.satuan))} sampai ${esc(val(pr.atas.at(-1), i.satuan))}</p><div class="kvs">${kv}</div>${need}` +
        `<p class="sm">${esc(i.ick.dasar || "")}</p>`,
    });
  });
}
