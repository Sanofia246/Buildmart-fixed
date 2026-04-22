# 🏗 BuildMart — Production Ready (Render Free Tier)

Tamil Nadu's B2B Construction Materials Platform.  
**No shell access needed. Admin auto-created on first startup.**

---

## 🚀 Deploy on Render Free Tier — Exact Steps

### Step 1 — Push to GitHub
Push the entire `buildmart/` folder to a GitHub repo.

### Step 2 — Create PostgreSQL Database
Render → New → **PostgreSQL**
- Name: `buildmart-db`
- Plan: Free
- Click **Create Database**
- Wait for "Available" then copy the **Internal Database URL**

### Step 3 — Deploy Backend API
Render → New → **Web Service**
- Connect GitHub repo
- **Root Directory:** `backend`
- **Build Command:** `npm install`
- **Start Command:** `node server.js`
- **Plan:** Free

Add these **Environment Variables**:

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | *(paste Internal Database URL from Step 2)* |
| `JWT_SECRET` | *(run: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`)* |
| `JWT_EXPIRES_IN` | `7d` |
| `FRONTEND_URL` | `https://buildmart-frontend.onrender.com` *(update after Step 4)* |
| `ADMIN_EMAIL` | `admin@buildmart.in` |
| `ADMIN_PASSWORD` | `Admin@123` *(change this!)* |
| `ADMIN_NAME` | `BuildMart Admin` |
| `ADMIN_PHONE` | `9999999999` |

Click **Create Web Service**. Wait for deploy (~3 min).

Check logs — you should see:
```
✅ PostgreSQL connected
✅ schema.sql: N ok
✅ schema_v2.sql: N ok  
✅ Admin created: admin@buildmart.in / Admin@123
🚀 BuildMart → port 10000
```

### Step 4 — Deploy Frontend
Render → New → **Static Site**
- Connect same GitHub repo
- **Root Directory:** `frontend`
- **Build Command:** `npm install && npm run build`
- **Publish Directory:** `dist`

Add Environment Variable:
| Key | Value |
|-----|-------|
| `VITE_API_URL` | `https://buildmart-api.onrender.com/api` *(use your actual backend URL)* |

### Step 5 — Update CORS
Go back to backend service → Environment Variables  
Update `FRONTEND_URL` = your actual frontend URL (e.g. `https://buildmart-frontend.onrender.com`)  
Click Save → auto-redeploys.

---

## 🔑 Login Credentials (after deploy)

| Role | Email | Password | Redirects to |
|------|-------|----------|-------------|
| Admin | admin@buildmart.in | Admin@123 | `/admin` |
| Supplier | (register at /vendor-signup) | — | `/vendor` |
| Buyer | (register at /register) | — | `/` |

---

## 📋 SaaS Order Flow (Admin as Middleman)

```
Buyer places order via Supplier Detail Page
          ↓  admin_status = pending
Admin sees alert on Dashboard + Orders page
Admin reviews → Approve (forwards to vendor) or Reject
          ↓  admin_status = approved
Vendor sees order in their Orders page
Vendor updates status: confirmed → processing → shipped
          ↓  status = shipped
Buyer gets update
          ↓  status = delivered
```

---

## 🖼 Image Upload

### How it works
- **Local disk** by default (works without Cloudinary)
- Uploaded files saved in `backend/uploads/` folder
- Served at `/uploads/filename`

### For Production (Cloudinary recommended)
Images on Render free tier don't persist between deploys (ephemeral disk).  
Use Cloudinary for permanent image storage:

1. Sign up free at [cloudinary.com](https://cloudinary.com)
2. Add to backend environment variables:
   ```
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_key
   CLOUDINARY_API_SECRET=your_secret
   ```
3. The upload middleware auto-detects and switches to Cloudinary.

---

## 📦 What's Included

### Public Website (Buyer-facing)
- **/** — Homepage with search, featured suppliers, categories
- **/suppliers** — Browse/filter all suppliers with map of Tamil Nadu
- **/suppliers/:slug** — Full supplier profile with products, reviews, inquiry form
- **/category/:slug** — Category-filtered supplier listing
- **/pricing** — SaaS pricing plans (Free / Pro / Enterprise)
- **/register** — Buyer registration
- **/vendor-signup** — Supplier registration

### Vendor Dashboard (/vendor)
- Dashboard with stats, plan status, recent inquiries/orders
- Business Profile — logo/banner upload, address, categories
- Products — add/edit/delete with image upload (up to 10 images)
- Orders — view orders (admin-approved only), update status
- Inquiries — view and respond to buyer inquiries
- My Plan — upgrade to Pro/Enterprise with monthly/yearly billing

### Admin Dashboard (/admin)
- Dashboard — stats + pending orders alert (middleman)
- Suppliers — verify, assign plans, activate/deactivate
- Users — manage all users, activate/deactivate
- Orders — **review pending orders, approve/reject** (middleman flow)
- Inquiries — view all platform inquiries
- Reviews — manage and delete reviews
- Categories — add/edit product categories
- Pricing Plans — edit plan features and pricing

---

## 🛠 Local Development

```bash
# 1. Start PostgreSQL locally (or use Render external URL)

# 2. Backend
cd backend
cp .env.example .env
# Edit .env — fill DATABASE_URL, JWT_SECRET
npm install
npm run dev     # auto-creates schema + admin on startup

# 3. Frontend (new terminal)
cd frontend
echo "VITE_API_URL=http://localhost:5000/api" > .env.local
npm install
npm run dev     # → http://localhost:5173
```

---

## ⚠️ Render Free Tier Notes

| Limitation | Impact | Solution |
|-----------|--------|----------|
| Service sleeps after 15 min | First request takes 30-50s | Normal — free tier |
| PostgreSQL expires after 90 days | Data lost | Upgrade to paid ($7/mo) before day 90 |
| Ephemeral disk (images) | Uploaded images lost on redeploy | Use Cloudinary (free tier available) |
| 512MB RAM | Fine for early-stage | Upgrade if traffic grows |
