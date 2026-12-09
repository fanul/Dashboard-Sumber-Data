// Animasi naskah breakdown untuk satu kantor, per bab: riwayat, tujuh rumus kandidat diuji mundur satu per satu
// (greedy per kantor, sama dengan kantor_technical), lalu bab pembagian di anim-kantor-bagi.js: rekonsiliasi forecast
// ke proyeksi nasional, bagian gap, pembulatan, dan target. Angka dari baris kantor di payload dan /api/uji-kantor.
import { tube } from "../ui/clay.js";
import { A, dinamis, jalur, kartu, kepala, label, pas, rapikan, sumbu, titik } from "../ui/adegan.js";
import { pct, nf, tiny, val } from "../core/fmt.js";
import { babBaseline, babGap, babPembulatan, babTarget } from "./anim-kantor-bagi.js";
import { babBobot } from "./anim-kantor-mc.js";
import { babAsalPeluang } from "./anim-kantor-peluang.js";
import { babPeluangTercapai } from "./anim-kantor-tercapai.js";
import { babBanding } from "./anim-kantor-banding.js";
import { babLangka } from "./anim-kantor-langka.js";
import { babAnalisa } from "./anim-kantor-analisa.js";
import { babLayerKantor } from "./anim-kantor-layer.js";
import { babArus } from "./anim-kantor-arus.js";
import { babSegmen } from "./anim-kantor-segmen.js";

const KOTAK = { x: 80, y: 150, w: 520, h: 300 }, PANEL = 640;
const WARNA = { naive: "kuning", drift: "biru", linear: "hijau", loglinear: "violet", theta: "cyan", pool_kanwil: "pink", pool_nasional: "oranye" };
const CARA = {
  naive: "tahun depan = tahun ini (patokan)",
  drift: "angka terakhir + rata-rata kenaikan per tahun",
  linear: "garis lurus terdekat ke semua titik",
  loglinear: "pertumbuhan persen tetap per tahun",
  theta: "posisi terkini + separuh tren jangka panjang",
  pool_kanwil: "laju kantor dirata-rata dengan arah kanwilnya",
  pool_nasional: "laju kantor dirata-rata dengan arah nasional",
};

const NAMA = { pool_kanwil: "ikut arah kanwil", pool_nasional: "ikut arah nasional", loglinear: "log-linear" };
const nm = (m) => NAMA[m] || m;

export function adeganKantor(l, r, d, s, u, mc, layer) {
  const ket = kepala(l, `Bagaimana target ${r.nama} dihitung`, `${r.kode} · Kanwil ${r.kanwil} · target ${d.tahun}`);
  const c = { r, d, s, u, mc, layer, ket, wadah: l.el("g") };
  if (u.tahun.length) {
    babRiwayat(l, c);
    babRumus(l, c);
    l.hilang(c.wadah, 400);
  }
  babBaseline(l, c);
  babBobot(l, c);
  babGap(l, c);
  babPembulatan(l, c);
  babTarget(l, c);
  babSegmen(l, c);
  babPeluangTercapai(l, c, babAsalPeluang(l, c));
  const b = babBanding(l, c);
  babLangka(l, c, 12);
  babArus(l, c);
  babAnalisa(l, c, b);
  babLayerKantor(l, c);
}

function babRiwayat(l, c) {
  const { u, s, ket, wadah } = c, th = u.tahun, y = u.nilai;
  const semua = [...y, ...u.kandidat.flatMap((k) => [...k.ramalan, ...k.bt.map((b) => b.prediksi)])];
  const rr = rapikan(Math.min(...semua) * 0.9, Math.max(...semua) * 1.06, 4);
  const ax = sumbu(l, KOTAK, th[0], u.tahun_target, rr.lo, rr.hi, rr.step, (v) => (s === "rupiah" ? val(v, s) : tiny(v)));
  wadah.append(ax.g);
  Object.assign(c, ax);
  l.bab("Riwayat kantor", true);
  ket(`Bab 1 · Riwayat ${c.r.nama}: jumlah setiap akhir Desember, ${th[0]} sampai ${th.at(-1)}. Baru ada ${th.length} titik data.`);
  l.muncul(ax.g, 500);
  const pts = th.map((t, k) => [ax.px(t), ax.py(y[k])]);
  const garis = l.el("g", {}, tube(jalur(pts), "pg", "ungu", { w: 4 }), wadah);
  l.gambar(garis, 1400);
  const angka = [];
  pts.forEach(([x, yy], k) => {
    const g = l.el("g", {}, "", wadah), a = l.teks(x, yy - 12, tiny(y[k]), { uk: 10, tebal: true, anchor: "middle" }, g);
    titik(l, x, yy, "ungu", 6, g);
    angka.push(a);
    l.bunyi("pop", k).muncul(g, 350).tunggu(250);
  });
  const rm = c.d.pilihan_rumus || [], sendiri = rm.filter((m) => !m.startsWith("pool")), ikut = rm.length - sendiri.length;
  const p = label(l, PANEL, 175, ["Data kantor", `${th.length} titik Desember (${th[0]} sampai ${th.at(-1)})`], "ungu");
  const q = label(l, PANEL, 245, [`${rm.length} rumus diuji`, `${sendiri.map(nm).join(", ")}`], "biru");
  const w = label(l, PANEL, 315, [`+ ${ikut} rumus ikut arah`, "kanwil dan nasional"], "violet");
  ket(`Rumus yang perlu data panjang (Holt, ARIMA, kurva S) tidak dipakai, karena tiap kantor baru punya ${th.length} titik data.`);
  l.bunyi("pop", 1).muncul(p, 450, 6).tunggu(1500).bunyi("pop", 3).muncul(q, 450, 6).tunggu(1800).bunyi("pop", 5).muncul(w, 450, 6).tunggu(3200);
  // Angka di atas titik disembunyikan sebelum uji mundur supaya tidak bertumpuk dengan angka selisih.
  l.bersama((x) => x.hilang(p, 300), (x) => x.hilang(q, 300), (x) => x.hilang(w, 300), ...angka.map((a) => (x) => x.hilang(a, 300)));
}

function babRumus(l, c) {
  const { u, ket, wadah, px, py, r } = c, th = u.tahun, y = u.nilai, chips = [], garisRamal = {};
  l.bab("Rumus kantor diuji");
  ket(`Bab 2 · Setiap rumus diuji mundur satu per satu. Lulus bila rata-rata meleset paling besar ${pct(u.mape_maks, 0)}, lebih tepat dari patokan naive, dan lolos uji gabungan semua kantor.`);
  const n = u.kandidat.length, step = Math.min(78, 380 / Math.max(n, 1)), tinggi = step - 8, ringkas = step < 70, cepat = dinamis(n - 1, 3);
  l.tunggu(2500);
  u.kandidat.forEach((k, i) => {
    const pair = WARNA[k.model] || "biru", pelan = i === 0, kali = pelan ? 1 : 0.7 * cepat, cy = 150 + i * step;
    const chip = l.el("g");
    kartu(l, pair, chip).ukur(PANEL, cy, 290, tinggi);
    l.teks(PANEL + 12, cy + (ringkas ? 17 : 22), `${i + 1}. ${nm(k.model)}`, { uk: 13, tebal: true }, chip);
    if (!ringkas) pas(l.teks(PANEL + 12, cy + 41, CARA[k.model] || k.deskripsi, { uk: 10, kelas: "mut" }, chip), 266);
    ket(`Rumus ${i + 1}: ${nm(k.model)}, yaitu ${CARA[k.model] || k.deskripsi}.`);
    l.bunyi("tik").muncul(chip, 450, 6).tunggu(pelan ? 1500 : 600 * cepat);
    k.bt.forEach((b, j) => {
      const ia = th.indexOf(b.asal), xl = px(b.asal + 0.5), ys = [py(y[ia]), py(b.prediksi), py(b.aktual)];
      const tutup = l.el("rect", { x: xl, y: KOTAK.y - 4, width: KOTAK.x + KOTAK.w - xl + 4, height: KOTAK.h + 8, class: "pg-tutup" }, "", wadah);
      const ram = l.el("g", {}, tube(jalur([[px(b.asal), ys[0]], [px(b.asal + 1), ys[1]]]), "pg", "oranye", { w: 3, dash: "6 5" }), wadah);
      titik(l, px(b.asal + 1), ys[1], "oranye", 5, ram);
      const e = Math.abs(b.prediksi - b.aktual) / b.aktual, err = l.el("g", {}, "", wadah);
      l.el("path", { d: `M${px(b.asal + 1)} ${ys[1]}V${ys[2]}`, stroke: A.pink, "stroke-width": 4, "stroke-linecap": "round" }, "", err);
      l.teks(px(b.asal + 1) + 8, (ys[1] + ys[2]) / 2 + 4, pct(e, 1), { uk: 11, tebal: true, warna: A.pink }, err);
      if (pelan && j === 0) ket(`Uji mundur: rumus hanya diberi data sampai ${b.asal}, lalu forecast-nya untuk ${b.asal + 1} dicocokkan dengan angka nyata. Garis merah muda = selisihnya.`);
      l.muncul(tutup, 400 * kali).muncul(ram, 600 * kali).hilang(tutup, 300 * kali).gambar(err, 600 * kali).tunggu(pelan ? 1400 : 600 * cepat);
      l.bersama((x) => x.hilang(ram, 250), (x) => x.hilang(err, 250));
    });
    const status = k.model === "naive" ? `MAPE ${pct(k.mape, 1)} · patokan pembanding`
      : `MAPE ${pct(k.mape, 1)} · dibanding naive ${k.relatif_naive == null ? "-" : nf(k.relatif_naive, 2)} · ${k.lolos ? "lulus" : "belum lulus"}`;
    const st = pas(l.teks(PANEL + 12, cy + tinggi - 9, status, { uk: 10, tebal: true, warna: k.lolos ? A.hijau : k.model === "naive" ? A.oranye : A.pink }, chip), 266);
    ket(k.model === "naive" ? "Naive hanya patokan: rumus berikutnya harus meleset lebih kecil dari ini."
      : k.lolos ? `${nm(k.model)} lulus: rata-rata meleset ${pct(k.mape, 1)} dan lebih tepat dari naive. Pencarian berhenti di sini.`
        : `${nm(k.model)} belum lulus (${k.mape > u.mape_maks ? `rata-rata meleset ${pct(k.mape, 1)}, di atas batas ${pct(u.mape_maks, 0)}`
          : (k.relatif_naive ?? 9) >= 1 ? "tidak lebih tepat dari naive" : `belum lolos uji gabungan semua kantor: ${(k.gabungan || []).join("; ")}`}). Lanjut ke rumus berikutnya.`,
    k.lolos ? A.hijau : null);
    const ram = [[px(th.at(-1)), py(y.at(-1))], ...k.ramalan.map((v, j) => [px(th.at(-1) + j + 1), py(v)])];
    garisRamal[k.model] = l.el("g", {}, tube(jalur(ram), "pg", pair, { w: 2.5, dash: "5 5", alpha: 0.8 }), wadah);
    l.bunyi(k.model === "naive" ? "tik" : k.lolos ? "lulus" : "gagal");
    l.bersama((x) => x.muncul(st, 400), (x) => x.muncul(garisRamal[k.model], 700)).tunggu(pelan ? 2800 : 2200 * cepat);
    chips.push([k.model, chip, cy]);
  });
  const pakai = u.kandidat.find((k) => k.model === u.dipilih);
  if (pakai) {
    const cy = chips.find(([m]) => m === u.dipilih)[2];
    const cincin = l.el("rect", { x: PANEL, y: cy, width: 290, height: tinggi, rx: 12, fill: "none", stroke: A.violet, "stroke-width": 4 });
    const akhir = l.el("g", {}, "", wadah), ax = px(u.tahun_target), ay = py(pakai.ramalan.at(-1));
    titik(l, ax, ay, WARNA[pakai.model] || "biru", 7, akhir);
    l.teks(ax - 10, ay - 12, tiny(r.proyeksi_kantor), { uk: 12, tebal: true, anchor: "end" }, akhir);
    ket(pakai.lolos ? `Intinya: dipakai ${nm(pakai.model)}. Forecast kantor untuk ${u.tahun_target}: ${val(r.proyeksi_kantor, c.s)}.`
      : `Intinya: belum ada yang lulus, jadi dipakai ${nm(pakai.model)} (rata-rata meleset paling kecil). Forecast ${u.tahun_target}: ${val(r.proyeksi_kantor, c.s)}.`, A.violet);
    l.bunyi("hasil").bersama((x) => x.muncul(cincin, 500), (x) => x.muncul(akhir, 500),
      ...Object.entries(garisRamal).filter(([m]) => m !== pakai.model).map(([, g]) => (x) => x.hilang(g, 500)));
    l.tunggu(4500).hilang(cincin, 300);
  }
  l.bersama(...chips.map(([, g]) => (x) => x.hilang(g, 300)));
}
