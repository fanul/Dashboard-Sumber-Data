// Daftar adegan animasi skenario kanwil untuk blokAnimasi("kanwil", ...): data dari /api/breakdown metode kanwil.
import { daftarAdegan } from "../ui/animasi.js";
import { breakdown } from "../core/api.js";
import { adeganKanwil } from "./anim-kanwil.js";

daftarAdegan("kanwil", async ({ indikator, tahun }) => {
  const d = await breakdown(indikator, "kanwil", "teknikal", "uji", tahun, "", "");
  return (l) => adeganKanwil(l, d);
});
