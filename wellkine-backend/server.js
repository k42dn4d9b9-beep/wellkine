// server.js — Wellkine Backend Server
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Security middleware ───────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting — 60 requests per minute per IP
app.use('/api/', rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  message: { error: 'Too many requests. Please slow down.' }
}));

// Stricter limit for form submissions
app.use('/api/dealers', rateLimit({ windowMs: 10 * 60 * 1000, max: 10, message: { error: 'Too many submissions. Try again later.' } }));
app.use('/api/orders', rateLimit({ windowMs: 10 * 60 * 1000, max: 20, message: { error: 'Too many orders. Try again later.' } }));

app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: true, limit: '16kb' }));

// ── Static files ─────────────────────────────────────────────────────────
// Serve admin panel
app.use('/admin', express.static(path.join(__dirname, 'public/admin')));
// Serve main website (put wellkine.html in /public/index.html)
app.use(express.static(path.join(__dirname, 'public')));

// ── API Routes ───────────────────────────────────────────────────────────
app.use('/api/dealers', require('./routes/dealers'));
app.use('/api/orders',  require('./routes/orders'));

// ── Health check ──────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Wellkine API', timestamp: new Date().toISOString() });
});

// ── 404 handler ───────────────────────────────────────────────────────────
app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Endpoint not found.' });
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── Error handler ─────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

// ── Start ─────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🌊 Wellkine Server running on port ${PORT}`);
  console.log(`   API:    http://localhost:${PORT}/api/health`);
  console.log(`   Admin:  http://localhost:${PORT}/admin`);
  console.log(`   Env:    ${process.env.NODE_ENV || 'development'}\n`);
});
