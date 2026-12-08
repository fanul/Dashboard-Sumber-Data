"""Uji penjadwal tanpa menyentuh penjadwal sistem.

Jalankan: python3 -m unittest tests.test_jadwal
"""
import json
import os
import tempfile
import unittest
from unittest import mock

from bot.jadwal import cron, launchd, model, runner, windows

CONTOH = {"tugas": [
    {"nama": "harian", "perintah": ["python", "-c", "print('halo')"],
     "jadwal": {"setiap": "hari", "jam": "07:05"}},
    {"nama": "mingguan", "perintah": ["python", "-m", "x"],
     "jadwal": {"setiap": "minggu", "hari": ["kamis", "senin"], "jam": "18:30"}},
    {"nama": "bulanan", "perintah": ["python", "-m", "x"], "aktif": False,
     "jadwal": {"setiap": "bulan", "tanggal": [15, 1], "jam": "00:00"}},
]}


def muat(data):
    path = os.path.join(tempfile.mkdtemp(), "jadwal.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f)
    return model.muat(path)


class ModelTest(unittest.TestCase):
    def test_parse(self):
        h, m, b = muat(CONTOH)
        self.assertEqual((h.jam, h.menit, h.setiap), (7, 5, "hari"))
        self.assertEqual(m.hari, (1, 4))
        self.assertEqual(b.tanggal, (1, 15))
        self.assertFalse(b.aktif)
        self.assertEqual(m.ringkas(), "setiap senin, kamis 18:30")

    def test_salah(self):
        for jadwal in ({"setiap": "hari", "jam": "7"}, {"setiap": "minggu", "hari": ["libur"], "jam": "07:00"},
                       {"setiap": "bulan", "tanggal": [32], "jam": "07:00"}, {"setiap": "tahun", "jam": "07:00"}):
            with self.assertRaises(ValueError):
                muat({"tugas": [{"nama": "a", "perintah": ["x"], "jadwal": jadwal}]})
        with self.assertRaises(ValueError):
            muat({"tugas": [CONTOH["tugas"][0], CONTOH["tugas"][0]]})


class SistemTest(unittest.TestCase):
    def setUp(self):
        self.h, self.m, self.b = muat(CONTOH)

    def test_cron(self):
        self.assertEqual(cron.waktu(self.h), "5 7 * * *")
        self.assertEqual(cron.waktu(self.m), "30 18 * * 1,4")
        self.assertEqual(cron.waktu(self.b), "0 0 1,15 * *")
        self.assertTrue(cron.baris(self.h, "/usr/bin/python3").endswith("# harian"))

    def test_cron_blok_lama_diganti(self):
        lama = f"1 1 * * * backup\n{cron.AWAL}\nlama # x\n{cron.AKHIR}\n"
        self.assertEqual(cron._tanpa_blok(lama), "1 1 * * * backup")

    def test_launchd(self):
        self.assertEqual(launchd.kalender(self.m), [{"Hour": 18, "Minute": 30, "Weekday": 1},
                                                    {"Hour": 18, "Minute": 30, "Weekday": 4}])
        self.assertEqual(launchd.kalender(self.b)[1]["Day"], 15)
        p = launchd.plist(self.h, "/py")
        self.assertEqual(p["ProgramArguments"][-2:], ["jalankan", "harian"])

    def test_windows(self):
        a = windows.args_buat(self.m, "C:\\py\\python.exe")
        self.assertIn("\\BotImpala\\mingguan", a)
        self.assertEqual(a[-4:], ["/SC", "WEEKLY", "/D", "MON,THU"])
        self.assertEqual(windows.args_buat(self.b, "py")[-3:], ["MONTHLY", "/D", "1,15"])


class RunnerTest(unittest.TestCase):
    def test_jalankan_menulis_log(self):
        folder = tempfile.mkdtemp()
        with mock.patch.object(runner, "LOG_DIR", folder):
            kode = runner.jalankan(muat(CONTOH)[0])
        self.assertEqual(kode, 0)
        nama = os.listdir(os.path.join(folder, "harian"))[0]
        with open(os.path.join(folder, "harian", nama), encoding="utf-8") as f:
            isi = f.read()
        self.assertIn("halo", isi)
        self.assertIn("selesai, kode 0", isi)


if __name__ == "__main__":
    unittest.main()
