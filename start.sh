#!/usr/bin/env bash
# Menjalankan aplikasi Simulasi Target secara lokal (macOS dan Linux).
set -euo pipefail
cd "$(dirname "$0")"
PORT="${PORT:-8765}"

if [ ! -x .venv/bin/python ]; then
  echo "Menyiapkan lingkungan Python (.venv)..."
  python3 -m venv .venv
fi
.venv/bin/python -m pip install -q --disable-pip-version-check -r requirements.txt

if [ ! -f sumber_data.xlsx ]; then
  echo "Peringatan: sumber_data.xlsx tidak ditemukan. Halaman Breakdown butuh file ini (lihat README.md)."
fi

if [ ! -x .venv-manim/bin/manim ]; then
  echo "Info: animasi naskah belum aktif. Pasang sekali dengan scripts/pasang_manim.sh."
fi

URL="http://localhost:${PORT}/"
echo "Aplikasi berjalan di ${URL} (tekan Ctrl+C untuk berhenti)"
( sleep 2; command -v open >/dev/null && open "$URL" || command -v xdg-open >/dev/null && xdg-open "$URL" ) >/dev/null 2>&1 &
exec .venv/bin/python -m uvicorn simtarget.api.app:app --host 127.0.0.1 --port "$PORT"
