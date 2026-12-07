// Export CSV tabel sesuai filter rentang tahun.
// Di GitHub Pages file langsung diunduh; di artifact Claude lewat izin "downloads",
// dan bila keduanya tidak bisa, isi CSV ditampilkan untuk disalin.
import { NEUTRAL_ACCENT } from "../config.js";
import { esc } from "../format.js";
import { state } from "../state.js";
import { showDialog } from "./dialog.js";
import { $ } from "./dom.js";
import { selectedRange } from "./table.js";

const quote = (v) => {
  const s = String(v);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const slug = (label) => label.replace(/\//g, "-");

export function buildCsv() {
  const [a, b] = selectedRange();
  const periods = state.model.periode.slice(a, b + 1);
  const rows = [["Indikator", "Satuan", ...periods.flatMap((p) => [p.label, `Sumber ${p.label}`])]];
  for (const ind of state.model.indikator) {
    const cells = ind.seri.slice(a, b + 1).flatMap((c) =>
      c.nilai == null ? ["Tidak ada data", c.keterangan || ""] : [String(c.nilai).replace(".", ","), c.asumsi ? `${c.sumber}. ${c.asumsi}` : c.sumber]);
    rows.push([ind.nama, ind.satuan, ...cells]);
  }
  return {
    name: `sumber-data-${slug(periods[0].label)}-sd-${slug(periods[periods.length - 1].label)}.csv`,
    text: "﻿" + rows.map((r) => r.map(quote).join(";")).join("\r\n") + "\r\n",
  };
}

let downloads = null;
const claudeDownloads = () => {
  if (!window.claude) return Promise.resolve(null);
  downloads ??= Promise.resolve(window.claude.use?.("downloads")).then((d) => d || null, () => null);
  return downloads;
};

function browserDownload(file) {
  const url = URL.createObjectURL(new Blob([file.text], { type: "text/csv" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: file.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function copyBox(file, message) {
  const body = `<p>${esc(message)}</p><textarea class="csvbox" readonly></textarea>
    <p><button class="nb" id="cpy">Salin CSV</button> <span class="sm" id="cpm"></span></p>`;
  showDialog({ icon: "clip", title: "Export CSV", subtitle: file.name, body, accent: NEUTRAL_ACCENT });
  const box = $("db").querySelector("textarea");
  box.value = file.text.slice(1);
  $("cpy").addEventListener("click", () => navigator.clipboard.writeText(box.value).then(
    () => ($("cpm").textContent = "Tersalin. Tempel ke Excel atau editor teks."),
    () => { box.select(); $("cpm").textContent = "Tekan Ctrl+C atau Cmd+C untuk menyalin."; }));
}

function busyHint() {
  const label = $("xb").lastChild;
  label.textContent = "Tunggu sebentar, lalu klik lagi";
  setTimeout(() => (label.textContent = "Export CSV"), 2500);
}

async function exportCsv() {
  const file = buildCsv();
  if (!window.claude) {
    try { return browserDownload(file); } catch { /* lanjut ke kotak salin */ }
    return copyBox(file, "Unduhan tidak tersedia di tampilan ini. Salin isinya di bawah lalu tempel ke Excel.");
  }
  const dl = await claudeDownloads();
  if (!dl) return copyBox(file, "Unduhan tidak tersedia di tampilan ini. Salin isinya di bawah lalu tempel ke Excel.");
  try {
    await dl.save({ filename: file.name, data: file.text });
  } catch (e) {
    if (e?.code === "declined") return;
    if (e?.code === "rate_limited") return busyHint();
    copyBox(file, `File tidak bisa disimpan dari tampilan ini (${e?.code || "tidak diketahui"}). Salin isinya di bawah.`);
  }
}

export function initExport() {
  claudeDownloads();
  $("xb").addEventListener("click", exportCsv);
}
