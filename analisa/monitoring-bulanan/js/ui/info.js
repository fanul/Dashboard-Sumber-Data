// Catatan data di halaman dan pop up definisi serta metode.
import { state } from "../state.js";
import { METRIK } from "../calc.js";
import { nf, esc } from "../fmt.js";
import { icon, PASTEL, setAccent } from "./icons.js";

const $ = (id) => document.getElementById(id);

const catatan = () => {
  const d = state.data.dibuang, n = state.data.baris.length;
  return [
    `Sumber: file data_per_bulan.xlsx (data internal per bulan, segmen, wilayah, dan skala usaha), bukan LPP. Isinya ${nf(d.asal)} baris, Januari 2016 sampai Desember 2026. Diubah ke data.json oleh scripts/ekspor_bulanan.py.`,
    `${nf(d.bulan_null)} baris tanpa bulan (bernilai NULL, semua angkanya nol) dan ${nf(d.nol)} baris yang semua angkanya nol tidak dimuat. Tersisa ${nf(n)} baris; jumlah tidak berubah.`,
    "TK keluar dan penerimaan iuran di data naik sepanjang tahun lalu mulai dari awal lagi tiap Januari, jadi tampaknya kumulatif dari Januari. File tidak menuliskannya, ini kesimpulan dari polanya. Pemilih Penyajian \"Per bulan\" menghitung selisih bulan ke bulan dari angka kumulatif itu (Januari dipakai apa adanya).",
    "Pola kumulatif itu tidak selalu naik: total nasional TK keluar turun dari bulan sebelumnya pada Maret 2016, Juli 2016, Juli 2019, dan Oktober 2021, sehingga selisih bulanannya negatif pada bulan itu.",
    "Lonjakan Desember 2016: total TK aktif JKK nasional naik dari 9.994.481 (November 2016) ke 22.721.024 (Desember 2016), dan TK keluar JKK dari 37.888 ke 6.972.277. Penyebabnya tidak ada di file, jadi garis 2016 tidak sebanding sebelum Desember.",
    "Bulan terakhir (Desember 2026) kemungkinan belum final karena bulan masih berjalan saat data diambil; nilai TK aktifnya bisa berubah.",
    "Kode wilayah 1 sampai 11 tidak diberi nama di file. Padanannya dengan kanwil (misalnya 3 dengan DKI Jakarta) hanya dugaan dari urutan dan besar angkanya: TK aktif JKK Desember 2026 per kode di sini 2 sampai 4 persen lebih besar daripada kanwil berurutan sama di halaman Komposisi TK Aktif, kecuali kode 9 (sekitar 12 persen). Belum dikonfirmasi.",
    "Kode wilayah 12 baru muncul April 2023 dan angkanya mengecil menjadi sangat kecil pada 2026. \"Tanpa kode wilayah\" hanya muncul pada 2018 (puncaknya Agustus 2018: 718.171 TK aktif JKK). Asal keduanya tidak dijelaskan di file.",
    "Label skala usaha 1 sampai 5 mengikuti halaman Komposisi TK Aktif (LPP 2025 Tabel III.8). Di file ini sebagian BPU juga punya kode 1 sampai 4, dan sebagian baris tanpa kode skala ditampilkan sebagai \"Tanpa kode skala\"; halaman Komposisi menggabungkannya ke kode 0, di sini tidak digabung.",
    "\"Semua segmen\" ikut memuat Jasa Konstruksi (Jakon) bila ada nilainya, sedangkan halaman Komposisi TK Aktif tidak memuat Jakon, jadi total keduanya bisa berbeda. Pilih segmen untuk memisahkan.",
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
