"""Pengaturan bot: dibaca dari file .env lokal (tidak ikut git) dan variabel lingkungan.

Kunci yang dipakai:
    HUE_URL       alamat Hue, misalnya https://butik.bpjsketenagakerjaan.go.id
    HUE_USER      nama pengguna Hue
    HUE_PASSWORD  kata sandi Hue
    HUE_EXPORT_DIR  folder hasil, bawaan exports/ di akar repo
"""
import os
from dataclasses import dataclass

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ENV_FILE = os.path.join(ROOT, ".env")


def read_env_file(path=ENV_FILE):
    """Baca KUNCI=nilai per baris; baris kosong dan komentar (#) dilewati."""
    values = {}
    if not os.path.exists(path):
        return values
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            values[key.strip()] = val.strip().strip('"').strip("'")
    return values


@dataclass(frozen=True)
class Settings:
    base_url: str
    user: str
    password: str
    export_dir: str

    @property
    def api(self):
        return self.base_url.rstrip("/") + "/api/v1"


def load_settings():
    """Variabel lingkungan menang atas .env, supaya bisa ditimpa saat dijadwalkan."""
    env = {**read_env_file(), **os.environ}
    base = env.get("HUE_URL", "https://butik.bpjsketenagakerjaan.go.id")
    # API publik Hue ada di akar domain, bukan di bawah /hue.
    if base.rstrip("/").endswith("/hue"):
        base = base.rstrip("/")[: -len("/hue")]
    missing = [k for k in ("HUE_USER", "HUE_PASSWORD") if not env.get(k)]
    if missing:
        raise SystemExit(f"Isi {', '.join(missing)} di {ENV_FILE} (lihat .env.example)")
    export_dir = env.get("HUE_EXPORT_DIR") or os.path.join(ROOT, "exports")
    return Settings(base, env["HUE_USER"], env["HUE_PASSWORD"], export_dir)
