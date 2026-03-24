-- ============================================================
--  NOTES APP — DATABASE MIGRATION
--  File  : notes_db_migration.sql
--  Dibuat: 2025
-- ============================================================
--  CARA PAKAI:
--  1. Lokal     : mysql -u root -p < notes_db_migration.sql
--  2. Cloud SQL : gcloud sql connect <INSTANCE> --user=root < notes_db_migration.sql
--  3. VM Remote : mysql -h <IP_VM> -u notes_user -p < notes_db_migration.sql
-- ============================================================

-- Buat database jika belum ada
CREATE DATABASE IF NOT EXISTS notes_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE notes_db;

-- ─────────────────────────────────────────
-- Buat user khusus aplikasi (opsional, disarankan)
-- Ganti 'StrongPassword123!' dengan password Anda
-- ─────────────────────────────────────────
-- CREATE USER IF NOT EXISTS 'notes_user'@'%' IDENTIFIED BY 'StrongPassword123!';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON notes_db.* TO 'notes_user'@'%';
-- FLUSH PRIVILEGES;

-- ─────────────────────────────────────────
-- Buat tabel catatan
-- ─────────────────────────────────────────
DROP TABLE IF EXISTS catatan;

CREATE TABLE catatan (
  id             INT          NOT NULL AUTO_INCREMENT,
  judul          VARCHAR(255) NOT NULL COMMENT 'Judul catatan',
  isi            TEXT         NOT NULL COMMENT 'Isi / konten catatan',
  tanggal_dibuat TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Waktu catatan dibuat',
  PRIMARY KEY (id),
  INDEX idx_tanggal_dibuat (tanggal_dibuat),
  FULLTEXT INDEX idx_search (judul, isi)
) ENGINE=InnoDB
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci
  COMMENT='Tabel utama penyimpanan catatan';

-- ─────────────────────────────────────────
-- Data contoh (seed)
-- ─────────────────────────────────────────
INSERT INTO catatan (judul, isi, tanggal_dibuat) VALUES
  (
    'Selamat Datang di Notes App!',
    'Ini adalah catatan pertama Anda. Anda dapat menambah, mengedit, dan menghapus catatan menggunakan aplikasi ini. Selamat mencoba!',
    NOW() - INTERVAL 3 DAY
  ),
  (
    'Tips Produktivitas Harian',
    '1. Mulai hari dengan menetapkan 3 prioritas utama\n2. Gunakan teknik Pomodoro (25 menit kerja, 5 menit istirahat)\n3. Hindari multitasking\n4. Evaluasi pencapaian setiap malam\n5. Tidur cukup minimal 7 jam',
    NOW() - INTERVAL 2 DAY
  ),
  (
    'Rencana Migrasi Database',
    'Langkah migrasi database ke Cloud SQL:\n\n1. Export database lokal:\n   mysqldump -u root -p notes_db > notes_db_migration.sql\n\n2. Buat instance Cloud SQL di Google Cloud Console\n\n3. Import file SQL:\n   gcloud sql connect INSTANCE_NAME --user=root < notes_db_migration.sql\n\n4. Update file .env dengan kredensial Cloud SQL\n\n5. Test koneksi dan jalankan ulang server',
    NOW() - INTERVAL 1 DAY
  ),
  (
    'Daftar Belanja Mingguan',
    '[ ] Beras 5kg\n[ ] Telur 1 papan\n[ ] Sayuran segar\n[ ] Buah-buahan\n[ ] Minyak goreng\n[ ] Kecap & saus\n[ ] Sabun mandi\n[ ] Shampo',
    NOW()
  );

-- ─────────────────────────────────────────
-- Verifikasi hasil
-- ─────────────────────────────────────────
SELECT
  CONCAT('✅ Migrasi selesai! Total catatan: ', COUNT(*)) AS status
FROM catatan;

SELECT id, judul, LEFT(isi, 50) AS isi_preview, tanggal_dibuat
FROM catatan
ORDER BY tanggal_dibuat DESC;
