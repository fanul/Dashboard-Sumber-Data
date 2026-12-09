"""Pastikan setiap file kode di repo tidak lebih dari 200 baris.

Pemakaian: python3 scripts/check_loc.py [batas]
Yang diperiksa: .html, .css, .js, .py, dan .yml yang dilacak git (bukan data/); jalankan setelah git add.
"""
import subprocess
import sys

from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

EXT = (".html", ".css", ".js", ".py", ".yml", ".yaml")


def tracked_files():
    out = subprocess.run(["git", "ls-files", "--cached"],
                         cwd=ROOT, capture_output=True, text=True, check=True).stdout
    return [f for f in out.splitlines() if f.endswith(EXT) and not f.startswith(("data/", ".trail/"))]


def main():
    limit = int(sys.argv[1]) if len(sys.argv) > 1 else 200
    over = []
    for rel in tracked_files():
        with open(f"{ROOT}/{rel}", encoding="utf-8") as f:
            n = sum(1 for _ in f)
        if n > limit:
            over.append((n, rel))
    for n, rel in sorted(over, reverse=True):
        print(f"x {rel}: {n} baris (batas {limit})")
    print(f"{len(over)} file melewati {limit} baris")
    return 1 if over else 0


if __name__ == "__main__":
    sys.exit(main())
