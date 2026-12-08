// Bagian teks: temuan, catatan data, rekonsiliasi MIS, riwayat query, dan kebutuhan data.
import { nf, esc } from "../fmt.js";
import { state, kanwilName } from "../state.js";
import { icon, PASTEL } from "./icons.js";

const CARD = [["pink", "pct"], ["oranye", "clock"], ["kuning", "grow"], ["hijau", "act"], ["biru", "bld"], ["violet", "wal"], ["cyan", "clip"]];

const $ = (id) => document.getElementById(id);

export function renderNotes() {
  const d = state.data;
  $("temuan").innerHTML = d.temuan.map((t, i) => {
    const [c, ic] = CARD[i % CARD.length], p = PASTEL[c];
    return `<article class="card" style="--a:${p.aksen};--t:${p.latar};--n:${i}"><div class="ico">${icon(ic)}</div><h4>${esc(t.judul)}</h4><p>${esc(t.isi)}</p><span class="yk">Keyakinan: ${esc(t.yakin)}</span></article>`;
  }).join("");
  $("catatan").innerHTML = d.catatan.map((c) => `<li>${esc(c)}</li>`).join("");
  $("kebutuhan").innerHTML = d.kebutuhan.map((c) => `<li>${esc(c)}</li>`).join("");
  $("riwayat").innerHTML = d.riwayat.map((r) =>
    `<li><b>${esc(r.versi)}</b>${esc(r.masalah)} <span class="ak">${esc(r.akibat)}</span></li>`).join("");

  const rk = d.rekonsiliasi, diff = rk.query - rk.mis;
  const name = (code) => d.kantor.find((k) => k.k === code)?.n ?? code;
  const rows = rk.selisih.map((s) => {
    const k = d.kantor.find((x) => x.k === s.kode);
    return `<tr><td class="l">${s.blth.slice(0, 4)}</td><td class="l"><span class="code">${esc(s.kode)}</span>${esc(name(s.kode))}</td>` +
      `<td class="l">${esc(k ? kanwilName(k.w) : "-")}</td><td>${s.selisih > 0 ? "+" : ""}${nf(s.selisih)}</td></tr>`;
  }).join("");
  $("rekon").innerHTML = `<div class="rk"><div><small>Rekap MIS (3 tahun digabung)</small><b>${nf(rk.mis)}</b></div>` +
    `<div><small>Query grace vs aktif</small><b>${nf(rk.query)}</b></div><div><small>Selisih</small><b>${diff > 0 ? "+" : ""}${nf(diff)}</b></div></div>` +
    `<div class="scroll"><table class="tbl dtbl"><thead><tr><th class="l">blth</th><th class="l">Kantor</th><th class="l">Kanwil</th><th>Selisih TK</th></tr></thead><tbody>${rows}</tbody></table></div>` +
    `<p class="sm">Kantor lain cocok persis. Selisih 2026 kemungkinan karena waktu tarikan data berbeda. Selisih 36 TK Balikpapan di 2024 perlu dicek ke tim MIS karena data dua tahun lalu seharusnya sudah tetap. Dampaknya ke rasio kurang dari 0,1 pp.</p>`;
  $("sumber").textContent = `${d.sumber} Halaman dibuat ${d.dibuat}.`;
}
