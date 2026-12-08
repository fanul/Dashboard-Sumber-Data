"""Uji alur bot terhadap server Hue tiruan di localhost (tanpa jaringan kantor).

Jalankan: python3 -m unittest tests.test_hue_impala
"""
import json
import os
import tempfile
import threading
import unittest
import urllib.parse
import zipfile
from http.server import BaseHTTPRequestHandler, HTTPServer
from unittest import mock

from bot.hue_impala.__main__ import main

ROWS = [[i, f"kantor {i}", i * 1.5] for i in range(25)]


class FakeHue(BaseHTTPRequestHandler):
    polls = 0
    sql = None

    def log_message(self, *a):
        pass

    def _reply(self, obj, code=200):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0))
        form = {k: v[0] for k, v in urllib.parse.parse_qs(self.rfile.read(n).decode()).items()}
        path = self.path
        if path == "/api/v1/token/auth/":
            ok = form.get("username") == "uji" and form.get("password") == "rahasia"
            return self._reply({"access": "tok"} if ok else {"detail": "salah"}, 200 if ok else 401)
        if self.headers.get("Authorization") != "Bearer tok":
            return self._reply({"detail": "no auth"}, 401)
        if path == "/api/v1/editor/execute/impala":
            FakeHue.sql = form["statement"]
            return self._reply({"status": 0, "history_uuid": "op-1", "handle": {}})
        if path == "/api/v1/editor/check_status":
            FakeHue.polls += 1
            state = "running" if FakeHue.polls < 2 else "available"
            return self._reply({"status": 0, "query_status": {"status": state, "has_result_set": True}})
        if path == "/api/v1/editor/fetch_result_data":
            size = int(form["rows"])
            start = 0 if form["startOver"] == "true" else FakeHue.cursor
            FakeHue.cursor = start + size
            meta = [{"name": "id"}, {"name": "kantor"}, {"name": "nilai"}]
            return self._reply({"status": 0, "result": {
                "meta": meta, "data": ROWS[start:start + size], "has_more": start + size < len(ROWS)}})
        if path == "/api/v1/editor/close_statement":
            return self._reply({"status": 0})
        self._reply({"uri": path}, 404)


class BotTest(unittest.TestCase):
    def setUp(self):
        self.server = HTTPServer(("127.0.0.1", 0), FakeHue)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.out = tempfile.mkdtemp()
        url = f"http://127.0.0.1:{self.server.server_port}/hue"
        self.env = mock.patch.dict(os.environ, {"HUE_URL": url, "HUE_USER": "uji",
                                                "HUE_PASSWORD": "rahasia", "HUE_EXPORT_DIR": self.out})
        self.env.start()
        self.page = mock.patch("bot.hue_impala.client.HueClient.__init__.__defaults__", (120, 0, 10))
        self.page.start()

    def tearDown(self):
        self.page.stop()
        self.env.stop()
        self.server.shutdown()
        self.server.server_close()

    def test_full_flow_writes_xlsx_and_json(self):
        code = main(["uji_bot", "--sql", "select *  -- semua kolom\nfrom t\n\twhere thn=${tahun};",
                     "--tanggal", "2026-12-08"])
        self.assertEqual(code, 0)
        self.assertEqual(FakeHue.sql, "select * from t where thn=2026")
        base = os.path.join(self.out, "uji_bot", "2026", "12", "uji_bot_2026_12_08")
        with open(base + ".json", encoding="utf-8") as f:
            data = json.load(f)
        self.assertEqual(data["jumlah_baris"], 25)
        self.assertEqual(data["kolom"], ["id", "kantor", "nilai"])
        with zipfile.ZipFile(base + ".xlsx") as z:
            sheet = z.read("xl/worksheets/sheet1.xml").decode()
        self.assertIn('<row r="26">', sheet)
        self.assertIn("kantor 24", sheet)

    def test_wrong_password_reports_failure(self):
        with mock.patch.dict(os.environ, {"HUE_PASSWORD": "keliru"}):
            self.assertEqual(main(["uji_bot", "--sql", "select 1"]), 1)


if __name__ == "__main__":
    unittest.main()
