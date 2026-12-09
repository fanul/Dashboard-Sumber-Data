#!/bin/sh
# Periksa sintaks semua modul JS di web/js (node --check). Gagal bila satu file tidak bisa diurai browser.
cd "$(dirname "$0")/.." || exit 1
gagal=0
for f in $(git ls-files 'web/js/*.js'); do
  node --check --input-type=module < "$f" >/dev/null 2>&1 || { echo "Sintaks salah: $f"; gagal=1; }
done
[ "$gagal" = 0 ] && echo "Semua modul JS bisa diurai"
exit $gagal
