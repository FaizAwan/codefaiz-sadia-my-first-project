// Teachers CRUD API (admin only, mounted in server.js under /api/admin/teachers).
const express = require("express");
const pool = require("./db");

const router = express.Router();
const STATUSES = ["active", "inactive"];

function clean(body) {
  return {
    full_name: String(body.full_name || "").trim(),
    email: String(body.email || "").trim().toLowerCase(),
    phone: String(body.phone || "").trim() || null,
    subject: String(body.subject || "").trim() || "Crochet",
    status: STATUSES.includes(body.status) ? body.status : "active"
  };
}

function validate(t) {
  if (!t.full_name) return "Full name is required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t.email)) return "Please enter a valid email.";
  return null;
}

// GET /api/admin/teachers
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, full_name, email, phone, subject, status, created_at FROM teachers ORDER BY id DESC");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Could not load teachers: " + err.message });
  }
});

// POST /api/admin/teachers
router.post("/", async (req, res) => {
  const t = clean(req.body);
  const problem = validate(t);
  if (problem) return res.status(400).json({ error: problem });
  try {
    const [result] = await pool.query(
      "INSERT INTO teachers (full_name, email, phone, subject, status) VALUES (?, ?, ?, ?, ?)",
      [t.full_name, t.email, t.phone, t.subject, t.status]);
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    const msg = err.code === "ER_DUP_ENTRY" ? "A teacher with this email already exists." : err.message;
    res.status(400).json({ error: msg });
  }
});

// PUT /api/admin/teachers/:id
router.put("/:id", async (req, res) => {
  const t = clean(req.body);
  const problem = validate(t);
  if (problem) return res.status(400).json({ error: problem });
  try {
    await pool.query(
      "UPDATE teachers SET full_name = ?, email = ?, phone = ?, subject = ?, status = ? WHERE id = ?",
      [t.full_name, t.email, t.phone, t.subject, t.status, req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    const msg = err.code === "ER_DUP_ENTRY" ? "A teacher with this email already exists." : err.message;
    res.status(400).json({ error: msg });
  }
});

// DELETE /api/admin/teachers/:id
router.delete("/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM teachers WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;