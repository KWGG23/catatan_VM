require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const path       = require('path');
const { testConnection, initTable } = require('./config/db');
const notesRouter = require('./routes/notes');

const app  = express();
const PORT = process.env.PORT || 3000;

// ─────────────────────────────────────────
// MIDDLEWARE
// ─────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging sederhana
app.use((req, _res, next) => {
  const now = new Date().toISOString();
  console.log(`[${now}] ${req.method} ${req.url}`);
  next();
});

// ─────────────────────────────────────────
// ROUTES
// ─────────────────────────────────────────
app.use('/api/notes', notesRouter);

// Health check
app.get('/health', (_req, res) => {
  res.json({
    status: 'OK',
    service: 'Notes App API',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Root
app.get('/', (_req, res) => {
  res.json({
    message: '📝 Notes App API',
    version: '1.0.0',
    endpoints: {
      'GET    /api/notes':     'Ambil semua catatan',
      'GET    /api/notes/:id': 'Ambil catatan berdasarkan ID',
      'POST   /api/notes':     'Tambah catatan baru',
      'PUT    /api/notes/:id': 'Edit catatan',
      'DELETE /api/notes/:id': 'Hapus catatan',
      'GET    /health':        'Status server'
    }
  });
});

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan' });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// ─────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────
async function start() {
  await testConnection();
  await initTable();
  app.listen(PORT, () => {
    console.log(`\n Server  http://localhost:${PORT}`);
    console.log(`  API Docs: http://localhost:${PORT}/`);
    console.log(`  Health:   http://localhost:${PORT}/health\n`);
  });
}

start();
