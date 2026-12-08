// Unduh CSV dengan angka lengkap (pemisah titik koma, koma desimal), sama dengan dasbor utama.
import { csvCell } from "../core/fmt.js";

export function download(name, head, rows, comment = "") {
  const lines = [...(comment ? [`# ${comment}`] : []), head.map(csvCell).join(";"), ...rows.map((r) => r.map(csvCell).join(";"))];
  const url = URL.createObjectURL(new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
