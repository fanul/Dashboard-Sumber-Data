"""Linux: satu blok bertanda di crontab pengguna; baris lain di crontab tidak disentuh."""
import shlex
import subprocess

from .model import ENTRY, ROOT

AWAL = "# >>> bot-impala (dikelola jadwal.py, jangan diedit) >>>"
AKHIR = "# <<< bot-impala <<<"


def waktu(tugas):
    """Lima kolom cron: menit jam tanggal bulan hari."""
    tanggal = ",".join(map(str, tugas.tanggal)) if tugas.setiap == "bulan" else "*"
    hari = ",".join(map(str, tugas.hari)) if tugas.setiap == "minggu" else "*"
    return f"{tugas.menit} {tugas.jam} {tanggal} * {hari}"


def baris(tugas, python):
    cmd = " ".join(shlex.quote(a) for a in (python, ENTRY, "jalankan", tugas.nama))
    return f"{waktu(tugas)} cd {shlex.quote(ROOT)} && {cmd} >/dev/null 2>&1  # {tugas.nama}"


def blok(daftar, python):
    return "\n".join([AWAL, *(baris(t, python) for t in daftar), AKHIR])


def render(daftar, python):
    return blok(daftar, python)


def _baca():
    hasil = subprocess.run(["crontab", "-l"], capture_output=True, text=True)
    return hasil.stdout if hasil.returncode == 0 else ""


def _tanpa_blok(teks):
    out, di_blok = [], False
    for line in teks.splitlines():
        if line.strip() == AWAL:
            di_blok = True
        elif line.strip() == AKHIR:
            di_blok = False
        elif not di_blok:
            out.append(line)
    return "\n".join(out).rstrip()


def _tulis(teks):
    subprocess.run(["crontab", "-"], input=teks.strip() + "\n", text=True, check=True)


def terpasang():
    nama, di_blok = [], False
    for line in _baca().splitlines():
        if line.strip() in (AWAL, AKHIR):
            di_blok = line.strip() == AWAL
        elif di_blok and "# " in line:
            nama.append(line.rsplit("# ", 1)[1].strip())
    return nama


def lepas():
    _tulis(_tanpa_blok(_baca()))
    print("- blok bot-impala dihapus dari crontab")


def pasang(daftar, python):
    sisa = _tanpa_blok(_baca())
    _tulis(f"{sisa}\n{blok(daftar, python)}" if sisa else blok(daftar, python))
    for t in daftar:
        print(f"+ {t.nama}: {t.ringkas()}")
