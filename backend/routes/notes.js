const express = require('express');
const router  = express.Router();
const { pool } = require('../config/db');

// ─────────────────────────────────────────
// Helper: kirim respons error standar
// ─────────────────────────────────────────
function sendError(res, statusCode, message, detail = null) {
  const body = { success: false, message };
  if (detail) body.detail = detail;
  return res.status(statusCode).json(body);
}

// ─────────────────────────────────────────
// GET /api/notes
// Ambil semua catatan (terbaru di atas)
// ─────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM catatan ORDER BY tanggal_dibuat DESC'
    );
    res.json({ success: true, data: rows, total: rows.length });
  } catch (err) {
    sendError(res, 500, 'Gagal mengambil data catatan', err.message);
  }
});

// ─────────────────────────────────────────
// GET /api/notes/:id
// Ambil satu catatan berdasarkan ID
// ─────────────────────────────────────────
router.get('/:id', async (req, res) => {
  const { id } = req.params;
  if (isNaN(id)) return sendError(res, 400, 'ID harus berupa angka');

  try {
    const [rows] = await pool.execute(
      'SELECT * FROM catatan WHERE id = ?', [id]
    );
    if (rows.length === 0) return sendError(res, 404, `Catatan dengan ID ${id} tidak ditemukan`);
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    sendError(res, 500, 'Gagal mengambil catatan', err.message);
  }
});

// ─────────────────────────────────────────
// POST /api/notes
// Tambah catatan baru
// ─────────────────────────────────────────
router.post('/', async (req, res) => {
  const { judul, isi } = req.body;

  if (!judul || !judul.trim()) return sendError(res, 400, 'Field `judul` wajib diisi');
  if (!isi   || !isi.trim())   return sendError(res, 400, 'Field `isi` wajib diisi');
  if (judul.trim().length > 255) return sendError(res, 400, 'Judul maksimal 255 karakter');

  try {
    const [result] = await pool.execute(
      'INSERT INTO catatan (judul, isi) VALUES (?, ?)',
      [judul.trim(), isi.trim()]
    );
    const [rows] = await pool.execute(
      'SELECT * FROM catatan WHERE id = ?', [result.insertId]
    );
    res.status(201).json({
      success: true,
      message: 'Catatan berhasil ditambahkan',
      data: rows[0]
    });
  } catch (err) {
    sendError(res, 500, 'Gagal menambahkan catatan', err.message);
  }
});

// ─────────────────────────────────────────
// PUT /api/notes/:id
// Edit catatan berdasarkan ID
// ─────────────────────────────────────────
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  if (isNaN(id)) return sendError(res, 400, 'ID harus berupa angka');

  const { judul, isi } = req.body;
  if (!judul || !judul.trim()) return sendError(res, 400, 'Field `judul` wajib diisi');
  if (!isi   || !isi.trim())   return sendError(res, 400, 'Field `isi` wajib diisi');
  if (judul.trim().length > 255) return sendError(res, 400, 'Judul maksimal 255 karakter');

  try {
    const [check] = await pool.execute('SELECT id FROM catatan WHERE id = ?', [id]);
    if (check.length === 0) return sendError(res, 404, `Catatan dengan ID ${id} tidak ditemukan`);

    await pool.execute(
      'UPDATE catatan SET judul = ?, isi = ? WHERE id = ?',
      [judul.trim(), isi.trim(), id]
    );
    const [rows] = await pool.execute('SELECT * FROM catatan WHERE id = ?', [id]);
    res.json({
      success: true,
      message: 'Catatan berhasil diperbarui',
      data: rows[0]
    });
  } catch (err) {
    sendError(res, 500, 'Gagal memperbarui catatan', err.message);
  }
});

// ─────────────────────────────────────────
// DELETE /api/notes/:id
// Hapus catatan berdasarkan ID
// ─────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  if (isNaN(id)) return sendError(res, 400, 'ID harus berupa angka');

  try {
    const [check] = await pool.execute('SELECT id, judul FROM catatan WHERE id = ?', [id]);
    if (check.length === 0) return sendError(res, 404, `Catatan dengan ID ${id} tidak ditemukan`);

    await pool.execute('DELETE FROM catatan WHERE id = ?', [id]);
    res.json({
      success: true,
      message: `Catatan "${check[0].judul}" berhasil dihapus`,
      deletedId: parseInt(id)
    });
  } catch (err) {
    sendError(res, 500, 'Gagal menghapus catatan', err.message);
  }
});

module.exports = router;
