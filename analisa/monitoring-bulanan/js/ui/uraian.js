// Temuan utama dan tabel uraian per segmen, kanwil, skala usaha (atau kolektibilitas untuk piutang).
import { state } from "../state.js";
import { metrik, labelBulan } from "../calc.js";
import { dimensi, uraikan } from "../analisa.js";
import { temuan, namaScope } from "./temuan.js";
import { temuanAnggota } from "./temuan-kanwil.js";
import { short, full, growth, nf, esc } from "../fmt.js";
import { icon, PASTEL } from "./icons.js";

const $ = (id) => document.getElementById(id);
const pc = (v) => (v == null ? "-" : `${nf(v * 100, 1)}%`);
const pp = (v) => (v == null ? "-" : `${v >= 0 ? "+" : "−"}${nf(Math.abs(v) * 100, 1)}`);

function spark(v, ai) {
  const x = v.slice(Math.max(0, ai - 35), ai + 1), ok = x.filter((a) => a != null);
  if (ok.length < 2) return "";
  const lo = Math.min(...ok), hi = Math.max(...ok), W = 110, H = 28;
  const pts = x.map((a, i) => (a == null ? null : [(i / (x.length - 1)) * W, H - 3 - ((a - lo) / (hi - lo || 1)) * (H - 6)]));
  const d = pts.map((p, i) => (p ? `${i && pts[i - 1] ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}` : "")).join("");
  const e = pts.findLast(Boolean);
  return `<svg class="spark" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${d}"/><circle cx="${e[0]}" cy="${e[1]}" r="3"/></svg>`;
}

function sel(dim, id) {
  const v = state[dim.key];
  return dim.key === "kol" ? v === id : v === id;
}

function tabel(u) {
  const m = metrik(), s = m.satuan, { dim, rows, ai, lalu } = u, churn = rows.some((r) => r.churn != null);
  const head = `<tr><th class="l">${esc(dim.judul[0].toUpperCase() + dim.judul.slice(1))}</th><th>${labelBulan(ai)}</th><th>Porsi</th>` +
    `<th>${lalu == null ? "Dibandingkan tahun sebelumnya" : `Dibandingkan ${labelBulan(lalu)}`}</th><th>Sumbangan ke pertumbuhan total (poin persentase)</th>${churn ? "<th>TK keluar / TK aktif</th>" : ""}<th>Tren 36 bulan</th></tr>`;
  const body = rows.map((r) => `<tr${sel(dim, r.id) ? ' class="on"' : ""}><td class="l">${esc(r.nama)}</td>` +
    `<td title="${r.nilai == null ? "" : esc(full(r.nilai, s))}">${esc(short(r.nilai, s))}</td><td>${pc(r.porsi)}</td>` +
    `<td class="${r.tumbuh == null ? "" : (r.tumbuh >= 0) === !m.buruk ? "down" : "up"}">${r.tumbuh == null ? "-" : growth(r.tumbuh)}</td><td>${pp(r.sumbangan)}</td>` +
    `${churn ? `<td>${pc(r.churn)}</td>` : ""}<td>${spark(r.v, ai)}</td></tr>`).join("");
  return `<div class="scroll"><table class="tbl"><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
}

export function renderUraian() {
  const items = temuan(), us = dimensi().map(uraikan), m = metrik();
  const nas = items.map((t, i) => { const p = PASTEL[t.c];
    return `<div class="card" style="--a:${p.aksen};--t:${p.latar};--n:${i}"><div class="ico">${icon("grow", 18)}</div><h4>${esc(t.j)}</h4><p>${esc(t.t)}</p></div>`; }).join("");
  const ang = temuanAnggota(), nm = namaScope(), kws = ang.kartu.map((k, i) => { const p = Object.values(PASTEL)[i % 6];
    return `<div class="card kc" style="--a:${p.aksen};--t:${p.latar};--n:${i}"><h4>${esc(k.nama)}</h4>` +
      `${k.tag.length ? `<div class="tags">${k.tag.map((x) => `<span>${esc(x)}</span>`).join("")}</div>` : ""}<ul>${k.baris.map((b) => `<li>${esc(b)}</li>`).join("")}</ul></div>`; }).join("");
  $("tm-h").textContent = `Analisis ${nm}`;
  $("temuan").innerHTML = `<div class="cards">${nas}</div>${ang.kartu.length ? `<h4 class="th">Rincian per ${esc(ang.judul)}${nm === "Nasional" ? "" : ` dalam ${esc(nm)}`}</h4><div class="cards kw">${kws}</div>` : ""}`;
  $("uraian").innerHTML = us.map((u) => `<section class="clay panel"><div class="ph"><h3>Rincian per ${esc(u.dim.judul)}</h3><span class="sm">${esc(m.nama)}, ${labelBulan(u.ai)}</span></div>` +
    `<p class="sm" style="margin:-4px 0 0">Filter ${esc(u.dim.judul)} tidak diterapkan pada tabel ini agar seluruh anggota ditampilkan; filter lainnya tetap berlaku. Sumbangan adalah perubahan nilai anggota dalam setahun dibagi total tahun sebelumnya, dinyatakan dalam poin persentase; jumlah sumbangan seluruh anggota sama dengan pertumbuhan total. ` +
    `${m.buruk ? "Warna merah menunjukkan peningkatan yang tidak diharapkan." : "Warna hijau menunjukkan peningkatan."}</p>${tabel(u)}</section>`).join("");
}
