"""Tulis ulang data/manifest.json dan data/bundle.json (semua rekaman dalam satu berkas) dari isi folder data/.

Pemakaian:
    python3 scripts/build_manifest.py          # tulis manifest
    python3 scripts/build_manifest.py --check  # gagal bila manifest belum mutakhir
"""
import sys

from datalib import BUNDLE, MANIFEST, build_bundle, build_manifest, load_json, write_bundle, write_json


def main():
    fresh = build_manifest()
    if "--check" in sys.argv:
        try:
            current = load_json(MANIFEST)
        except FileNotFoundError:
            current = None
        try:
            bundle = load_json(BUNDLE)
        except FileNotFoundError:
            bundle = None
        if current != fresh or bundle != build_bundle(fresh):
            print("manifest.json atau bundle.json belum mutakhir: jalankan python3 scripts/build_manifest.py")
            return 1
        print("manifest.json dan bundle.json mutakhir")
        return 0
    write_json(MANIFEST, fresh)
    write_bundle(build_bundle(fresh))
    total = sum(len(v) for v in fresh["indikator"].values())
    print(f"manifest.json dan bundle.json ditulis: {total} rekaman, {len(fresh['indikator'])} indikator")
    return 0


if __name__ == "__main__":
    sys.exit(main())
