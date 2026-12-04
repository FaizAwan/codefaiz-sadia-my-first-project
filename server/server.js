// Loop of Love backend: Express API + static site + admin panel.
require("dotenv").config();
const path = require("path");
const fs = require("fs");
const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const pool = require("./db");
const uploadRouter = require("./upload");
const teachersRouter = require("./teachers");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = path.join(__dirname, "..");

// Make sure the uploads folder exists
fs.mkdirSync(path.join(ROOT, "uploads"), { recursive: true });

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || "dev-secret-change-me",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", maxAge: 1000 * 60 * 60 * 8 }
}));

// Static files: the shop site and uploaded images
app.use(express.static(ROOT));
app.use("/uploads", express.static(path.join(ROOT, "uploads")));

// Require an admin session for protected routes
function requireAdmin(req, res, next) {
  if (req.session && req.session.admin) return next();
  res.status(401).json({ error: "Your session has expired. Please log in again." });
}

// Create the default admin account if it does not exist yet
async function ensureAdmin() {
  const username = process.env.ADMIN_USERNAME || "admin";
  const password = process.env.ADMIN_PASSWORD || "loveloop123";
  const [rows] = await pool.query("SELECT id FROM admins WHERE username = ?", [username]);
  if (rows.length === 0) {
    const hash = await bcrypt.hash(password, 10);
    await pool.query("INSERT INTO admins (username, password_hash) VALUES (?, ?)", [username, hash]);
    console.log(`Created admin account "${username}"`);
  }
}

// ---------- Public API ----------

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, database: "connected" });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/api/catalog", async (req, res) => {
  try {
    const [categories] = await pool.query(
      "SELECT id, slug, label FROM categories ORDER BY id");
    const [products] = await pool.query(`
      SELECT p.id, p.name, p.description, p.price, p.emoji, p.image_url AS image,
             p.background, c.slug AS category
      FROM products p JOIN categories c ON c.id = p.category_id
      ORDER BY p.id`);
    res.json({
      categories: categories.map(c => ({ id: c.slug, label: c.label })),
      products: products.map(p => ({ ...p, price: Number(p.price) }))
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/orders", async (req, res) => {
  const { name, email, items } = req.body;
  if (!name || !email || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Name, email and at least one item are required." });
  }
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let total = 0;
    const lines = [];
    for (const item of items) {
      const [rows] = await conn.query("SELECT id, name, price FROM products WHERE id = ?", [item.id]);
      if (rows.length === 0) throw new Error(`Product ${item.id} no longer exists.`);
      const product = rows[0];
      const qty = Math.max(1, parseInt(item.qty, 10) || 1);
      total += Number(product.price) * qty;
      lines.push({ product, qty, size: item.size || "Medium", color: item.color || "Red" });
    }
    const code = "LOL-" + Date.now().toString(36).toUpperCase();
    const [result] = await conn.query(
      "INSERT INTO orders (order_code, customer_name, customer_email, total) VALUES (?, ?, ?, ?)",
      [code, name.trim(), email.trim(), total.toFixed(2)]);
    for (const l of lines) {
      await conn.query(
        `INSERT INTO order_items (order_id, product_id, product_name, size, color, unit_price, quantity)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [result.insertId, l.product.id, l.product.name, l.size, l.color, l.product.price, l.qty]);
    }
    await conn.commit();
    res.status(201).json({ ok: true, orderCode: code, total: total.toFixed(2) });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// ---------- Admin auth ----------

app.post("/api/admin/login", async (req, res) => {
  const { username, password } = req.body;
  try {
    const [rows] = await pool.query("SELECT * FROM admins WHERE username = ?", [username || ""]);
    if (rows.length === 0 || !(await bcrypt.compare(password || "", rows[0].password_hash))) {
      return res.status(401).json({ error: "Wrong username or password." });
    }
    req.session.admin = { id: rows[0].id, username: rows[0].username };
    res.json({ ok: true, username: rows[0].username });
  } catch (err) {
    res.status(500).json({ error: "Login failed: " + err.message });
  }
});

app.post("/api/admin/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get("/api/admin/me", (req, res) => {
  res.json({ loggedIn: !!(req.session && req.session.admin) });
});

// ---------- Admin: dashboard ----------

app.get("/api/admin/stats", requireAdmin, async (req, res) => {
  try {
    const [[products]] = await pool.query("SELECT COUNT(*) AS n FROM products");
    const [[categories]] = await pool.query("SELECT COUNT(*) AS n FROM categories");
    const [[orders]] = await pool.query("SELECT COUNT(*) AS n FROM orders");
    const [[revenue]] = await pool.query(
      "SELECT COALESCE(SUM(total), 0) AS sum FROM orders WHERE status <> 'cancelled'");
    const [byCategory] = await pool.query(`
      SELECT c.label, COUNT(p.id) AS count
      FROM categories c LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id, c.label ORDER BY c.id`);
    res.json({
      products: products.n,
      categories: categories.n,
      orders: orders.n,
      revenue: Number(revenue.sum),
      byCategory
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- Admin: categories ----------

app.get("/api/admin/categories", requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT c.id, c.slug, c.label, COUNT(p.id) AS productCount
      FROM categories c LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id, c.slug, c.label ORDER BY c.id`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/admin/categories", requireAdmin, async (req, res) => {
  const label = (req.body.label || "").trim();
  if (!label) return res.status(400).json({ error: "Category name is required." });
  const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 50) || "cat" + Date.now();
  try {
    const [result] = await pool.query(
      "INSERT INTO categories (slug, label) VALUES (?, ?)", [slug, label]);
    res.status(201).json({ id: result.insertId, slug, label });
  } catch (err) {
    res.status(400).json({ error: "A category with this name already exists." });
  }
});

app.delete("/api/admin/categories/:id", requireAdmin, async (req, res) => {
  try {
    await pool.query("DELETE FROM categories WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: "Cannot delete: this category still has products." });
  }
});

// ---------- Admin: products ----------

app.get("/api/admin/products", requireAdmin, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.id, p.name, p.description, p.price, p.emoji, p.image_url AS image,
             p.background, p.category_id, c.label AS categoryLabel
      FROM products p JOIN categories c ON c.id = p.category_id
      ORDER BY p.id DESC`);
    res.json(rows.map(r => ({ ...r, price: Number(r.price) })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/admin/products", requireAdmin, async (req, res) => {
  const { name, description, price, emoji, image, category_id } = req.body;
  if (!name || isNaN(parseFloat(price)) || !category_id) {
    return res.status(400).json({ error: "Name, price and category are required." });
  }
  try {
    const [result] = await pool.query(
      `INSERT INTO products (category_id, name, description, price, emoji, image_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [category_id, name.trim(), description || "", parseFloat(price), emoji || "🧶", image || null]);
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put("/api/admin/products/:id", requireAdmin, async (req, res) => {
  const { name, description, price, emoji, image, category_id } = req.body;
  try {
    await pool.query(
      `UPDATE products SET category_id = ?, name = ?, description = ?, price = ?, emoji = ?, image_url = ?
       WHERE id = ?`,
      [category_id, name.trim(), description || "", parseFloat(price), emoji || "🧶", image || null, req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete("/api/admin/products/:id", requireAdmin, async (req, res) => {
  try {
    await pool.query("DELETE FROM products WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: "Cannot delete a product that appears in orders." });
  }
});

// ---------- Admin: teachers ----------
app.use("/api/admin/teachers", requireAdmin, teachersRouter);

// ---------- Admin: image upload ----------
app.use("/api/admin/upload", requireAdmin, uploadRouter);

// ---------- Admin: orders ----------

app.get("/api/admin/orders", requireAdmin, async (req, res) => {
  try {
    const [orders] = await pool.query(
      "SELECT * FROM orders ORDER BY created_at DESC, id DESC");
    const [items] = await pool.query("SELECT * FROM order_items ORDER BY id");
    const result = orders.map(o => ({
      ...o,
      total: Number(o.total),
      items: items.filter(i => i.order_id === o.id).map(i => ({
        ...i, unit_price: Number(i.unit_price)
      }))
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/admin/orders/:id/status", requireAdmin, async (req, res) => {
  const allowed = ["pending", "paid", "shipped", "delivered", "cancelled"];
  const { status } = req.body;
  if (!allowed.includes(status)) return res.status(400).json({ error: "Invalid status." });
  try {
    await pool.query("UPDATE orders SET status = ? WHERE id = ?", [status, req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Fallback to the shop home page
app.get("/", (req, res) => res.sendFile(path.join(ROOT, "index.html")));

app.listen(PORT, async () => {
  console.log(`Loop of Love running at http://localhost:${PORT}`);
  console.log(`Admin panel: http://localhost:${PORT}/admin.html`);
  try {
    await ensureAdmin();
  } catch (err) {
    console.error("Database not ready. Import database/schema.sql and seed.sql, then check .env.");
    console.error(err.message);
  }
});