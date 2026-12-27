// Export CSV tabel bulan x tahun dengan angka lengkap (koma desimal, tanpa pemisah ribuan).
import { BLN, csvCell } from "../fmt.js";
import { tabelData } from "./table.js";

export function initCsv() {
  document.getElementById("btn-csv").addEventListener("click", () => {
    const { pilih, m } = tabelData();
    const lines = [`# ${m.nama} (${m.satuan}); ${document.getElementById("scope").textContent}`,
      ["bulan", ...pilih.map((t) => t.y)].join(";"),
      ...BLN.map((b, i) => [b, ...pilih.map((t) => t.v[i] ?? "")].map(csvCell).join(";"))];
    const url = URL.createObjectURL(new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `monitoring_bulanan_${m.kode}.csv` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}
