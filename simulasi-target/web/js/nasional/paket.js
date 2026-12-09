// Panel komposisi paket program (JKK ⊇ JHT ⊇ JP) yang interaktif: pilihan orang atau persen, jalur tahun bertumpuk
// (realisasi dan proyeksi) yang bisa diklik, batang paket, lingkaran bersarang, dan rasio cakupan antarprogram.
import { state } from "../core/state.js";
import { val, full, nf, pct, esc } from "../core/fmt.js";
import { PASTEL } from "../ui/icons.js";
import { clayDefs } from "../ui/clay.js";
import { bindTips } from "../ui/tip.js";

const $ = (id) => document.getElementById(id);
const PARTS = [
  { k: "lengkap_jp", lb: "JKK, JKM, JHT, dan JP", pd: "Paket lengkap", c: "hijau" },
  { k: "jht_tanpa_jp", lb: "JKK, JKM, dan JHT (tanpa JP)", pd: "Tanpa JP", c: "biru" },
  { k: "jkk_jkm_saja", lb: "JKK dan JKM saja", pd: "JKK dan JKM", c: "ungu" },
];
const ui = { sel: null, mode: "orang", fokus: null };

function peta(key, proj) {
  const i = state.data.indikator.find((x) => x.key === key);
  const m = new Map(i.riwayat.tahun.map((yr, k) => [yr, { v: i.riwayat.nilai[k], proj: false }]));
  if (proj) i.proyeksi.tahun.forEach((yr, k) => m.has(yr) || m.set(yr, { v: i.proyeksi.nilai[k], proj: true }));
  return m;
}

/** Komposisi per tahun: realisasi LPP, proyeksi dipangkas bersarang, dan tahun simulasi dari payload (sudah direkonsiliasi). */
function seri() {
  const [a, b, c] = ["tk_jkk", "tk_jht", "tk_jp"].map((k) => peta(k, true)), th = state.data.tahun_target, out = [];
  for (const [yr, x] of a) {
    if (!b.has(yr) || !c.has(yr)) continue;
    const jkk = x.v, jht = Math.min(b.get(yr).v, jkk), jp = Math.min(c.get(yr).v, jht);
    const p = yr === th && state.data.paket?.lengkap_jp != null ? state.data.paket
      : { lengkap_jp: jp, jht_tanpa_jp: jht - jp, jkk_jkm_saja: jkk - jht };
    const tot = PARTS.reduce((t, q) => t + p[q.k], 0);
    out.push({ yr, proj: x.proj || b.get(yr).proj || c.get(yr).proj, p, tot, jkk: tot, jht: p.lengkap_jp + p.jht_tanpa_jp, jp: p.lengkap_jp });
  }
  return out.sort((m, n) => m.yr - n.yr);
}

const isi = (q) => (ui.fokus && ui.fokus !== q.k ? ' style="opacity:.32"' : "");
const angka = (v, tot) => (ui.mode === "persen" ? pct(v / tot, 1) : val(v, "orang"));

function jalur(s) {
  const W = 560, H = 170, L = 8, B = 24, T = 10, w = (W - L * 2) / s.length;
  const max = Math.max(...s.map((d) => d.tot));
  const cols = s.map((d, k) => {
    let y0 = H - B;
    const segs = PARTS.map((q) => {
      const h = ((ui.mode === "persen" ? d.p[q.k] / d.tot : d.p[q.k] / max) * (H - B - T));
      y0 -= h;
      return `<rect x="${L + k * w + 4}" y="${y0}" width="${w - 8}" height="${Math.max(h - 1.5, 0)}" rx="5" fill="url(#pkV-${q.c})"${isi(q)}/>`;
    }).join("");
    const on = d.yr === ui.sel;
    return `<g class="hit" tabindex="0" data-tip="y:${d.yr}"><rect class="bg" x="${L + k * w + 1}" y="0" width="${w - 2}" height="${H - 4}" rx="10"/>` +
      `<g filter="url(#pksh)" opacity="${d.proj ? 0.72 : 1}">${segs}</g>` +
      (on ? `<rect x="${L + k * w + 1}" y="1" width="${w - 2}" height="${H - 6}" rx="10" fill="none" stroke="var(--ink)" stroke-width="2"/>` : "") +
      `<text x="${L + k * w + w / 2}" y="${H - 6}" text-anchor="middle"${on ? ' class="lbl"' : ""}>${String(d.yr).slice(2)}${d.proj ? "*" : ""}</text></g>`;
  }).join("");
  return `<div class="chart pk-strip"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Komposisi paket per tahun">${clayDefs("pk")}${cols}</svg></div>`;
}

function lingkaran(d) {
  const S = 220, r0 = 100, cx = S / 2, by = S - 8;
  const rs = [["jkk", "ungu", "JKK"], ["jht", "biru", "JHT"], ["jp", "hijau", "JP"]].map(([k, c, lb], n) =>
    ({ k, c, lb, q: PARTS[2 - n], r: r0 * Math.sqrt(d[k] / d.jkk) }));
  const ring = rs.map((x) => `<g class="hit" tabindex="0" data-tip="p:${x.q.k}"${isi(x.q)}>` +
    `<circle cx="${cx}" cy="${by - x.r}" r="${x.r}" fill="url(#pnR-${x.c})" filter="url(#pnsh)"/></g>`).join("");
  const ty = [by - 2 * rs[0].r + 20, by - 2 * rs[1].r + 13, by - rs[2].r + 5];
  const lab = rs.map((x, n) => `<text x="${cx}" y="${ty[n]}" text-anchor="middle" class="val nk-halo"${n === 1 ? ' style="font-size:11px"' : ""}>` +
    `${x.lb} ${pct(d[x.k] / d.jkk, 0)}</text>`).join("");
  return `<div class="chart pk-nest"><svg viewBox="0 0 ${S} ${S}" role="img" aria-label="Lingkaran bersarang JKK, JHT, JP">${clayDefs("pn")}${ring}` +
    `<g pointer-events="none">${lab}</g></svg></div>`;
}

function rasio(d, prev) {
  const r = [["JHT dari JKK", "jht", "jkk"], ["JP dari JHT", "jp", "jht"], ["JP dari JKK", "jp", "jkk"]];
  return `<div class="kvs pk-ratio">${r.map(([lb, a, b]) => {
    const v = d[a] / d[b], dv = prev ? v - prev[a] / prev[b] : null;
    const tone = dv == null ? "flat" : dv >= 0 ? "down" : "up";
    return `<div><small>${lb}</small><b>${pct(v, 1)}</b>${dv == null ? "" : `<span class="pp ${tone}">${dv >= 0 ? "+" : "−"}${nf(Math.abs(dv) * 100, 1)} pp</span>`}</div>`;
  }).join("")}</div>`;
}

function info(key, s) {
  if (key.startsWith("y:")) {
    const d = s.find((x) => x.yr === Number(key.slice(2)));
    return { title: `Komposisi ${d.yr}${d.proj ? " (proyeksi)" : " (realisasi)"}`, wide: true,
      rows: [...PARTS.map((q) => ({ color: PASTEL[q.c].aksen, label: q.lb, value: `${full(d.p[q.k], "orang")} · ${pct(d.p[q.k] / d.tot, 1)}` })),
        { label: "JHT dari JKK", value: pct(d.jht / d.jkk, 1) }, { label: "JP dari JHT", value: pct(d.jp / d.jht, 1) }],
      note: "Klik untuk melihat tahun ini di batang, lingkaran, dan rasio." };
  }
  const d = s.find((x) => x.yr === ui.sel), q = PARTS.find((x) => x.k === key.slice(2));
  return { title: q.lb, rows: [{ color: PASTEL[q.c].aksen, label: `${q.pd} ${d.yr}`, value: full(d.p[q.k], "orang") },
    { label: "Porsi dari TK JKK non-Jakon", value: pct(d.p[q.k] / d.tot, 2) }], note: "Klik untuk menyorot paket ini; klik lagi untuk melepas." };
}

export function renderPaket() {
  const s = seri();
  if (!s.length) { $("paket").innerHTML = `<p class="sm">Proyeksi program belum lengkap.</p>`; return; }
  if (!s.some((d) => d.yr === ui.sel)) ui.sel = state.data.tahun_target;
  if (!s.some((d) => d.yr === ui.sel)) ui.sel = s.at(-1).yr;
  const k = s.findIndex((d) => d.yr === ui.sel), d = s[k], prev = s[k - 1];
  const bar = PARTS.map((q) => `<i class="seg hit" tabindex="0" data-tip="p:${q.k}" style="--bc:${PASTEL[q.c].aksen};flex:${d.p[q.k]};border-radius:8px"${isi(q)}>` +
    `${angka(d.p[q.k], d.tot)}</i>`).join("");
  const btn = (m, lb) => `<button class="nb" data-mode="${m}" aria-pressed="${ui.mode === m}">${lb}</button>`;
  $("paket").innerHTML = `<div class="rg pk-ctl" role="group" aria-label="Satuan komposisi">${btn("orang", "Orang")}${btn("persen", "Persen")}` +
    `<span class="sm">Tahun ${d.yr}${d.proj ? " (proyeksi)" : ""}${prev ? `, dibanding ${prev.yr}` : ""}</span></div>` +
    jalur(s) + `<div class="pk-bar">${bar}</div>` +
    `<div class="pk-grid">${lingkaran(d)}${rasio(d, prev)}</div><div class="kvs pk-parts">` +
    PARTS.map((q) => `<div${isi(q)}><small>${esc(q.lb)}</small><b>${angka(d.p[q.k], d.tot)}</b></div>`).join("") + `</div>` +
    `<p class="sm">Batang di atas: komposisi tiap tahun (* proyeksi teknikal); klik tahun untuk memilih. Lingkaran bersarang berukuran sebanding luas: ` +
    `TK JKK non-Jakon memuat JHT, dan JHT memuat JP. ${d.yr === state.data.tahun_target ? "Tahun simulasi memakai proyeksi yang sudah direkonsiliasi." : ""}` +
    (state.data.rekonsiliasi.length ? ` Rekonsiliasi: ${esc(state.data.rekonsiliasi.join("; "))}.` : "") + `</p>`;
  bindTips($("paket"), (key) => info(key, s), (key) => {
    if (key.startsWith("y:")) ui.sel = Number(key.slice(2));
    else ui.fokus = ui.fokus === key.slice(2) ? null : key.slice(2);
    renderPaket();
  });
}

export function initPaket() {
  $("paket").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-mode]");
    if (b) { ui.mode = b.dataset.mode; renderPaket(); }
  });
}
