@echo off
rem Menjalankan aplikasi Simulasi Target secara lokal (Windows).
setlocal
cd /d "%~dp0"
if "%PORT%"=="" set PORT=8765

if not exist ".venv\Scripts\python.exe" (
  echo Menyiapkan lingkungan Python (.venv)...
  py -3 -m venv .venv 2>nul || python -m venv .venv
)
".venv\Scripts\python.exe" -m pip install -q --disable-pip-version-check -r requirements.txt
if errorlevel 1 (
  echo Gagal memasang paket Python. Periksa koneksi internet atau proxy.
  pause
  exit /b 1
)

if not exist "sumber_data.xlsx" echo Peringatan: sumber_data.xlsx tidak ditemukan. Halaman Breakdown butuh file ini.
if not exist ".venv-manim\Scripts\manim.exe" echo Info: animasi naskah belum aktif. Lihat README bagian Animasi.

echo Aplikasi berjalan di http://localhost:%PORT%/ (tutup jendela ini untuk berhenti)
start "" "http://localhost:%PORT%/"
".venv\Scripts\python.exe" -m uvicorn simtarget.api.app:app --host 127.0.0.1 --port %PORT%
endlocal
