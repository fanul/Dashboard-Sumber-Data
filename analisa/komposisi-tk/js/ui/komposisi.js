// Tiga grafik batang bertumpuk bergaya clay per tahun: komposisi per segmen, per paket program, dan per skala usaha.
import { PROG, PAKET, WARNA_SEG, WARNA_PAKET, WARNA_SKALA, NETRAL, bagi } from "../calc.js";
import { nf, tiny, pct, esc } from "../fmt.js";
import { state, scopeSeries } from "../state.js";
import { bindTips } from "./tip.js";
import { openDialog } from "./detail.js";
import { PASTEL } from "./icons.js";

const $ = (id) => document.getElementById(id);

/** Definisi tiga grafik: nama bagian, warna, dan nilai per ringkasan tahunan. */
function defs() {
  const p = state.prog, d = state.data;
  return {
    seg: { judul: `Komposisi ${PROG[p].label} per segmen`, nama: d.segmen.map((s) => s.nama), warna: WARNA_SEG,
      nilai: (r) => r.seg(p), sub: p === "jp" ? "JP hanya untuk Penerima Upah, jadi seluruhnya PU." : "Bagian TK aktif dari pemberi kerja (PU), pekerja mandiri (BPU), dan pekerja migran (PMI)." },
    paket: { judul: "Komposisi paket program", nama: PAKET, warna: WARNA_PAKET, nilai: (r) => r.paket,
      sub: "Dihitung bersarang dari TK aktif JKK, JHT, dan JP: lengkap = JP, JKK+JKM+JHT = JHT − JP, hanya JKK+JKM = JKK − JHT." },
    skala: { judul: `Komposisi ${PROG[p].label} per skala usaha`, nama: d.skala.map((s) => s.nama), warna: WARNA_SKALA,
      nilai: (r) => r.skala(p), sub: "Skala usaha pemberi kerja; BPU dan PMI tidak punya pemberi kerja sehingga masuk kelompok pertama." },
  };
}

function chart(id, def, s) {
  const per = state.data.periode, tot = s.map((r) => def.nilai(r).reduce((a, b) => a + b, 0)), max = Math.max(1, ...tot);
  const n = def.nama.length;
  const cols = per.map((p, i) => {
    const v = def.nilai(s[i]), h = (tot[i] / max) * 100;
    const segs = v.map((x, j) => ({ x, j })).filter(({ x }) => x > 0).reverse();
    const html = segs.map(({ x, j }, k) => {
      const pos = segs.length === 1 ? "solo" : k === 0 ? "t" : k === segs.length - 1 ? "b" : "m";
      return `<i class="seg ${pos}" style="flex:${x};--bc:${def.warna[j]}${def.warna[j] === NETRAL ? ";color:var(--ink);text-shadow:none" : ""}">${x / max > 0.08 ? pct(x / tot[i], 0) : ""}</i>`;
    }).join("");
    const off = i === state.per ? "" : " off";
    return `<button class="col${off}" data-tip="${id}:${i}" aria-label="${p.label}: ${nf(tot[i])} orang">` +
      `<span class="bt">${tiny(tot[i])}</span><span class="stack" style="height:calc(${h}% - 34px)">${html}</span><span class="yl">${p.label}</span></button>`;
  }).join("");
  $(id).innerHTML = `<div class="stk" style="--n:${per.length}">${cols}</div>`;
  $(`lg-${id}`).innerHTML = def.nama.map((nm, j) => `<span><i style="background:${def.warna[j]}"></i>${esc(nm)}</span>`).join("") +
    `<span class="sm">Batang pudar: tahun selain posisi terpilih</span>`;
  $(`${id}-sub`).textContent = def.sub;
  $(`${id}-h`).textContent = def.judul;
  return n;
}

let cache = null;

export function renderKomposisi() {
  const s = scopeSeries(), d = defs();
  cache = { s, d };
  for (const id of ["seg", "paket", "skala"]) {
    chart(id, d[id], s);
    bindTips($(id), info, pick);
  }
}

function info(key) {
  const [id, i] = key.split(":"), def = cache.d[id], r = cache.s[Number(i)], v = def.nilai(r), t = v.reduce((a, b) => a + b, 0);
  return { title: `Desember ${state.data.periode[i].label}`,
    rows: [...v.map((x, j) => ({ color: def.warna[j], label: def.nama[j], value: `${nf(x)} (${pct(bagi(x, t))})` })), { label: "Jumlah", value: nf(t) }],
    note: "Klik untuk tabel semua tahun" };
}

function pick(key) {
  const [id] = key.split(":"), def = cache.d[id], per = state.data.periode;
  const head = per.map((p) => `<th>${p.label}</th>`).join("");
  const rows = def.nama.map((nm, j) => `<tr><td class="l"><i class="dotk" style="background:${def.warna[j]}"></i>${esc(nm)}</td>` +
    cache.s.map((r) => { const v = def.nilai(r), t = v.reduce((a, b) => a + b, 0); return `<td>${nf(v[j])}<br><span class="sm">${pct(bagi(v[j], t))}</span></td>`; }).join("") + `</tr>`).join("");
  const tot = `<tr class="tot"><td class="l">Jumlah</td>${cache.s.map((r) => `<td>${nf(def.nilai(r).reduce((a, b) => a + b, 0))}</td>`).join("")}</tr>`;
  openDialog({ icon: "pct", accent: PASTEL.ungu, title: def.judul, subtitle: state.kw || state.kl ? "Sesuai filter halaman" : "Seluruh kantor",
    html: `<div class="scroll"><table><thead><tr><th class="l">Bagian</th>${head}</tr></thead><tbody>${rows}${tot}</tbody></table></div><p>${esc(def.sub)}</p>` });
}
