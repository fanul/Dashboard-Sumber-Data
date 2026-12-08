// Export CSV tabel kantor dan tabel kanwil sesuai filter, dengan angka orang lengkap per tahun.
import { ringkas } from "../calc.js";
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

/** Nama kolom dan nilai orang untuk satu ringkasan. */
function bagian() {
  const sk = state.data.skala.map((s) => `skala${s.kode}`);
  return {
    head: ["jkk", "jht", "jp", "jkk_pu", "jkk_bpu", "jkk_pmi", "jht_pu", "jht_bpu", "jht_pmi",
      "paket_lengkap", "paket_jkk_jkm_jht", "paket_jkk_jkm", ...sk.map((s) => `jkk_${s}`), ...sk.map((s) => `jp_${s}`)],
    val: (r) => [r.jkk, r.jht, r.jp, ...r.seg("jkk"), ...r.seg("jht"), ...r.paket, ...r.skala("jkk"), ...r.skala("jp")],
  };
}

function kantorCsv() {
  const per = state.data.periode, b = bagian();
  const head = ["kode_kantor", "nama_kantor", "kanwil", "kelas", ...per.flatMap((p) => b.head.map((h) => `${h}_${p.label}`))];
  const lines = tableRows().rows.map(({ k }) =>
    [k.k, k.n, kanwilName(k.w), k.kl, ...k.v.flatMap((v) => b.val(ringkas(v)))].map(csvCell).join(";"));
  download("komposisi_tk_kantor.csv", [`# ${scopeLabel()}`, head.join(";"), ...lines]);
}

function kanwilCsv() {
  const { rows, nas } = kanwilRows(), b = bagian(), y = state.data.periode[state.per].label;
  const line = (w) => [w.nama, w.n, ...b.val(w.r)].map(csvCell).join(";");
  download(`komposisi_tk_kanwil_${y}.csv`, [`# ${scopeLabel()}, posisi Desember ${y}`,
    ["kanwil", "jumlah_kantor", ...b.head].join(";"), ...rows.map(line), line(nas)]);
}

export function initCsv() {
  document.getElementById("btn-csv").addEventListener("click", kantorCsv);
  document.getElementById("btn-csv-kw").addEventListener("click", kanwilCsv);
}
