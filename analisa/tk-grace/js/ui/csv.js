// Export CSV tabel kantor sesuai filter, dengan angka lengkap untuk ketiga periode.
import { csvCell } from "../fmt.js";
import { state, kanwilName, scopeLabel } from "../state.js";
import { tableRows } from "./kantor.js";

export function initCsv() {
  document.getElementById("btn-csv").addEventListener("click", () => {
    const per = state.data.periode;
    const { rows } = tableRows();
    const head = ["kode_kantor", "nama_kantor", "kanwil", "kelas", "kode_induk",
      ...per.flatMap((p) => [`tk_aktif_${p.label}`, `tk_grace_${p.label}`, `tk_membayar_${p.label}`, `rasio_grace_${p.label}`]),
      "tanda"];
    const lines = rows.map((m) => {
      const k = m.k;
      return [k.k, k.n, kanwilName(k.w), k.kl, k.c,
        ...per.flatMap((_, i) => [k.a[i], k.g[i], k.a[i] - k.g[i], k.a[i] ? k.g[i] / k.a[i] : ""]),
        m.flags.join(",")].map(csvCell).join(";");
    });
    const text = "﻿" + [`# ${scopeLabel()}`, head.join(";"), ...lines].join("\r\n");
    const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "analisa_tk_grace_bpu.csv" });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}
