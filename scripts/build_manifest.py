"""Tulis ulang data/manifest.json dari isi folder data/.

Pemakaian:
    python3 scripts/build_manifest.py          # tulis manifest
    python3 scripts/build_manifest.py --check  # gagal bila manifest belum mutakhir
"""
import sys

from datalib import MANIFEST, build_manifest, load_json, write_json


def main():
    fresh = build_manifest()
    if "--check" in sys.argv:
        try:
            current = load_json(MANIFEST)
        except FileNotFoundError:
            current = None
        if current != fresh:
            print("manifest.json belum mutakhir: jalankan python3 scripts/build_manifest.py")
            return 1
        print("manifest.json mutakhir")
        return 0
    write_json(MANIFEST, fresh)
    total = sum(len(v) for v in fresh["indikator"].values())
    print(f"manifest.json ditulis: {total} rekaman, {len(fresh['indikator'])} indikator")
    return 0


if __name__ == "__main__":
    sys.exit(main())
