"""macOS: satu LaunchAgent per tugas di ~/Library/LaunchAgents.

launchd menjalankan tugas yang terlewat saat laptop tidur begitu laptop bangun.
"""
import glob
import os
import plistlib
import subprocess

from .model import ENTRY, ROOT

PREFIX = "id.botimpala."
AGENTS = os.path.expanduser("~/Library/LaunchAgents")


def label(tugas):
    return PREFIX + tugas.nama


def plist_path(nama):
    return os.path.join(AGENTS, f"{PREFIX}{nama}.plist")


def kalender(tugas):
    dasar = {"Hour": tugas.jam, "Minute": tugas.menit}
    if tugas.setiap == "minggu":
        return [{**dasar, "Weekday": h} for h in tugas.hari]
    if tugas.setiap == "bulan":
        return [{**dasar, "Day": t} for t in tugas.tanggal]
    return [dasar]


def plist(tugas, python):
    log = os.path.join(ROOT, "logs", "launchd")
    return {
        "Label": label(tugas),
        "ProgramArguments": [python, ENTRY, "jalankan", tugas.nama],
        "WorkingDirectory": ROOT,
        "StartCalendarInterval": kalender(tugas),
        "StandardOutPath": os.path.join(log, f"{tugas.nama}.out.log"),
        "StandardErrorPath": os.path.join(log, f"{tugas.nama}.err.log"),
        "RunAtLoad": False,
    }


def render(daftar, python):
    return "\n".join(f"# {plist_path(t.nama)}\n{plistlib.dumps(plist(t, python)).decode()}"
                     for t in daftar)


def _domain():
    return f"gui/{os.getuid()}"


def terpasang():
    return sorted(os.path.basename(p)[len(PREFIX):-len(".plist")]
                  for p in glob.glob(os.path.join(AGENTS, PREFIX + "*.plist")))


def lepas():
    for nama in terpasang():
        path = plist_path(nama)
        subprocess.run(["launchctl", "bootout", _domain(), path], capture_output=True)
        os.remove(path)
        print(f"- {nama} dilepas")


def pasang(daftar, python):
    lepas()
    os.makedirs(AGENTS, exist_ok=True)
    os.makedirs(os.path.join(ROOT, "logs", "launchd"), exist_ok=True)
    for t in daftar:
        path = plist_path(t.nama)
        with open(path, "wb") as f:
            plistlib.dump(plist(t, python), f)
        subprocess.run(["launchctl", "bootstrap", _domain(), path], check=True)
        print(f"+ {t.nama}: {t.ringkas()}")
