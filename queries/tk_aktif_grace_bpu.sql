-- Tenaga kerja aktif BPU dan yang masih dalam masa grace, per bulan proses dan kantor.
-- tk_grace: kepesertaan sudah lewat tanggal expired pada bulan proses tetapi masih tercatat aktif.
SELECT
  blth_proses,
  kode_kantor,
  SUM(tk_aktif) AS tk_aktif,
  SUM(CASE WHEN trunc(tgl_expired, 'dd') < cast(blth_proses AS timestamp)
           THEN 1 ELSE 0 END) AS tk_grace
FROM mis.mis_detil_engine_bpu
WHERE blth_proses IN ('2024-12-01', '2025-12-01', '2026-12-01')
  AND tk_aktif = 1
GROUP BY blth_proses, kode_kantor
