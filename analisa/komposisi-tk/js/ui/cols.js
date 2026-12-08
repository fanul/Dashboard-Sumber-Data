// Kolom komposisi yang sama untuk tabel kanwil dan tabel kantor. Satuan "pct" menampilkan porsi, "org" jumlah orang.
// Setiap baris punya r (ringkasan posisi terpilih) dan r0 (ringkasan tahun pembanding).
import { bagi, tumbuh } from "../calc.js";
import { nf, pct, growth, goodTone } from "../fmt.js";
import { state, perLabel } from "../state.js";

/** Satu kolom angka: nilai orang dan penyebut porsi. */
function angka(id, label, nilai, penyebut, judul) {
  return {
    id, label, title: judul,
    key: (w) => (state.satuan === "pct" ? bagi(nilai(w.r), penyebut(w.r)) : nilai(w.r)),
    fmt: (w) => (state.satuan === "pct" ? pct(bagi(nilai(w.r), penyebut(w.r))) : nf(nilai(w.r))),
    raw: (w) => nilai(w.r),
  };
}

export function komposisiCols() {
  const sk = state.data.skala, jkk = (r) => r.jkk, pu = (r) => r.seg("jkk")[0];
  return [
    { id: "jkk", label: `TK aktif ${perLabel()}`, key: (w) => w.r.jkk, fmt: (w) => `<b>${nf(w.r.jkk)}</b>`, raw: (w) => w.r.jkk },
    { id: "tumbuh", label: `Tumbuh dari ${perLabel(state.banding)}`, key: (w) => tumbuh(w.r0.jkk, w.r.jkk),
      fmt: (w) => `<span class="${goodTone(tumbuh(w.r0.jkk, w.r.jkk))}">${growth(tumbuh(w.r0.jkk, w.r.jkk))}</span>`, raw: (w) => tumbuh(w.r0.jkk, w.r.jkk) },
    angka("pu", "PU", pu, jkk, "Penerima Upah, porsi dari TK aktif"),
    angka("bpu", "BPU", (r) => r.seg("jkk")[1], jkk, "Bukan Penerima Upah, porsi dari TK aktif"),
    angka("pmi", "PMI", (r) => r.seg("jkk")[2], jkk, "Pekerja Migran Indonesia, porsi dari TK aktif"),
    angka("jht", "JHT", (r) => r.jht, jkk, "TK aktif JHT, porsi dari TK aktif JKK"),
    angka("jp", "JP", (r) => r.jp, jkk, "TK aktif JP, porsi dari TK aktif JKK"),
    angka("lengkap", "Paket lengkap", (r) => r.paket[0], jkk, "Ikut JKK, JKM, JHT, dan JP"),
    ...[1, 2, 3, 4, 5].map((i) => angka(`s${i}`, sk[i].nama.replace("Usaha ", ""), (r) => r.skala("jkk")[i], pu,
      `${sk[i].nama}: porsi dari TK aktif PU`)),
  ];
}

/** Isi sel judul kolom yang bisa diurutkan. */
export function th(c, sort) {
  const on = c.id === sort.key;
  return `<th class="${c.l ? "l" : ""}" data-k="${c.id}" tabindex="0" scope="col" title="${c.title || ""}" ` +
    `${on ? `aria-sort="${sort.dir === "asc" ? "ascending" : "descending"}"` : ""}>${c.label}</th>`;
}

export const satuanNote = () => (state.satuan === "pct"
  ? "Segmen, JHT, JP, dan paket dalam persen dari TK aktif; skala usaha dalam persen dari TK aktif PU."
  : "Semua kolom dalam orang.");
