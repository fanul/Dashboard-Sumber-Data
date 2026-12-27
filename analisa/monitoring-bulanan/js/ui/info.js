// Catatan data di halaman dan pop up definisi serta metode.
import { state } from "../state.js";
import { METRIK } from "../calc.js";
import { nf, esc } from "../fmt.js";
import { icon, PASTEL, setAccent } from "./icons.js";

const $ = (id) => document.getElementById(id);

const catatan = () => {
  const d = state.data.dibuang, n = state.data.baris.length;
  return [
    `Sumber: file data_per_bulan_perusahaan_aktif_only.xlsx, hasil query mis.mis_rkp_perusahaan dengan aktif = Y (hanya perusahaan aktif) per bulan, segmen, wilayah, dan skala usaha. Data internal, bukan LPP. Isinya ${nf(d.asal)} baris, Januari 2016 sampai Desember 2026; diubah ke data.json oleh scripts/ekspor_bulanan.py.`,
    `${nf(d.nol)} baris yang semua angkanya nol tidak dimuat. Tersisa ${nf(n)} baris; jumlah tidak berubah.`,
    "Skala usaha kosong atau NULL dimasukkan ke kode 0, sama dengan query sumber. Karena itu kode 0 berisi BPU, PMI, dan sebagian PU yang tidak punya kode skala. Kode 1 sampai 5 mengikuti label halaman Komposisi TK Aktif (LPP 2025 Tabel III.8); sebagian BPU di file ini juga punya kode 1 sampai 4.",
    "File tidak memuat segmen Jasa Konstruksi (Jakon), sama dengan halaman Komposisi TK Aktif.",
    "TK keluar dan penerimaan iuran di data naik sepanjang tahun lalu mulai dari awal lagi tiap Januari, jadi tampaknya kumulatif dari Januari. File tidak menuliskannya, ini kesimpulan dari polanya. Pemilih Penyajian \"Per bulan\" menghitung selisih bulan ke bulan dari angka kumulatif itu (Januari dipakai apa adanya).",
    "Pola kumulatif itu tidak selalu naik: total nasional TK keluar turun dari bulan sebelumnya pada Maret 2016 (JKK dan JHT), Mei 2016 dan Juli 2016 (JP), serta Oktober 2021 (JKK), sehingga selisih bulanannya negatif pada bulan itu.",
    "Lonjakan Desember 2016: total TK aktif JKK nasional naik dari 9.580.104 (November 2016) ke 14.334.401 (Desember 2016), dan TK keluar JKK dari 20.667 ke 5.567.996. Penyebabnya tidak ada di file, jadi garis 2016 tidak sebanding sebelum Desember.",
    "Bulan terakhir (Desember 2026) kemungkinan belum final karena bulan masih berjalan saat data diambil; nilainya bisa berubah.",
    "Kode wilayah 1 sampai 11 tidak diberi nama di file. Padanannya dengan kanwil (misalnya 3 dengan DKI Jakarta) hanya dugaan dari urutan dan besar angkanya: TK aktif JKK Desember 2026 per kode di sini 2 sampai 4 persen lebih besar daripada kanwil berurutan sama di halaman Komposisi TK Aktif, kecuali kode 9 (sekitar 12 persen). Belum dikonfirmasi.",
    "Kode wilayah 12 baru muncul April 2023, puncaknya September 2024 (308.688 TK aktif JKK), lalu mengecil menjadi 146 pada Desember 2026. \"Tanpa kode wilayah\" hanya satu baris (Desember 2018). Asal keduanya tidak dijelaskan di file.",
    "Data piutang (file detil_per_bulan_dengan_piutang.xlsx) sudah dicocokkan tetapi tidak dimuat. Bagian RKP-nya sama persis dengan file ini (selisih hanya pembulatan desimal), namun bagian piutangnya tidak bisa digabung: kode skala usaha di tabel piutang berupa teks (BESAR, MENENGAH, KECIL, MIKRO, NON ASN) bukan kode 1 sampai 5, dan tabel itu tidak punya kode segmen.",
    "Penerimaan iuran di file berdesimal (sen); di sini dibulatkan ke rupiah penuh.",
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
    $("dp").textContent = "Apa yang digambar dan bagaimana angkanya dihitung";
    $("db").innerHTML = `<h4>Indikator</h4><ul class="notes">${METRIK.map((m) => `<li><b>${esc(m.nama)}</b>: ${esc(m.ket)}</li>`).join("")}</ul>` +
      "<h4>Metode</h4><ul class=\"notes\"><li>Angka adalah jumlah semua baris data yang cocok dengan filter segmen, wilayah, dan skala usaha, per bulan.</li>" +
      "<li>Satu garis mewakili satu tahun; sumbu x adalah Januari sampai Desember sehingga tahun bisa dibandingkan pada bulan yang sama.</li>" +
      "<li>Dasbor memakai angka ringkas; tooltip, pop up, dan CSV memakai angka lengkap.</li>" +
      "<li>Definisi resmi indikator tidak ada di file; keterangan di atas hanya menjelaskan isi kolomnya.</li></ul>";
    try { $("dlg").showModal(); } catch { $("dlg").setAttribute("open", ""); }
    $("dx").focus();
  });
}
