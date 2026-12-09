// Animasi uji porsi segmen dan skala usaha (services/uji_porsi.py): komposisi riwayat, tiga cara menebak, hasil uji mundur,
// kesimpulan. Data dari /api/uji-porsi. Satu rangkaian bab untuk segmen dan satu untuk skala usaha.
import { A, kartu, kepala, paragraf, pas } from "../ui/adegan.js";
import { nf, pct } from "../core/fmt.js";
import { batang, grup, sembunyi, tampil } from "../kanwil/anim-kanwil-alat.js";

const PAIR = ["ungu", "biru", "hijau", "kuning", "pink", "oranye"];
const NAMA = { PPU: "Penerima upah", PBPU: "Bukan penerima upah", PMI: "Pekerja migran", "PU-1": "Besar", "PU-2": "Menengah", "PU-3": "Kecil", "PU-4": "Mikro", "PU-5": "Non ASN" };
const CARA = { terakhir: ["Komposisi tahun lalu", "Komposisi tahun asal dipakai apa adanya"], rata2: ["Rata-rata tiga tahun", "Rata-rata komposisi tiga tahun terakhir"], tren: ["Tren komposisi", "Garis lurus komposisi tiap kelompok, diteruskan satu tahun"] };
const TK = { segmen: "segmen", skala: "skala usaha" };

export function adeganPorsi(l, indikator, nama, data) {
  const ada = ["segmen", "skala"].filter((t) => data[t]?.ada);
  const ket = kepala(l, `Uji komposisi ${ada.map((t) => TK[t]).join(" dan ")}`, `${nama}: tiga cara menebak komposisi tahun depan, diuji pada tahun yang sudah diketahui`);
  ada.forEach((t, i) => bab(l, { ket, u: data[t], t, no: i * 3 }));
  kesimpulan(l, { ket, ada, data, no: ada.length * 3 });
}

function bab(l, c) {
  const { ket, u, t, no } = c, kol = u.kolom, th = Object.keys(u.riwayat).map(Number).sort(), nm = (k) => NAMA[k] || k;
  l.bab(`Komposisi ${TK[t]}`, true);
  ket(`Bab ${no + 1} · Komposisi ${TK[t]} tiap tahun: berapa persen peserta di tiap kelompok. Target dibagi ke kelompok memakai komposisi ini.`);
  const lg = l.el("g"), kolom = th.map((y, i) => {
    const g = l.el("g"), x = 200 + i * 130;
    let atas = 470;
    kol.forEach((k, j) => {
      const h = u.riwayat[y][k] * 290;
      l.el("rect", { x, y: atas - h, width: 80, height: Math.max(h, 0.5), fill: `url(#pgV-${PAIR[j % 6]})`, stroke: "#fff", "stroke-width": 1 }, "", g);
      if (h > 16) l.teks(x + 40, atas - h / 2 + 4, pct(u.riwayat[y][k], 0), { uk: 11, tebal: true, warna: "#ffffff", anchor: "middle" }, g);
      atas -= h;
    });
    l.teks(x + 40, 490, String(y), { uk: 12, tebal: true, anchor: "middle" }, g);
    return g;
  });
  kol.forEach((k, j) => { l.el("rect", { x: 70, y: 180 + j * 26, width: 12, height: 12, rx: 3, fill: A[PAIR[j % 6]] }, "", lg); l.teks(90, 191 + j * 26, nm(k), { uk: 12, kelas: "mut" }, lg); });
  l.muncul(lg, 400);
  kolom.forEach((g, i) => l.bunyi("garis").tumbuh(g, 600, "bawah").tunggu(i === kolom.length - 1 ? 2600 : 400));
  sembunyi(l, lg, kolom);
  // bab 2: tiga cara
  l.bab(`Tiga cara menebak ${TK[t]}`, true);
  ket(`Bab ${no + 2} · Tiga cara menebak komposisi tahun depan. Setiap cara diuji: pura-pura belum tahu tahun terakhir, tebak, lalu cocokkan dengan yang sebenarnya.`);
  const kartuCara = Object.keys(CARA).map((k, i) => {
    const g = l.el("g", { "data-pop": 1 });
    kartu(l, PAIR[i], g, 14).ukur(60 + i * 290, 170, 270, 110);
    l.el("circle", { cx: 86 + i * 290, cy: 200, r: 14, fill: A[PAIR[i]] }, "", g);
    l.teks(86 + i * 290, 205, String(i + 1), { uk: 14, tebal: true, warna: "#ffffff", anchor: "middle" }, g);
    pas(l.teks(110 + i * 290, 205, CARA[k][0], { uk: 14, tebal: true }, g), 210);
    g.append(paragraf(l, 76 + i * 290, 238, CARA[k][1], 240, 12, { kelas: "mut" }).g);
    return g;
  });
  kartuCara.forEach((g, i) => l.bunyi("pop", i).muncul(g, 420, 8).tunggu(1200));
  const a = u.asal.at(-1), ct = u.contoh[a];
  ket(`Contoh tebakan untuk ${a + 1}, dari data sampai ${a}. Selisih terkecil terhadap yang sebenarnya paling tepat.`);
  const tb = l.el("g", { "data-pop": 1 }), kx = [80, 400, 530, 660, 790], tinggi = 52 + (kol.length + 1) * 26;
  kartu(l, "violet", tb, 14).ukur(60, 310, 840, tinggi);
  ["Kelompok", "Nyata", "Tahun lalu", "Rata-rata 3 th", "Tren"].forEach((h, i) => l.teks(kx[i], 338, h, { uk: 12, tebal: true, kelas: "mut", anchor: i ? "end" : "start" }, tb));
  kol.forEach((k, j) => [nm(k), pct(ct.nyata[k], 1), ...Object.keys(CARA).map((c) => pct(ct[c][k], 1))].forEach((x, i) =>
    l.teks(kx[i] + (i ? 0 : 0), 366 + j * 26, x, { uk: 13, tebal: i < 2, anchor: i ? "end" : "start", warna: i > 1 ? A[PAIR[i - 2]] : undefined }, tb)));
  l.bunyi("pop", 3).muncul(tb, 500, 8).tunggu(4500);
  sembunyi(l, kartuCara, tb);
  // bab 3: hasil uji
  l.bab(`Hasil uji ${TK[t]}`, true);
  ket(`Bab ${no + 3} · Hasil uji pada ${nf(u.asal.length)} tahun asal (${u.asal[0]} sampai ${a}). Batang pendek berarti tebakan dekat dengan kenyataan.`);
  const g1 = grup(l), g2 = grup(l), mk = Math.max(...u.langkah.flatMap((x) => [x.rata_kantor, x.rata_nasional]));
  const j1 = l.teks(60, 160, "Per kantor (dipakai membagi target ke kantor)", { uk: 13, tebal: true, warna: A.ungu });
  u.langkah.forEach((x, i) => batang(l, g1, 195 + i * 40, CARA[x.cara][0], x.rata_kantor, mk, x.cara === u.terbaik.kantor ? "hijau" : "ungu", `${pct(x.rata_kantor, 1)}${x.cara === u.terbaik.kantor ? "  terbaik" : ""}`,
    { tinggi: 20, tebal: x.cara === u.terbaik.kantor, warnaTeks: x.cara === u.terbaik.kantor ? A.hijau : undefined, pudar: x.cara !== u.terbaik.kantor }));
  const j2 = l.teks(60, 340, "Nasional (komposisi seluruh kantor)", { uk: 13, tebal: true, warna: A.biru });
  u.langkah.forEach((x, i) => batang(l, g2, 375 + i * 40, CARA[x.cara][0], x.rata_nasional, mk, x.cara === u.terbaik.nasional ? "hijau" : "biru", `${pct(x.rata_nasional, 1)}${x.cara === u.terbaik.nasional ? "  terbaik" : ""}`,
    { tinggi: 20, tebal: x.cara === u.terbaik.nasional, warnaTeks: x.cara === u.terbaik.nasional ? A.hijau : undefined, pudar: x.cara !== u.terbaik.nasional }));
  l.muncul(j1, 350, 4);
  tampil(l, g1, 1100).tunggu(500);
  l.muncul(j2, 350, 4);
  tampil(l, g2, 1100).tunggu(4200);
  sembunyi(l, g1.gb, g1.gt, g2.gb, g2.gt, j1, j2);
}

function kesimpulan(l, c) {
  const { ket, ada, data, no } = c;
  l.bab("Kesimpulan", true);
  ket(`Bab ${no + 1} · Cara terbaik per kantor menentukan apakah komposisi tahun lalu masih cukup untuk membagi target.`);
  const gs = ada.map((t, i) => {
    const u = data[t], g = l.el("g", { "data-pop": 1 }), y = 170 + i * 130, tb = u.terbaik.kantor;
    kartu(l, u.cukup ? "hijau" : "kuning", g, 14).ukur(80, y, 800, 112);
    l.teks(104, y + 34, `Komposisi ${TK[t]}`, { uk: 16, tebal: true }, g);
    const a = u.langkah.find((x) => x.cara === "terakhir"), b = u.langkah.find((x) => x.cara === tb);
    g.append(paragraf(l, 104, y + 62, u.cukup ? `Komposisi tahun lalu paling tepat per kantor (selisih ${pct(a.rata_kantor, 1)}), jadi tetap dipakai untuk membagi target.`
      : `${CARA[tb][0]} sedikit lebih tepat per kantor (${pct(b.rata_kantor, 1)} lawan ${pct(a.rata_kantor, 1)} untuk komposisi tahun lalu). Selisihnya kecil, komposisi tahun lalu tetap dipakai sampai diputuskan lain.`, 740, 13, { kelas: "mut" }).g);
    return g;
  });
  gs.forEach((g, i) => l.bunyi("pop", i).muncul(g, 450, 8).tunggu(2200));
  l.tunggu(3500);
}
