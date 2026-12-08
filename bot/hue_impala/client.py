"""Klien REST API publik Hue (/api/v1) untuk menjalankan query Impala.

Alurnya sama dengan Editor > Impala di layar, tanpa klik:
    token/auth -> editor/execute/impala -> editor/check_status (ulang)
    -> editor/fetch_result_data (per halaman) -> editor/close_statement
Hanya memakai pustaka standar Python.
"""
import json
import time
import urllib.error
import urllib.parse
import urllib.request

from .sqltext import flatten

DONE = {"available", "success"}
FAILED = {"failed", "expired", "canceled", "cancelled", "closed"}


class HueError(RuntimeError):
    pass


class HueClient:
    def __init__(self, settings, timeout=120, poll_seconds=2, page_rows=1000):
        self.s = settings
        self.timeout = timeout
        self.poll_seconds = poll_seconds
        self.page_rows = page_rows
        self.token = None

    # -- HTTP -------------------------------------------------------------
    def _post(self, path, data, auth=True):
        body = urllib.parse.urlencode(data).encode()
        req = urllib.request.Request(self.s.api + path, data=body, method="POST")
        req.add_header("Content-Type", "application/x-www-form-urlencoded")
        if auth:
            req.add_header("Authorization", f"Bearer {self.token}")
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                payload = json.loads(resp.read().decode("utf-8") or "{}")
        except urllib.error.HTTPError as e:
            detail = e.read().decode("utf-8", "replace")[:300]
            raise HueError(f"{path} gagal (HTTP {e.code}): {detail}") from None
        if isinstance(payload, dict) and payload.get("status", 0) not in (0, None):
            raise HueError(f"{path} ditolak Hue: {payload.get('message') or payload}")
        return payload

    # -- Langkah ----------------------------------------------------------
    def login(self):
        out = self._post("/token/auth/", {"username": self.s.user,
                                           "password": self.s.password}, auth=False)
        self.token = out.get("access")
        if not self.token:
            raise HueError("Login Hue gagal: token tidak diberikan")

    def execute(self, sql, database=None):
        data = {"statement": flatten(sql)}
        if database:
            data["database"] = database
        out = self._post("/editor/execute/impala", data)
        op = out.get("history_uuid")
        if not op:
            raise HueError(f"Hue tidak mengembalikan history_uuid: {out}")
        return op

    def wait(self, op, max_wait=3600):
        start = time.monotonic()
        while True:
            qs = self._post("/editor/check_status", {"operationId": op}).get("query_status", {})
            state = str(qs.get("status", "")).lower()
            if state in DONE:
                return qs
            if state in FAILED:
                raise HueError(f"Query berhenti dengan status {state}: {qs.get('message', '')}")
            if time.monotonic() - start > max_wait:
                raise HueError(f"Query belum selesai setelah {max_wait} detik")
            time.sleep(self.poll_seconds)

    def fetch_all(self, op):
        """Ambil semua baris, halaman demi halaman. Kembalikan (kolom, baris)."""
        columns, rows, first = [], [], True
        while True:
            res = self._post("/editor/fetch_result_data", {
                "operationId": op, "rows": self.page_rows,
                "startOver": "true" if first else "false"}).get("result", {})
            if first:
                columns = [m.get("name", f"kolom_{i + 1}") for i, m in enumerate(res.get("meta", []))]
            batch = res.get("data") or []
            rows.extend(batch)
            first = False
            if not res.get("has_more") or not batch:
                return columns, rows

    def close(self, op):
        try:
            self._post("/editor/close_statement", {"operationId": op})
        except HueError:
            pass  # menutup statement hanya merapikan sesi; kegagalannya tidak fatal

    def run(self, sql, database=None):
        """Jalankan satu query dan kembalikan (kolom, baris)."""
        if not self.token:
            self.login()
        op = self.execute(sql, database)
        try:
            qs = self.wait(op)
            if qs.get("has_result_set") is False:
                return [], []
            return self.fetch_all(op)
        finally:
            self.close(op)
