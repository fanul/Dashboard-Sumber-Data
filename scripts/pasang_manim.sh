#!/usr/bin/env bash
# Memasang Manim (animasi di pop up naskah) di .venv-manim, terpisah dari .venv server.
# Butuh ffmpeg; di macOS juga cairo, pango, dan pkg-config (brew install ffmpeg cairo pango pkg-config). LaTeX tidak perlu.
set -euo pipefail
cd "$(dirname "$0")/.."
if ! command -v ffmpeg >/dev/null; then
  echo "ffmpeg belum ada. macOS: brew install ffmpeg cairo pango pkg-config" >&2
  exit 1
fi
[ -x .venv-manim/bin/python ] || python3 -m venv .venv-manim
.venv-manim/bin/python -m pip install -q --disable-pip-version-check -r requirements-animasi.txt
.venv-manim/bin/manim --version
echo "Manim siap. Tombol 'Putar animasi' di pop up naskah sekarang bisa dipakai."
