// Daftar adegan animasi skenario kanwil untuk blokAnimasi("kanwil", ...): data dari /api/breakdown metode kanwil.
import { daftarAdegan } from "../ui/animasi.js";
import { breakdown, kanwilProgram, analisaLayer } from "../core/api.js";
import { adeganKanwil } from "./anim-kanwil.js";

daftarAdegan("kanwil", async ({ indikator, tahun }) => {
  const [d, prog, layer] = await Promise.all([breakdown(indikator, "kanwil", "teknikal", "uji", tahun, "", ""), kanwilProgram(indikator, tahun).catch(() => null), analisaLayer().catch(() => null)]);
  return (l) => adeganKanwil(l, d, prog, layer);
});
