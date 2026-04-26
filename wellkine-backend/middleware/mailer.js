// middleware/mailer.js — Email notifications via Nodemailer
const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });
  }
  return transporter;
}

async function sendDealerNotification(dealer) {
  const t = getTransporter();
  if (!t) return;
  try {
    await t.sendMail({
      from: `"Wellkine System" <${process.env.SMTP_USER}>`,
      to: process.env.NOTIFY_EMAIL,
      subject: `New Dealer Application — ${dealer.business} (${dealer.city})`,
      html: `
        <h2 style="color:#0a1628">New Dealer Application</h2>
        <table style="border-collapse:collapse;width:100%;font-family:sans-serif;font-size:14px;">
          <tr><td style="padding:8px;border:1px solid #ddd;font-weight:600">Ref ID</td><td style="padding:8px;border:1px solid #ddd">${dealer.ref_id}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd;font-weight:600">Name</td><td style="padding:8px;border:1px solid #ddd">${dealer.full_name}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd;font-weight:600">Business</td><td style="padding:8px;border:1px solid #ddd">${dealer.business}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd;font-weight:600">Phone</td><td style="padding:8px;border:1px solid #ddd">${dealer.phone}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd;font-weight:600">Email</td><td style="padding:8px;border:1px solid #ddd">${dealer.email || '—'}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd;font-weight:600">Location</td><td style="padding:8px;border:1px solid #ddd">${dealer.city}, ${dealer.state} — ${dealer.pin}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd;font-weight:600">Volume</td><td style="padding:8px;border:1px solid #ddd">${dealer.volume || '—'}</td></tr>
          <tr><td style="padding:8px;border:1px solid #ddd;font-weight:600">Message</td><td style="padding:8px;border:1px solid #ddd">${dealer.message || '—'}</td></tr>
        </table>
      `
    });
  } catch (e) { console.error('Mail error:', e.message); }
}

async function sendOrderNotification(order, items) {
  const t = getTransporter();
  if (!t) return;
  const itemRows = items.map(i =>
    `<tr><td style="padding:8px;border:1px solid #ddd">${i.product}</td><td style="padding:8px;border:1px solid #ddd">${i.cases} cases</td><td style="padding:8px;border:1px solid #ddd">${i.bottles} bottles</td><td style="padding:8px;border:1px solid #ddd">₹${i.subtotal}</td></tr>`
  ).join('');
  try {
    await t.sendMail({
      from: `"Wellkine System" <${process.env.SMTP_USER}>`,
      to: process.env.NOTIFY_EMAIL,
      subject: `New Bulk Order #${order.order_id} — ₹${order.total_amount.toLocaleString()}`,
      html: `
        <h2 style="color:#0a1628">New Bulk Order</h2>
        <p><strong>Order ID:</strong> ${order.order_id}</p>
        <p><strong>Dealer:</strong> ${order.dealer_name} | ${order.phone}</p>
        <p><strong>Address:</strong> ${order.address}, ${order.city} — ${order.pin}</p>
        <table style="border-collapse:collapse;width:100%;font-family:sans-serif;font-size:14px;margin-top:16px;">
          <thead><tr style="background:#0a1628;color:#fff">
            <th style="padding:8px">Product</th><th style="padding:8px">Cases</th><th style="padding:8px">Bottles</th><th style="padding:8px">Subtotal</th>
          </tr></thead>
          <tbody>${itemRows}</tbody>
        </table>
        <p style="margin-top:16px;font-size:16px;font-weight:bold">Total: ₹${order.total_amount.toLocaleString()}</p>
      `
    });
  } catch (e) { console.error('Mail error:', e.message); }
}

module.exports = { sendDealerNotification, sendOrderNotification };
