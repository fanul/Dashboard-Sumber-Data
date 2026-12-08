// Pop up naskah akademik model dan uji statistik. Isi naskah dari web/naskah/uji.json; setiap halaman menambahkan
// bagian "Hasil pada data ini" lewat fungsi konteks. Elemen apa pun dengan data-nk="kode" membuka naskah kode itu.
import { openDialog } from "./detail.js";
import { PASTEL } from "./icons.js";
import { esc } from "../core/fmt.js";
import { initAnimasi } from "./animasi.js";

const $ = (id) => document.getElementById(id);
let cache = null;

const muat = () => (cache ??= fetch("naskah/uji.json").then((r) => {
  if (!r.ok) throw new Error(`naskah tidak bisa dimuat (${r.status})`);
  return r.json();
}));

/** Tombol tautan naskah untuk dipakai di tabel dan teks: <button class="lnk" data-nk="kode">label</button>. */
export const nk = (kode, label, attrs = "") =>
  `<button type="button" class="lnk" data-nk="${esc(kode)}" ${attrs} title="Buka naskah akademik">${esc(label)}</button>`;

const TERKAIT = {
  Prosedur: ["mape", "relatif_naive", "ljung_box", "shapiro", "bias", "rentang80"],
  default: ["greedy", "mape", "relatif_naive", "ljung_box", "shapiro", "bias"],
};

function isi(kode, d, semua, hasil) {
  const bag = d.awam.map((b, k) => `<h4 id="nk-${k}">${esc(b.h)}</h4>${b.html}`).join("");
  const tek = d.teknis.map((b) => `<h4>${esc(b.h)}</h4>${b.html}`).join("");
  const toc = d.awam.map((b, k) => `<button type="button" class="nb" data-to="nk-${k}">${esc(b.h)}</button>`).join("") +
    (hasil ? `<button type="button" class="nb" data-to="nk-hasil">Simulasi dengan data ini</button>` : "") +
    (d.catatan ? `<button type="button" class="nb" data-to="nk-cat">Yang perlu diingat</button>` : "") +
    `<button type="button" class="nb" data-to="nk-tek">Rumus dan rujukan</button>`;
  const terkait = (TERKAIT[d.jenis] || TERKAIT.default).filter((k) => k !== kode && semua[k])
    .map((k) => nk(k, semua[k].judul)).join(" · ");
  return `<p class="nk-lead">${esc(d.ringkas)}</p><div class="nk-toc">${toc}</div>${bag}` +
    (hasil ? `<div class="nk-hasil" id="nk-hasil"><h4>Simulasi dengan data ini</h4>${hasil}</div>` : "") +
    (d.catatan ? `<div class="nk-catatan" id="nk-cat"><h4>Yang perlu diingat</h4>${d.catatan}</div>` : "") +
    `<details class="nk-tek" id="nk-tek"><summary>Untuk pembaca teknis: rumus, estimasi, dan rujukan</summary>${tek}` +
    `<h4>Rujukan</h4><ol class="nk-ref">${d.rujukan.map((r) => `<li>${esc(r)}</li>`).join("")}</ol></details>` +
    `<h4>Baca juga</h4><p>${terkait}</p>`;
}

export async function bukaNaskah(kode, hasil = "") {
  let data;
  try { data = await muat(); } catch (err) {
    openDialog({ title: "Naskah tidak tersedia", html: `<p>${esc(err.message)}</p>` });
    return;
  }
  const d = data.naskah[kode];
  if (!d) {
    openDialog({ title: "Naskah tidak tersedia", html: `<p>Belum ada naskah untuk "${esc(kode)}".</p>` });
    return;
  }
  openDialog({ icon: "clip", accent: PASTEL.violet, title: d.judul, subtitle: d.jenis, html: isi(kode, d, data.naskah, hasil) });
  $("dlg").classList.add("naskah");
  $("db").scrollTop = 0;
}

/** Pasang sekali per halaman; konteks(kode, elemen) mengembalikan HTML hasil untuk data yang sedang tampil. */
export function initNaskah(konteks) {
  initAnimasi();
  document.addEventListener("click", (e) => {
    const to = e.target.closest("#db [data-to]");
    if (to) {
      const t = $(to.dataset.to);
      if (t?.tagName === "DETAILS") t.open = true;
      t?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const b = e.target.closest("[data-nk]");
    if (!b) return;
    e.preventDefault();
    let hasil = "";
    try { hasil = konteks ? konteks(b.dataset.nk, b) : ""; } catch { hasil = ""; }
    bukaNaskah(b.dataset.nk, hasil);
  });
  $("dlg").addEventListener("close", () => $("dlg").classList.remove("naskah"));
}
