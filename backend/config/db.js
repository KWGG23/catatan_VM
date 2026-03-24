const mysql = require('mysql2/promise');
require('dotenv').config();

// Pool koneksi database
const pool = mysql.createPool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 3306,
  user:     process.env.DB_USER     || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME     || 'notes_db',
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
  connectTimeout:     10000,
});

// Test koneksi saat startup
async function testConnection() {
  try {
    const conn = await pool.getConnection();
    console.log(`Database terhubung → ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 3306}/${process.env.DB_NAME || 'notes_db'}`);
    conn.release();
  } catch (err) {
    console.error('❌  Gagal koneksi database:', err.message);
    process.exit(1);
  }
}

// Inisialisasi tabel otomatis
async function initTable() {
  const sql = `
    CREATE TABLE IF NOT EXISTS catatan (
      id             INT AUTO_INCREMENT PRIMARY KEY,
      judul          VARCHAR(255)  NOT NULL,
      isi            TEXT          NOT NULL,
      tanggal_dibuat TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_tanggal (tanggal_dibuat)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `;
  try {
    await pool.execute(sql);
    console.log('tabel catatan siap');
  } catch (err) {
    console.error('❌  Gagal membuat tabel:', err.message);
    process.exit(1);
  }
}

module.exports = { pool, testConnection, initTable };
