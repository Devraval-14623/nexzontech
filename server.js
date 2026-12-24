const crypto = require("node:crypto");
const path = require("node:path");
const express = require("express");
const Database = require("better-sqlite3");

const app = express();
const port = Number(process.env.PORT || 3000);
const adminPassword = process.env.ADMIN_PASSWORD;
const adminApiKey = process.env.ADMIN_API_KEY;
const dbPath = process.env.DATABASE_PATH || path.join(__dirname, "data", "inquiries.sqlite");
const publicDir = path.join(__dirname, "nexzontech");

require("node:fs").mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS inquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    service TEXT NOT NULL,
    idea TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));

const sessions = new Map();

function readCookies(req) {
  return Object.fromEntries(
    String(req.headers.cookie || "")
      .split(";")
      .map((part) => part.trim().split("="))
      .filter((part) => part.length === 2)
      .map(([key, value]) => [key, decodeURIComponent(value)])
  );
}

function requireAdmin(req, res, next) {
  const token = readCookies(req).nexzon_admin;
  const sessionIsValid = token && sessions.has(token);
  const authorization = req.get("authorization") || "";
  const apiKey = authorization.match(/^Bearer (.+)$/i)?.[1];
  const providedKey = Buffer.from(apiKey || "");
  const configuredKey = Buffer.from(adminApiKey || "");
  const apiKeyIsValid = configuredKey.length > 0
    && providedKey.length === configuredKey.length
    && crypto.timingSafeEqual(providedKey, configuredKey);

  if (sessionIsValid || apiKeyIsValid) return next();
  res.redirect("/admin/login");
}

app.get("/admin/login", (req, res) => {
  res.sendFile(path.join(__dirname, "admin-login.html"));
});

app.post("/admin/login", (req, res) => {
  if (!adminPassword) {
    return res.status(500).json({ error: "ADMIN_PASSWORD is not configured" });
  }
  const password = typeof req.body.password === "string" ? req.body.password : "";
  const a = Buffer.from(password);
  const b = Buffer.from(adminPassword);
  const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!valid) return res.status(401).json({ error: "Invalid password" });

  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, Date.now());
  res.setHeader(
    "Set-Cookie",
    `nexzon_admin=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${60 * 60 * 8}`
  );
  res.json({ ok: true });
});

app.post("/admin/logout", requireAdmin, (req, res) => {
  sessions.delete(readCookies(req).nexzon_admin);
  res.setHeader("Set-Cookie", "nexzon_admin=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0");
  res.json({ ok: true });
});

app.get("/admin", requireAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, "admin.html"));
});

app.post("/api/inquiries", (req, res) => {
  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  const email = typeof req.body.email === "string" ? req.body.email.trim() : "";
  const service = typeof req.body.service === "string" ? req.body.service.trim() : "";
  const idea = typeof req.body.idea === "string" ? req.body.idea.trim() : "";

  if (name.length < 2 || name.length > 100) return res.status(400).json({ error: "Enter a valid name" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return res.status(400).json({ error: "Enter a valid email address" });
  }
  if (!service || service.length > 100) return res.status(400).json({ error: "Choose a service" });
  if (idea.length < 10 || idea.length > 5000) {
    return res.status(400).json({ error: "Tell us a little more about your project" });
  }

  const result = db.prepare(
    "INSERT INTO inquiries (name, email, service, idea) VALUES (?, ?, ?, ?)"
  ).run(name, email, service, idea);
  res.status(201).json({ id: result.lastInsertRowid });
});

app.get("/api/admin/inquiries", requireAdmin, (req, res) => {
  const rows = db.prepare(
    "SELECT id, name, email, service, idea, status, created_at FROM inquiries ORDER BY id DESC"
  ).all();
  res.json(rows);
});

app.patch("/api/admin/inquiries/:id", requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const status = typeof req.body.status === "string" ? req.body.status : "";
  if (!Number.isInteger(id) || !["new", "contacted", "closed"].includes(status)) {
    return res.status(400).json({ error: "Invalid inquiry or status" });
  }
  const result = db.prepare("UPDATE inquiries SET status = ? WHERE id = ?").run(status, id);
  if (!result.changes) return res.status(404).json({ error: "Inquiry not found" });
  res.json({ ok: true });
});

app.use(express.static(publicDir));

app.listen(port, () => {
  console.log(`Nexzon Technologies is running at http://localhost:${port}`);
});
