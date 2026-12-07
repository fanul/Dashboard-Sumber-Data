// Ubah katalog dan rekaman mentah menjadi model tampilan: periode dan seri per indikator.
import { longDate, slashDate } from "../format.js";

const isYearEnd = (tanggal) => tanggal.endsWith("-12-31");

function makePeriod(year, tanggal, kosong, keterangan = "") {
  return {
    tahun: year,
    tanggal,
    kosong,
    keterangan,
    label: isYearEnd(tanggal) ? String(year) : slashDate(tanggal),
    pendek: isYearEnd(tanggal) ? String(year) : slashDate(tanggal, true),
    panjang: longDate(tanggal),
  };
}

/** Satu periode per tahun, dari tahun_awal sampai tahun data atau tambahan terakhir. */
function buildPeriods(katalog, records) {
  const extra = katalog.periode.tambahan || [];
  const byYear = {};
  for (const perYear of Object.values(records)) {
    for (const [year, rec] of Object.entries(perYear)) {
      if (!byYear[year] || rec.tanggal > byYear[year]) byYear[year] = rec.tanggal;
    }
  }
  const years = [...Object.keys(byYear), ...extra.map((e) => e.tanggal.slice(0, 4))].map(Number);
  const last = Math.max(katalog.periode.tahun_awal, ...years);
  const periods = [];
  for (let y = katalog.periode.tahun_awal; y <= last; y++) {
    const plan = extra.find((e) => e.tanggal.startsWith(`${y}-`));
    if (byYear[y]) periods.push(makePeriod(y, byYear[y], false));
    else if (plan) periods.push(makePeriod(y, plan.tanggal, true, plan.keterangan));
    else periods.push(makePeriod(y, `${y}-12-31`, true));
  }
  return periods;
}

/** Sel kosong: tidak ada file untuk indikator ini pada tahun itu. */
const EMPTY = Object.freeze({ nilai: null });

export function buildModel({ katalog, records }) {
  const periode = buildPeriods(katalog, records);
  const indikator = katalog.indikator.map((ind) => ({
    ...ind,
    aksen: ind.warna.aksen,
    latar: ind.warna.latar,
    seri: periode.map((p) => records[ind.id][p.tahun] || EMPTY),
  }));
  let terakhir = periode.length - 1;
  while (terakhir > 0 && periode[terakhir].kosong) terakhir--;
  return { katalog, periode, indikator, terakhir };
}
