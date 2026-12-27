// Catatan data di halaman dan pop up definisi serta metode.
import { state } from "../state.js";
import { METRIK } from "../calc.js";
import { nf, esc } from "../fmt.js";
import { icon, PASTEL, setAccent } from "./icons.js";

const $ = (id) => document.getElementById(id);

const catatan = () => {
  const d = state.data.dibuang, n = state.data.baris.length;
  return [
    `Sumber data TK dan iuran: berkas data_per_bulan_perusahaan_aktif_only.xlsx, hasil query mis.mis_rkp_perusahaan dengan kondisi aktif = Y (hanya perusahaan aktif) per bulan, segmen, wilayah, dan skala usaha. Data bersifat internal dan tidak bersumber dari LPP. Berkas memuat ${nf(d.asal)} baris untuk periode Januari 2016 sampai Desember 2026 dan dikonversi menjadi data.json melalui scripts/ekspor_bulanan.py.`,
    `Sebanyak ${nf(d.nol)} baris yang seluruh nilainya nol tidak dimuat, sehingga tersisa ${nf(n)} baris. Pengecualian ini tidak mengubah jumlah.`,
    "Skala usaha yang kosong atau NULL dikelompokkan ke kode 0, sesuai query sumber. Dengan demikian kode 0 memuat BPU, PMI, dan sebagian PU yang tidak memiliki kode skala. Kode 1 sampai 5 mengikuti label pada halaman Komposisi TK Aktif (LPP 2025 Tabel III.8); sebagian BPU pada berkas ini juga memiliki kode 1 sampai 4.",
    "Berkas tidak memuat segmen Jasa Konstruksi (Jakon), sama seperti halaman Komposisi TK Aktif.",
    "TK keluar dan penerimaan iuran meningkat sepanjang tahun dan kembali dimulai dari awal setiap Januari, sehingga diperlakukan sebagai nilai kumulatif sejak Januari. Sifat kumulatif ini merupakan kesimpulan dari pola data dan tidak dinyatakan dalam berkas. Penyajian \"Per bulan\" menghitung selisih antarbulan dari nilai kumulatif tersebut (Januari dipakai apa adanya).",
    "Nilai kumulatif tidak selalu meningkat. Total nasional TK keluar menurun dibandingkan bulan sebelumnya pada Maret 2016 (JKK dan JHT), Mei dan Juli 2016 (JP), serta Oktober 2021 (JKK), sehingga selisih bulanannya bernilai negatif pada bulan-bulan tersebut.",
    "Lonjakan Desember 2016: total TK aktif JKK nasional meningkat dari 9.580.104 (November 2016) menjadi 14.334.401 (Desember 2016), dan TK keluar JKK dari 20.667 menjadi 5.567.996. Penyebabnya tidak tercantum dalam berkas, sehingga garis tahun 2016 sebelum Desember tidak sebanding dengan tahun lainnya.",
    "Data bulan terakhir (Desember 2026) kemungkinan belum final karena bulan tersebut masih berjalan pada saat data diambil.",
    "Kode wilayah 1 sampai 11 berturut-turut adalah kanwil Sumbagut, Sumbagsel, DKI Jakarta, Jawa Barat, Jateng & DIY, Jawa Timur, Kalimantan, Sulawesi Maluku, Sumbarriau, Banten, dan Banuspa (pemetaan telah dikonfirmasi pemilik data; berkas hanya memuat kode). TK aktif JKK Desember 2026 per kanwil pada halaman ini 2 sampai 4 persen lebih besar daripada halaman Komposisi TK Aktif, kecuali Sumbarriau (sekitar 12 persen). Selisih tersebut belum dijelaskan.",
    "Kode wilayah 12 (tanpa label) baru muncul pada April 2023, mencapai puncak pada September 2024 (308.688 TK aktif JKK), lalu menurun menjadi 146 pada Desember 2026. Kategori \"Tanpa kode wilayah\" hanya berisi satu baris (Desember 2018). Asal keduanya tidak dijelaskan dalam berkas.",
    "Data piutang (berkas detil_per_bulan_dengan_piutang.xlsx, tabel detil_piutang_inv dengan kondisi aktif = Y) telah direkonsiliasi dengan data ini. Bagian RKP-nya identik (selisih hanya berasal dari pembulatan desimal). Kode skala usaha pada data piutang yang berbentuk teks dipetakan menjadi BESAR = 1, MENENGAH = 2, KECIL = 3, MIKRO = 4, dan NON ASN = 5 (pemetaan dikonfirmasi pemilik data), lalu digabungkan per bulan, wilayah, dan skala. Seluruh 2.805 kombinasi bulan, wilayah, dan skala pada piutang memiliki pasangan dalam data RKP.",
    "Piutang tidak memiliki kode segmen sehingga filter segmen tidak berlaku untuk indikator piutang. Datanya tersedia pada November 2020, November dan Desember 2021, Desember 2022, serta Januari 2023 sampai November 2026 (51 bulan); bulan lainnya kosong dan tidak bernilai nol. Kolektibilitas mengikuti query sumber berdasarkan umur piutang: 1 sampai 3 lancar, lebih dari 3 sampai 6 kurang lancar, lebih dari 6 sampai 12 macet, dan lebih dari 12 diragukan. Satuan umur tidak tercantum dalam berkas. Nilai piutang plus denda dihitung dari kolom piutang dan denda, dan tidak berselisih dengan kolom total pada berkas.",
    "Satu baris piutang September 2024 (wilayah 2, skala 0, lancar) tercatat dua kali dalam berkas karena penggabungan tanpa segmen (untuk BPU dan TKI). Baris tersebut dihitung satu kali.",
    "Analisis otomatis (kartu analisis dan tabel rincian) dihitung di peramban dari data ini dan filter yang aktif. Sumbangan adalah perubahan suatu anggota dibagi total bulan yang sama pada tahun lalu. Anomali bulanan membandingkan perubahan bulanan dengan median perubahan bulanan. Seluruh keluaran bersifat deskriptif dan tidak menjelaskan penyebab.",
    "Penerimaan iuran pada berkas memiliki desimal (sen) dan dibulatkan ke rupiah penuh pada halaman ini.",
  ];
};

export function renderNotes() {
  $("catatan").innerHTML = catatan().map((t) => `<li>${esc(t)}</li>`).join("");
}

export function initInfo() {
  const close = () => { try { $("dlg").close(); } catch { $("dlg").removeAttribute("open"); } };
  $("dx").addEventListener("click", close);
  $("dlg").addEventListener("click", (e) => { if (e.target === $("dlg")) close(); });
  $("dlg").addEventListener("close", () => setAccent(PASTEL.ungu));
  $("btn-metode").addEventListener("click", () => {
    setAccent(PASTEL.ungu);
    $("di").innerHTML = icon("clip");
    $("dt").textContent = "Definisi dan metode";
    $("dp").textContent = "Cakupan indikator dan metode perhitungan";
    $("db").innerHTML = `<h4>Indikator</h4><ul class="notes">${METRIK.map((m) => `<li><b>${esc(m.nama)}</b>: ${esc(m.ket)}</li>`).join("")}</ul>` +
      "<h4>Metode</h4><ul class=\"notes\"><li>Angka adalah jumlah seluruh baris data yang sesuai dengan filter segmen, wilayah, dan skala usaha, per bulan.</li>" +
      "<li>Setiap garis mewakili satu tahun. Sumbu horizontal berisi Januari sampai Desember sehingga seluruh tahun dapat dibandingkan pada bulan yang sama.</li>" +
      "<li>Tampilan dasbor menggunakan angka ringkas, sedangkan tooltip, jendela rincian, dan CSV menggunakan angka lengkap.</li>" +
      "<li>Definisi resmi indikator tidak tersedia dalam berkas; keterangan di atas hanya menjelaskan isi kolom.</li></ul>";
    try { $("dlg").showModal(); } catch { $("dlg").setAttribute("open", ""); }
    $("dx").focus();
  });
}
