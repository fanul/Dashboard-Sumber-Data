// Isi pop up detail: satu angka (indikator x periode) atau satu komponen donat.
import { DONUT_COLORS } from "../config.js";
import { esc, nf, full, star, plain, decimals, unitWord, isRupiah, isPercent, longDate } from "../format.js";
import { state, currentIndicator } from "../state.js";
import { showDialog } from "./dialog.js";
import { partsOf } from "./donut.js";
import { lppTables } from "./lpp-tables.js";

const tag = (text) => `<span class="tag">${esc(text)}</span>`;

/** Satuan di akhir nama komponen, misalnya "JKK (transaksi)" menjadi "transaksi". */
const partUnit = (ind, nama) => nama.match(/\((transaksi|tenaga kerja|kasus|orang)\)$/)?.[1] || unitWord(ind);

function writtenAs(ind, cell) {
  if (cell.catatan_rincian) return "satuan campuran, lihat rincian";
  if (!isRupiah(ind)) return esc(unitWord(ind));
  if (cell.ditulis_dalam === "miliar") return `Ditulis di LPP sebagai Rp${esc(nf(cell.nilai / 1e9))} miliar`;
  if (cell.ditulis_dalam === "juta") return `Ditulis di LPP sebagai Rp${esc(nf(cell.nilai / 1e6))} juta`;
  return "Ditulis di LPP dalam rupiah penuh";
}

function emptyBody(cell, period) {
  if (period.kosong) {
    const { periode, terakhir } = state.model;
    return `<div class="big">Tidak ada data</div>
      <p class="unit">Folder sumber data berisi LPP ${periode[0].label} sampai ${periode[terakhir].label}.
      Angka posisi ${period.panjang} belum ada di dokumen mana pun di folder itu.</p>
      <p>${esc(period.keterangan || "Tambahkan laporannya ke folder agar angka ini bisa diisi.")}</p>`;
  }
  // Tanpa keterangan berarti belum ada file untuk indikator ini pada periode itu.
  const why = cell.keterangan || `Belum ada laporan untuk posisi ${period.panjang}.`;
  return `<div class="big">Tidak ada data</div><p class="unit">${esc(why)}</p>`;
}

function deltaLine(ind, cell, prev, prevLabel) {
  if (!prev || prev.nilai == null) return "";
  const dv = cell.nilai - prev.nilai;
  const amount = isPercent(ind)
    ? `${nf(Math.abs(dv), 1)} poin persentase`
    : `${plain(ind, Math.abs(dv))} ${unitWord(ind)} (${nf(Math.abs((dv / prev.nilai) * 100), 2)}%)`;
  return `<p>${tag(`${dv >= 0 ? "Naik" : "Turun"} ${amount}`)} dibanding ${prevLabel} (${esc(full(ind, prev.nilai))})</p>`;
}

function breakdown(ind, rows) {
  const total = rows.reduce((a, r) => a + r.nilai, 0);
  const body = rows.map((r) => `<tr><td>${esc(r.nama)}</td><td>${esc(plain(ind, r.nilai))}</td></tr>`).join("");
  return `<h4>Rincian</h4><table><tbody>${body}<tr class="tot"><td>Jumlah</td><td>${esc(plain(ind, total))}</td></tr></tbody></table>`;
}

/** Rincian tanpa baris jumlah, untuk angka yang tidak punya total sebanding. */
function looseParts(ind, cell, parts) {
  const show = (v) => (cell.proporsi ? `${nf(v, decimals(v))}%` : plain(ind, v));
  const rows = parts.map((r) => `<tr><td>${esc(r.nama)}</td><td>${esc(show(r.nilai))}</td></tr>`).join("");
  return `<h4>Rincian (ukuran berbeda, tidak dijumlah)</h4><table><tbody>${rows}</tbody></table>`;
}

/** Catatan bila definisi, satuan, komponen, atau sumber tahun ini beda dengan tahun lain. */
const differences = (cell) => (cell.perbedaan
  ? `<div class="beda"><h4>Beda dengan tahun lain</h4><ul>${cell.perbedaan.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>`
  : "");

const sourceAndNote = (cell) =>
  `<h4>Sumber</h4><p>${esc(cell.sumber)}</p>` + (cell.keterangan ? `<h4>Keterangan</h4><p>${esc(cell.keterangan)}</p>` : "");

/** Pop up untuk angka indikator i pada periode j. */
export function openValue(i, j) {
  const ind = state.model.indikator[i];
  const period = state.model.periode[j];
  const cell = ind.seri[j];
  let body;
  if (cell.nilai == null) {
    body = emptyBody(cell, period) + differences(cell);
    const parts = cell.rincian || cell.proporsi;
    if (parts) body += looseParts(ind, cell, parts);
    body += lppTables(cell.tabel);
    if (cell.info) body += `<p>${esc(cell.info)}</p>`;
    if (cell.sumber) body += `<h4>Sumber</h4><p>${esc(cell.sumber)}</p>`;
  }
  else {
    body = `<div class="big">${esc(full(ind, cell.nilai) + star(cell))}</div><p class="unit">${writtenAs(ind, cell)}</p>`;
    const prevLabel = j > 0 ? state.model.periode[j - 1].label : "";
    if (cell.tidak_sebanding) body += `<p>${tag(`Tidak dibandingkan dengan ${prevLabel}`)} ${esc(cell.tidak_sebanding)}</p>`;
    else if (j > 0) body += deltaLine(ind, cell, ind.seri[j - 1], prevLabel);
    body += differences(cell);
    if (cell.asumsi) body += `<p>${tag("* Asumsi")} ${esc(cell.asumsi)}</p>`;
    if (cell.info) body += `<p>${esc(cell.info)}</p>`;
    if (cell.rincian) body += breakdown(ind, cell.rincian);
    body += lppTables(cell.tabel) + sourceAndNote(cell);
  }
  showDialog({
    icon: ind.ikon, accent: ind, body,
    title: `${ind.nama} ${period.label}`,
    subtitle: `Posisi ${longDate(cell.tanggal || period.tanggal)}`,
  });
}

/** Pop up untuk komponen ke-k dari donat yang sedang tampil. */
export function openPart(k) {
  const ind = currentIndicator();
  const { dy } = state;
  const label = state.model.periode[dy].label;
  const cell = ind.seri[dy];
  const parts = partsOf(cell);
  const part = parts[k];
  const pct = isPercent(ind) || !cell.rincian;
  const total = parts.reduce((a, x) => a + x.nilai, 0);
  const show = (v) => (pct ? `${nf(v, decimals(v))}%` : plain(ind, v));
  let body = `<div class="big">${esc(show(part.nilai))}</div><p class="unit">${pct ? "dari seluruh pengajuan" : esc(partUnit(ind, part.nama))}</p>`;
  if (!pct) body += `<p>${tag(`${nf((part.nilai / total) * 100, 2)}% dari total`)} ${esc(ind.nama)} ${label}: ${esc(plain(ind, total))}</p>`;
  const prevParts = dy > 0 ? partsOf(ind.seri[dy - 1]) || [] : [];
  const prev = cell.tidak_sebanding ? null : prevParts.find((x) => x.nama === part.nama);
  if (prev) {
    const dv = part.nilai - prev.nilai;
    const amount = pct ? `${nf(Math.abs(dv), 1)} poin` : plain(ind, Math.abs(dv)) + (prev.nilai ? ` (${nf(Math.abs((dv / prev.nilai) * 100), 2)}%)` : "");
    body += `<p>${tag(`${dv >= 0 ? "Naik" : "Turun"} ${amount}`)} dibanding ${state.model.periode[dy - 1].label} (${esc(show(prev.nilai))})</p>`;
  }
  const rows = parts.map((x, m) => `<tr${m === k ? ' style="font-weight:900"' : ""}>
    <td><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${DONUT_COLORS[m % DONUT_COLORS.length]};margin-right:8px"></span>${esc(x.nama)}</td>
    <td>${esc(show(x.nilai))}</td><td>${nf((x.nilai / total) * 100, 1)}%</td></tr>`).join("");
  body += `<h4>Semua komponen ${label}</h4><table><tbody>${rows}</tbody></table>`;
  if (cell.catatan_rincian) body += `<p class="sm">${esc(cell.catatan_rincian)}</p>`;
  body += sourceAndNote(cell);
  showDialog({
    icon: ind.ikon, accent: ind, body,
    title: part.nama,
    subtitle: `Komposisi ${ind.nama.toLowerCase()} ${label}`,
  });
}
