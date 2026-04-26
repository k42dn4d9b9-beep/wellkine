// routes/dealers.js
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../models/db');
const adminAuth = require('../middleware/auth');
const { sendDealerNotification } = require('../middleware/mailer');

// ── POST /api/dealers — Submit dealer application ──────────────────────────
router.post('/', async (req, res) => {
  const { full_name, business, phone, email, address, city, state, pin, gst, volume, message } = req.body;

  // Validate required fields
  if (!full_name || !business || !phone || !address || !city || !state || !pin) {
    return res.status(400).json({ error: 'Please fill all required fields.' });
  }
  if (!/^\d{6}$/.test(pin)) {
    return res.status(400).json({ error: 'PIN code must be 6 digits.' });
  }
  if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, ''))) {
    return res.status(400).json({ error: 'Please enter a valid Indian mobile number.' });
  }

  const ref_id = 'WKD-' + uuidv4().slice(0, 8).toUpperCase();

  try {
    const stmt = db.prepare(`
      INSERT INTO dealer_registrations
        (ref_id, full_name, business, phone, email, address, city, state, pin, gst, volume, message)
      VALUES
        (@ref_id, @full_name, @business, @phone, @email, @address, @city, @state, @pin, @gst, @volume, @message)
    `);
    stmt.run({ ref_id, full_name, business, phone, email: email || null, address, city, state, pin, gst: gst || null, volume: volume || null, message: message || null });

    // Send email notification (non-blocking)
    sendDealerNotification({ ref_id, full_name, business, phone, email, city, state, pin, volume, message }).catch(() => {});

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully! Our team will contact you within 24 hours.',
      ref_id
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error. Please try again.' });
  }
});

// ── GET /api/dealers — List all (admin only) ────────────────────────────────
router.get('/', adminAuth, (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;
  let where = status ? `WHERE status = '${status}'` : '';
  const rows = db.prepare(`SELECT * FROM dealer_registrations ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(limit, offset);
  const total = db.prepare(`SELECT COUNT(*) as count FROM dealer_registrations ${where}`).get().count;
  res.json({ data: rows, total, page: +page, pages: Math.ceil(total / limit) });
});

// ── PATCH /api/dealers/:id/status — Update status (admin only) ─────────────
router.patch('/:id/status', adminAuth, (req, res) => {
  const { status } = req.body;
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status value.' });
  }
  const result = db.prepare(`UPDATE dealer_registrations SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(status, req.params.id);
  if (!result.changes) return res.status(404).json({ error: 'Record not found.' });
  res.json({ success: true, message: `Status updated to ${status}.` });
});

// ── DELETE /api/dealers/:id — Delete (admin only) ──────────────────────────
router.delete('/:id', adminAuth, (req, res) => {
  const result = db.prepare(`DELETE FROM dealer_registrations WHERE id=?`).run(req.params.id);
  if (!result.changes) return res.status(404).json({ error: 'Record not found.' });
  res.json({ success: true });
});

module.exports = router;
