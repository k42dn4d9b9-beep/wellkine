# 🌊 Wellkine Backend — Deployment Guide
## Node.js + Express + SQLite → Render.com (Free)

---

## 📁 Project Structure

```
wellkine-backend/
├── server.js              ← Main entry point
├── package.json
├── .env.example           ← Copy this to .env
├── models/
│   └── db.js              ← SQLite database setup
├── routes/
│   ├── dealers.js         ← Dealer registration API
│   └── orders.js          ← Bulk order API
├── middleware/
│   ├── auth.js            ← Admin authentication
│   └── mailer.js          ← Email notifications
└── public/
    ├── index.html         ← Main website (frontend)
    └── admin/
        └── index.html     ← Admin dashboard
```

---

## 🚀 Step-by-Step: Deploy to Render.com (FREE)

### Step 1 — Push code to GitHub

1. Create a free account at https://github.com
2. Create a new repository called `wellkine-backend`
3. Upload all files from this folder OR use Git:

```bash
git init
git add .
git commit -m "Initial Wellkine backend"
git remote add origin https://github.com/YOUR_USERNAME/wellkine-backend.git
git push -u origin main
```

---

### Step 2 — Create Render.com account & deploy

1. Go to https://render.com → Sign up (free)
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub account → Select `wellkine-backend` repo
4. Fill in settings:
   - **Name:** `wellkine-backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`

---

### Step 3 — Set Environment Variables on Render

In your Render dashboard → Go to **"Environment"** tab → Add these:

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `ADMIN_USERNAME` | `wellkine_admin` |
| `ADMIN_PASSWORD` | `YourStrongPassword123!` |
| `DB_PATH` | `./wellkine.db` |

Optional (for email notifications):
| Key | Value |
|-----|-------|
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | `yourgmail@gmail.com` |
| `SMTP_PASS` | `your_gmail_app_password` |
| `NOTIFY_EMAIL` | `dealers@wellkine.in` |

> **Gmail App Password:** Go to Google Account → Security → 2-Step Verification → App Passwords → Generate one for "Mail"

---

### Step 4 — Deploy!

Click **"Create Web Service"** — Render will:
- Install dependencies
- Start your server
- Give you a URL like: `https://wellkine-backend.onrender.com`

---

## 🌐 Your Live URLs

Once deployed, replace `YOUR-APP` with your Render URL:

| Page | URL |
|------|-----|
| **Main Website** | `https://YOUR-APP.onrender.com` |
| **Admin Dashboard** | `https://YOUR-APP.onrender.com/admin` |
| **API Health Check** | `https://YOUR-APP.onrender.com/api/health` |

---

## 🔐 Admin Dashboard Login

Visit `/admin` — your browser will ask for a username and password.

- **Username:** value of `ADMIN_USERNAME` env variable
- **Password:** value of `ADMIN_PASSWORD` env variable

From the admin dashboard you can:
- View all dealer applications (approve / reject)
- View all bulk orders (confirm → dispatch → delivered)
- See total revenue and pending counts

---

## 📡 API Endpoints Reference

### Dealer Registration
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/dealers` | Submit dealer application |
| `GET` | `/api/dealers` | List all dealers *(admin)* |
| `PATCH` | `/api/dealers/:id/status` | Update status *(admin)* |
| `DELETE` | `/api/dealers/:id` | Delete record *(admin)* |

### Bulk Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/orders` | Place bulk order |
| `GET` | `/api/orders` | List all orders *(admin)* |
| `GET` | `/api/orders/:id` | Order detail *(admin)* |
| `PATCH` | `/api/orders/:id/status` | Update status *(admin)* |

### Order Status Flow
`pending` → `confirmed` → `dispatched` → `delivered`

---

## ⚠️ Important Notes for Render Free Tier

1. **Sleep after 15 minutes of inactivity** — first request after sleep takes ~30 seconds to wake up. Upgrade to paid ($7/mo) to avoid this.

2. **Disk is ephemeral** — SQLite data resets on redeploy. To persist data, use a free PostgreSQL database:
   - Go to Render → New → PostgreSQL (free)
   - Or use https://supabase.com (free PostgreSQL)
   - Then update `db.js` to use `pg` package instead of `better-sqlite3`

3. **Custom domain** — In Render dashboard → Settings → Custom Domains → Add `www.wellkine.in`

---

## 🛠 Run Locally (for testing)

```bash
# 1. Install dependencies
npm install

# 2. Create .env file
cp .env.example .env
# Edit .env with your values

# 3. Start server
npm run dev

# 4. Open browser
# Website:  http://localhost:3000
# Admin:    http://localhost:3000/admin
# API:      http://localhost:3000/api/health
```

---

## 📞 Support

For deployment help, contact your developer or refer to:
- Render docs: https://render.com/docs
- Express docs: https://expressjs.com

---
*Wellkine Beverages Pvt. Ltd. — Backend v1.0.0*
