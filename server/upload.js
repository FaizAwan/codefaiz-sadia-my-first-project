// Image upload handler using multer. Saves files into the uploads/ folder.
// Supports single and multiple uploads, plus listing the media library.
const path = require("path");
const fs = require("fs");
const express = require("express");
const multer = require("multer");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_EXT = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB per file
const MAX_FILES = 10;

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = Date.now() + "-" + Math.random().toString(36).slice(2, 8) + ext;
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_EXT.includes(ext) && file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only JPG, PNG, WEBP or GIF images are allowed."));
    }
  }
});

const router = express.Router();

// POST /api/admin/upload  (form field name: "image", one or more files)
router.post("/", (req, res) => {
  upload.array("image", MAX_FILES)(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ error: "An image is too large. The maximum size is 5 MB." });
      }
      if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
        return res.status(400).json({ error: `You can upload up to ${MAX_FILES} images at once.` });
      }
    }
    if (err) return res.status(400).json({ error: err.message });
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "No image selected." });
    }
    const files = req.files.map(f => ({
      url: "/uploads/" + f.filename,
      name: f.originalname,
      size: f.size
    }));
    // Single-image callers (product form) still get a top-level url
    res.status(201).json({ url: files[0].url, files });
  });
});

// GET /api/admin/upload  -> list every image in the media library, newest first
router.get("/", (req, res) => {
  try {
    const items = fs.readdirSync(UPLOAD_DIR)
      .filter(name => ALLOWED_EXT.includes(path.extname(name).toLowerCase()))
      .map(name => {
        const stat = fs.statSync(path.join(UPLOAD_DIR, name));
        return { url: "/uploads/" + name, name, size: stat.size, created: stat.mtime };
      })
      .sort((a, b) => new Date(b.created) - new Date(a.created));
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: "Could not read the media library." });
  }
});

// DELETE /api/admin/upload?name=file.jpg  -> remove one image file
router.delete("/", (req, res) => {
  const name = path.basename(req.query.name || "");
  if (!name || !ALLOWED_EXT.includes(path.extname(name).toLowerCase())) {
    return res.status(400).json({ error: "Invalid file name." });
  }
  const full = path.join(UPLOAD_DIR, name);
  if (!fs.existsSync(full)) return res.status(404).json({ error: "File not found." });
  fs.unlinkSync(full);
  res.json({ ok: true });
});

module.exports = router;