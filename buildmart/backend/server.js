require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const fs      = require('fs');
const bcrypt  = require('bcryptjs');
const pool    = require('./config/database');

const app  = express();
const PORT = process.env.PORT || 5000;

app.set('trust proxy', 1); // Required on Render

// ── CORS ─────────────────────────────────────────────────────
const allowed = [
  process.env.FRONTEND_URL,
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://localhost:3000',
].filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);
    if (process.env.NODE_ENV !== 'production') return cb(null, true);
    if (allowed.some(o => origin.startsWith(o))) return cb(null, true);
    return cb(null, true); // open for free tier ease
  },
  credentials: true,
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Routes ───────────────────────────────────────────────────
app.use('/api', require('./routes/index'));

// ── Health check ─────────────────────────────────────────────
app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'connected', ts: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: 'error', db: 'disconnected' });
  }
});

app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? 'Server error' : err.message,
  });
});

// ── Schema runner — executes SQL files safely ─────────────────
async function runSql(filepath) {
  let sql = fs.readFileSync(filepath, 'utf8');
  // Strip psql meta-commands and CREATE DATABASE (not valid in pg driver)
  sql = sql
    .replace(/^\\.*$/gm, '')           // remove \c, \i etc
    .replace(/CREATE\s+DATABASE\b[^;]+;/gi, '')  // remove CREATE DATABASE
    .replace(/^\s*--.*$/gm, '')        // remove comments
    .trim();

  // Split on semicolons and run each statement individually
  // This way one failing statement (e.g. duplicate index) doesn't block the rest
  const statements = sql.split(';').map(s => s.trim()).filter(s => s.length > 0);
  let ok = 0, skip = 0;
  for (const stmt of statements) {
    try {
      await pool.query(stmt);
      ok++;
    } catch (e) {
      // Silently skip already-exists errors (idempotent re-run)
      if (!e.message.includes('already exists') && !e.message.includes('duplicate')) {
        console.warn('  SQL warn:', e.message.slice(0, 100));
      }
      skip++;
    }
  }
  console.log(`  ✅ ${path.basename(filepath)}: ${ok} ok, ${skip} skipped`);
}

async function seedAdmin() {
  const email    = process.env.ADMIN_EMAIL    || 'admin@buildmart.in';
  const password = process.env.ADMIN_PASSWORD || 'Admin@123';
  const name     = process.env.ADMIN_NAME     || 'BuildMart Admin';
  const phone    = process.env.ADMIN_PHONE    || '9999999999';

  try {
    const { rows } = await pool.query("SELECT id FROM users WHERE role='admin' LIMIT 1");
    if (rows.length > 0) { console.log('✅ Admin already exists'); return; }

    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      `INSERT INTO users (name, email, phone, password_hash, role, is_verified, is_active)
       VALUES ($1,$2,$3,$4,'admin',true,true) ON CONFLICT (email) DO NOTHING`,
      [name, email, phone, hash]
    );
    console.log(`✅ Admin created: ${email} / ${password}`);
  } catch (e) {
    console.warn('Admin seed skipped:', e.message);
  }
}

async function start() {
  try {
    await pool.query('SELECT 1');
    console.log('✅ PostgreSQL connected');

    console.log('Applying schema...');
    await runSql(path.join(__dirname, 'config/schema.sql'));
    await runSql(path.join(__dirname, 'config/schema_v2.sql'));

    await seedAdmin();

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 BuildMart → http://localhost:${PORT} [${process.env.NODE_ENV || 'dev'}]`);
    });
  } catch (err) {
    console.error('❌ Fatal startup error:', err.message);
    process.exit(1);
  }
}

start();
