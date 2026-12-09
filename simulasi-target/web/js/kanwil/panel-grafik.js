// Bahan gambar panel Kanwil: ubin ringkasan (sama dengan halaman lain) dan baris batang bernama dari kelas page-kanwil.css.
import { icon, PASTEL } from "../ui/icons.js";
import { esc } from "../core/fmt.js";
import { bindTips } from "../ui/tip.js";

/** Deretan ubin ringkasan: [{c, ic, lb, v, ch, full?, kecil?}]. */
export function ubin(defs) {
  return `<div class="tiles" style="margin:12px 0">${defs.map((x, i) => {
    const p = PASTEL[x.c];
    return `<div class="tile" style="--a:${p.aksen};--t:${p.latar};--n:${i}"><div class="ico">${icon(x.ic)}</div><p class="lb">${esc(x.lb)}</p>` +
      `<span class="num" ${x.full ? `title="${esc(x.full)}"` : ""}${x.kecil ? ' style="font-size:1.05rem;white-space:normal;overflow-wrap:anywhere"' : ""}>${esc(x.v)}</span><span class="ch">${esc(x.ch)}</span></div>`;
  }).join("")}</div>`;
}

/** Atribut gelembung hover: info = {title, rows: [{color?, label, value}], note?}; dibaca pasangTip. */
export const tipAttr = (info) => `data-tip="${esc(JSON.stringify(info))}" tabindex="0"`;

/** Pasang gelembung hover pada tiap wadah (id) yang berisi elemen ber-tipAttr. */
export const pasangTip = (...ids) => ids.forEach((id) => bindTips(document.getElementById(id), (k) => JSON.parse(k)));

/** Satu baris batang: nama, batang sepanjang nilai/maks berwarna pasangan aksen, lalu tulisan nilai. Bagian bisa lebih dari satu (susun). */
export function baris(nama, bagian, maks, teks, tip = null) {
  const b = bagian.map((x) => `<i${x.pudar ? ' class="pudar"' : ""} style="display:inline-block;width:${Math.min(100, (x.nilai / (maks || 1)) * 100)}%;background:${PASTEL[x.c].aksen}"></i>`).join("");
  const dua = bagian.length > 1;
  return `<div class="kw-row${tip ? " hit" : ""}"${tip ? ` ${tipAttr(tip)}` : ""}><b>${esc(nama)}</b><div class="kw-trk"${dua ? ' style="display:flex;flex-direction:column;gap:2px;height:auto;padding:2px"' : ""}>${
    dua ? bagian.map((x) => `<div style="height:9px;border-radius:5px;overflow:hidden"><i${x.pudar ? ' class="pudar"' : ""} style="display:block;height:100%;width:${Math.min(100, (x.nilai / (maks || 1)) * 100)}%;background:${PASTEL[x.c].aksen};border-radius:5px"></i></div>`).join("") : b
  }</div><span>${esc(teks)}</span></div>`;
}

export const legenda = (items) => `<div class="ks-leg">${items.map(([c, t]) => `<span><i style="background:${PASTEL[c].aksen}"></i>${esc(t)}</span>`).join("")}</div>`;
