// routes/orders.js
const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const db = require('../models/db');
const adminAuth = require('../middleware/auth');
const { sendOrderNotification } = require('../middleware/mailer');

const PRODUCTS = {
  '1L Alkaline':    { price: 20, bottles_per_case: 24 },
  '750ml Alkaline': { price: 15, bottles_per_case: 24 },
  '500ml Alkaline': { price: 10, bottles_per_case: 24 },
};

// ── POST /api/orders — Place a bulk order ──────────────────────────────────
router.post('/', async (req, res) => {
  const { dealer_name, phone, address, city, pin, notes, items } = req.body;

  if (!dealer_name || !phone || !address) {
    return res.status(400).json({ error: 'Name, phone and address are required.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Order must contain at least one product.' });
  }

  // Validate & price each item
  const validatedItems = [];
  let total_amount = 0;

  for (const item of items) {
    const prod = PRODUCTS[item.product];
    if (!prod) return res.status(400).json({ error: `Unknown product: ${item.product}` });
    if (!Number.isInteger(item.cases) || item.cases < 1) {
      return res.status(400).json({ error: `Invalid cases count for ${item.product}` });
    }
    const bottles = item.cases * prod.bottles_per_case;
    const subtotal = bottles * prod.price;
    total_amount += subtotal;
    validatedItems.push({ product: item.product, cases: item.cases, bottles, price_each: prod.price, subtotal });
  }

  const order_id = 'WKO-' + uuidv4().slice(0, 8).toUpperCase();

  const insertOrder = db.transaction(() => {
    db.prepare(`
      INSERT INTO bulk_orders (order_id, dealer_name, phone, address, city, pin, notes, items, total_amount)
      VALUES (@order_id, @dealer_name, @phone, @address, @city, @pin, @notes, @items, @total_amount)
    `).run({
      order_id, dealer_name, phone, address,
      city: city || '', pin: pin || '', notes: notes || '',
      items: JSON.stringify(validatedItems),
      total_amount
    });

    const itemStmt = db.prepare(`
      INSERT INTO order_items (order_id, product, cases, bottles, price_each, subtotal)
      VALUES (@order_id, @product, @cases, @bottles, @price_each, @subtotal)
    `);
    for (const i of validatedItems) itemStmt.run({ ...i, order_id });
  });

  try {
    insertOrder();
    sendOrderNotification({ order_id, dealer_name, phone, address, city, pin, total_amount }, validatedItems).catch(() => {});

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully! Our logistics team will confirm within 2 hours.',
      order_id,
      total_amount,
      items: validatedItems
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error. Please try again.' });
  }
});

// ── GET /api/orders — List all orders (admin only) ─────────────────────────
router.get('/', adminAuth, (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;
  const where = status ? `WHERE o.status = '${status}'` : '';
  const rows = db.prepare(`SELECT * FROM bulk_orders ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(limit, offset);
  const total = db.prepare(`SELECT COUNT(*) as count FROM bulk_orders ${where}`).get().count;

  const enriched = rows.map(o => ({ ...o, items: JSON.parse(o.items) }));
  res.json({ data: enriched, total, page: +page, pages: Math.ceil(total / limit) });
});

// ── GET /api/orders/:id — Single order detail (admin only) ─────────────────
router.get('/:id', adminAuth, (req, res) => {
  const order = db.prepare(`SELECT * FROM bulk_orders WHERE order_id=?`).get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const items = db.prepare(`SELECT * FROM order_items WHERE order_id=?`).all(req.params.id);
  res.json({ ...order, items });
});

// ── PATCH /api/orders/:id/status — Update order status (admin only) ─────────
router.patch('/:id/status', adminAuth, (req, res) => {
  const { status } = req.body;
  const valid = ['pending', 'confirmed', 'dispatched', 'delivered', 'cancelled'];
  if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status.' });
  const result = db.prepare(`UPDATE bulk_orders SET status=?, updated_at=CURRENT_TIMESTAMP WHERE order_id=?`).run(status, req.params.id);
  if (!result.changes) return res.status(404).json({ error: 'Order not found.' });
  res.json({ success: true, message: `Order status updated to ${status}.` });
});

module.exports = router;
