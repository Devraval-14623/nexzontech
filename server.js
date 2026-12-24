const crypto = require("node:crypto");
const path = require("node:path");
const express = require("express");

const app = express();
const port = Number(process.env.PORT || 3000);
const adminPassword = process.env.ADMIN_PASSWORD;
const adminApiKey = process.env.ADMIN_API_KEY;
const publicDir = path.join(__dirname, "nexzontech");
const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
const supabasePublishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const services = new Set([
  "Basic Business Website",
  "Restaurant Website",
  "E-commerce Website",
  "Custom Website",
  "Website Maintenance",
  "Website Redesign",
  "Data Analytics",
]);

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));

const sessions = new Map();

function hasSupabaseConfig() {
  return Boolean(supabaseUrl && supabasePublishableKey && supabaseSecretKey);
}

async function supabaseRequest(endpoint, { method = "GET", body, prefer } = {}) {
  const response = await fetch(`${supabaseUrl}/rest/v1/${endpoint}`, {
    method,
    headers: {
      apikey: supabasePublishableKey,
      Authorization: `Bearer ${supabaseSecretKey}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(prefer ? { Prefer: prefer } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Supabase returned HTTP ${response.status}: ${detail}`);
  }
  if (response.status === 204) return null;
  return response.json();
}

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

app.post("/api/inquiries", async (req, res) => {
  if (!hasSupabaseConfig()) {
    return res.status(503).json({ error: "Inquiry storage is not configured" });
  }

  const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
  const email = typeof req.body.email === "string" ? req.body.email.trim() : "";
  const service = typeof req.body.service === "string" ? req.body.service.trim() : "";
  const idea = typeof req.body.idea === "string" ? req.body.idea.trim() : "";

  if (name.length < 2 || name.length > 100) return res.status(400).json({ error: "Enter a valid name" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return res.status(400).json({ error: "Enter a valid email address" });
  }
  if (!services.has(service)) return res.status(400).json({ error: "Choose a valid service" });
  if (idea.length < 10 || idea.length > 5000) {
    return res.status(400).json({ error: "Tell us a little more about your project" });
  }

  try {
    const rows = await supabaseRequest("inquiries?select=id", {
      method: "POST",
      body: { name, email, service, idea },
      prefer: "return=representation",
    });
    if (!Array.isArray(rows) || rows.length !== 1 || !rows[0].id) {
      throw new Error("Supabase did not return the saved inquiry");
    }
    res.status(201).json({ id: rows[0].id });
  } catch (error) {
    console.error("Could not save project inquiry:", error);
    res.status(502).json({ error: "Could not save your enquiry. Please try again later." });
  }
});

app.get("/api/admin/inquiries", requireAdmin, async (req, res) => {
  if (!hasSupabaseConfig()) {
    return res.status(503).json({ error: "Inquiry storage is not configured" });
  }
  try {
    const rows = await supabaseRequest(
      "inquiries?select=id,name,email,service,idea,status,created_at&order=id.desc"
    );
    res.json(rows);
  } catch (error) {
    console.error("Could not load project inquiries:", error);
    res.status(502).json({ error: "Could not load enquiries. Please try again later." });
  }
});

app.patch("/api/admin/inquiries/:id", requireAdmin, async (req, res) => {
  if (!hasSupabaseConfig()) {
    return res.status(503).json({ error: "Inquiry storage is not configured" });
  }
  const id = Number(req.params.id);
  const status = typeof req.body.status === "string" ? req.body.status : "";
  if (!Number.isInteger(id) || !["new", "contacted", "closed"].includes(status)) {
    return res.status(400).json({ error: "Invalid inquiry or status" });
  }
  try {
    const rows = await supabaseRequest(`inquiries?id=eq.${id}&select=id`, {
      method: "PATCH",
      body: { status },
      prefer: "return=representation",
    });
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(404).json({ error: "Inquiry not found" });
    }
    res.json({ ok: true });
  } catch (error) {
    console.error("Could not update project inquiry:", error);
    res.status(502).json({ error: "Could not update the enquiry. Please try again later." });
  }
});

app.use(express.static(publicDir));

app.listen(port, () => {
  console.log(`Nexzon Technologies is running at http://localhost:${port}`);
});
