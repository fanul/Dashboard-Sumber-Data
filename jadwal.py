"""Titik masuk penjadwal; bisa dipanggil dari folder mana pun (launchd, cron, Task Scheduler).

Bantuan: python3 jadwal.py --help
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from bot.jadwal.cli import main  # noqa: E402

if __name__ == "__main__":
    sys.exit(main())
