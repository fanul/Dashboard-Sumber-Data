// Export CSV tabel kantor dan tabel kanwil sesuai filter, dengan angka lengkap.
import { csvCell } from "../fmt.js";
import { state, kanwilName, scopeLabel } from "../state.js";
import { tableRows } from "./kantor.js";
import { kanwilRows } from "./kanwil.js";

function download(name, lines) {
  const text = "﻿" + lines.join("\r\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function kantorCsv() {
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
  download("analisa_tk_grace_bpu_kantor.csv", [`# ${scopeLabel()}`, head.join(";"), ...lines]);
}

function kanwilCsv() {
  const { rows, tot, c } = kanwilRows();
  const cols = c.filter((x) => x.raw);
  const line = (w) => cols.map((x) => csvCell(x.raw(w) ?? "")).join(";");
  download("analisa_tk_grace_bpu_kanwil.csv", [`# ${scopeLabel()}`, cols.map((x) => csvCell(x.label)).join(";"), ...rows.map(line), line(tot)]);
}

export function initCsv() {
  document.getElementById("btn-csv").addEventListener("click", kantorCsv);
  document.getElementById("btn-csv-kw").addEventListener("click", kanwilCsv);
}
