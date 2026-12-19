/* ==========================================================================
   server.js — Node server for hosts that run "npm start".
   No dependencies (Node 18+). It:
     - serves the static site (pages at the root, files under /assets/),
     - returns the branded 404.html for anything else,
     - never serves secrets or source (.env, .git, config/, *.php, *.md,
       server.js, package.json),
     - handles the contact form at POST /api/contact.php (the same address
       the page posts to, so PHP hosts and Node hosts both work), emailing
       enquiries through Resend.
   Settings come from environment variables, or a .env file next to this
   one (see .env.example). The port comes from PORT (set by the host).
   ========================================================================== */

"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = __dirname;

/* ---------- .env (host-set variables win) ---------- */

(function loadEnv() {
  const file = path.join(ROOT, ".env");
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const i = line.indexOf("=");
    const key = line.slice(0, i).trim();
    const value = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
})();

const env = (key, fallback = "") => {
  const v = process.env[key];
  return v === undefined || v === "" ? fallback : v;
};

const CONFIG = {
  port: Number(env("PORT", "3000")),
  resendKey: env("RESEND_API_KEY"),
  resendUrl: env("RESEND_API_URL", "https://api.resend.com/emails"),
  adminEmail: env("ADMIN_EMAIL"),
  fromEmail: env("CONTACT_FROM_EMAIL"),
  fromName: env("CONTACT_FROM_NAME", "Metaxur website"),
  siteUrl: env("SITE_URL", "https://metaxur.info"),
  rateMax: Number(env("CONTACT_RATE_LIMIT", "5")),
  rateWindowMs: 10 * 60 * 1000
};

/* ---------- Static files ---------- */

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8"
};

// Root-level files may only be pages and these few types; everything else
// public lives under /assets/.
const ROOT_TYPES = new Set([".html", ".svg", ".txt", ".xml", ".ico"]);

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN"
};

/** Map a URL path to a public file, or null if it must not be served. */
function resolvePublic(urlPath) {
  let p;
  try {
    p = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (p.includes("\0")) return null;
  if (p === "/" || p === "") p = "/index.html";
  if (p.endsWith("/")) p += "index.html";

  const segments = p.split("/").filter(Boolean);
  // No dotfiles or dot-folders anywhere (.env, .git, .htaccess …)
  if (segments.some((s) => s.startsWith("."))) return null;

  const ext = path.extname(p).toLowerCase();
  if (!TYPES[ext]) return null;

  const isRootFile = segments.length === 1;
  if (isRootFile && !ROOT_TYPES.has(ext)) return null;
  if (!isRootFile && segments[0] !== "assets") return null;

  const full = path.resolve(ROOT, "." + path.posix.normalize("/" + segments.join("/")));
  if (full !== ROOT && !full.startsWith(ROOT + path.sep)) return null;
  return full;
}

function sendFile(req, res, file, status = 200) {
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) return notFound(req, res);
    const ext = path.extname(file).toLowerCase();
    // Pages, styles and scripts change with each deploy: browsers re-check
    // them every time (a cheap 304 when unchanged). Images and fonts can be
    // cached for a day.
    const revalidate = [".html", ".css", ".js", ".svg", ".xml", ".txt"].includes(ext);
    const lastModified = stat.mtime.toUTCString();
    const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
    const headers = {
      ...SECURITY_HEADERS,
      "Cache-Control": revalidate ? "no-cache" : "public, max-age=86400",
      "Last-Modified": lastModified,
      ETag: etag
    };

    const fresh =
      status === 200 &&
      (req.headers["if-none-match"] === etag ||
        (!req.headers["if-none-match"] &&
          req.headers["if-modified-since"] &&
          new Date(req.headers["if-modified-since"]) >= new Date(lastModified)));
    if (fresh) {
      res.writeHead(304, headers);
      return res.end();
    }

    res.writeHead(status, {
      ...headers,
      "Content-Type": TYPES[ext],
      "Content-Length": stat.size
    });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

function notFound(req, res) {
  const page = path.join(ROOT, "404.html");
  fs.readFile(page, (err, body) => {
    res.writeHead(404, { ...SECURITY_HEADERS, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
    res.end(req.method === "HEAD" ? undefined : err ? "Not found" : body);
  });
}

/* ---------- Contact form (mirrors api/contact.php) ---------- */

const NOT_ACCEPTING = "Our contact form isn't accepting messages yet. Please try again later.";
const SEND_FAILED = "Sorry, your message couldn't be sent right now. Please try again in a few minutes.";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const rateBuckets = new Map(); // ip -> [timestamps]

function json(res, status, body, extra = {}) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(text),
    ...extra
  });
  res.end(text);
}

function readBody(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error("too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

const singleLine = (value, max) =>
  String(value ?? "")
    .replace(/\p{C}+/gu, " ")
    .replace(/\s+/gu, " ")
    .trim()
    .slice(0, max + 1);

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function clientIp(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return forwarded || req.socket.remoteAddress || "unknown";
}

async function handleContact(req, res) {
  if (req.method !== "POST") {
    return json(res, 405, { success: false, message: "Method not allowed." }, { Allow: "POST" });
  }

  // Only accept posts from this site's own pages.
  const origin = req.headers.origin;
  if (origin) {
    let originHost = "";
    try {
      originHost = new URL(origin).hostname.toLowerCase();
    } catch {
      /* invalid origin */
    }
    const host = String(req.headers.host || "").replace(/:\d+$/, "").toLowerCase();
    if (!originHost || originHost !== host) {
      return json(res, 403, { success: false, message: "Forbidden." });
    }
  }

  const type = String(req.headers["content-type"] || "");
  if (!type.startsWith("application/x-www-form-urlencoded")) {
    return json(res, 415, { success: false, message: "Unsupported form encoding." });
  }

  let form;
  try {
    form = new URLSearchParams(await readBody(req));
  } catch (err) {
    return json(res, err.status || 400, { success: false, message: "Your message is too long to send." });
  }

  const name = singleLine(form.get("name"), 100);
  const email = singleLine(form.get("email"), 254);
  const phone = singleLine(form.get("phone"), 30);
  const topic = singleLine(form.get("topic"), 100);
  const message = String(form.get("message") ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[^\P{C}\n\t]+/gu, "")
    .trim();

  // Bots: accept silently, send nothing.
  const honeypot = String(form.get("company_website") ?? "").trim();
  const elapsed = Number.parseInt(form.get("elapsed_seconds") ?? "0", 10) || 0;
  if (honeypot || elapsed < 3) return json(res, 200, { success: true });

  const errors = {};
  if (name.length < 2 || name.length > 100) errors.name = "Please enter your name.";
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) errors.email = "Please enter a valid email address.";
  if (phone && !/^[+()\d\s-]{7,20}$/.test(phone)) errors.phone = "Please enter a valid phone number, or leave it empty.";
  if (!topic || topic.length > 100) errors.topic = "Please choose what we can help you with.";
  if (message.length < 10) errors.message = "Please write a short message (at least 10 characters).";
  else if (message.length > 5000) errors.message = "Please keep your message under 5,000 characters.";
  if (Object.keys(errors).length) {
    return json(res, 422, { success: false, message: "Please check the highlighted fields and try again.", errors });
  }

  const recipients = CONFIG.adminEmail.split(",").map((a) => a.trim()).filter((a) => EMAIL_RE.test(a));
  if (!CONFIG.resendKey || !recipients.length || !EMAIL_RE.test(CONFIG.fromEmail)) {
    console.error("[contact] Mail is not configured: set RESEND_API_KEY, ADMIN_EMAIL and CONTACT_FROM_EMAIL.");
    return json(res, 503, { success: false, message: NOT_ACCEPTING });
  }

  // Rate limit per visitor (in memory; resets when the server restarts).
  const ip = clientIp(req);
  const now = Date.now();
  const stamps = (rateBuckets.get(ip) || []).filter((t) => t > now - CONFIG.rateWindowMs);
  if (stamps.length >= CONFIG.rateMax) {
    return json(
      res,
      429,
      { success: false, message: "You've sent several messages in a short time. Please wait a few minutes and try again." },
      { "Retry-After": String(CONFIG.rateWindowMs / 1000) }
    );
  }
  stamps.push(now);
  rateBuckets.set(ip, stamps);

  let siteHost = CONFIG.siteUrl;
  try {
    siteHost = new URL(CONFIG.siteUrl).hostname;
  } catch {
    /* keep as is */
  }

  const text = [
    `New message from the contact form on ${siteHost}.`,
    "",
    `Name:  ${name}`,
    `Email: ${email}`,
    `Phone: ${phone || "—"}`,
    `Topic: ${topic}`,
    "",
    "Message:",
    message,
    "",
    "—",
    `Reply to this email to answer ${name} directly.`
  ].join("\n");

  const row = (label, value) =>
    `<tr><td style="padding:6px 16px 6px 0;color:#5f554e;font-size:13px;text-transform:uppercase;letter-spacing:.08em;vertical-align:top">${label}</td><td style="padding:6px 0;font-size:15px;color:#1f1610">${value}</td></tr>`;

  const html =
    `<div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;color:#1f1610">` +
    `<div style="height:4px;background:#fe7620"></div>` +
    `<h1 style="font-size:20px;margin:24px 0 4px">New enquiry from ${escapeHtml(name)}</h1>` +
    `<p style="margin:0 0 20px;color:#5f554e;font-size:14px">Sent from the contact form on ${escapeHtml(siteHost)}.</p>` +
    `<table style="border-collapse:collapse;margin-bottom:20px">` +
    row("Name", escapeHtml(name)) +
    row("Email", `<a href="mailto:${escapeHtml(email)}" style="color:#b5460b">${escapeHtml(email)}</a>`) +
    row("Phone", phone ? escapeHtml(phone) : "—") +
    row("Topic", escapeHtml(topic)) +
    `</table>` +
    `<div style="padding:16px 20px;background:#f6f2ef;border-left:3px solid #b5460b;font-size:15px;line-height:1.6">` +
    escapeHtml(message).replace(/\n/g, "<br>") +
    `</div>` +
    `<p style="margin-top:20px;color:#5f554e;font-size:13px">Reply to this email to answer ${escapeHtml(name)} directly.</p>` +
    `</div>`;

  try {
    const response = await fetch(CONFIG.resendUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CONFIG.resendKey}`,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({
        from: `${CONFIG.fromName} <${CONFIG.fromEmail}>`,
        to: recipients,
        reply_to: email,
        subject: `New enquiry: ${topic} — ${name}`,
        text,
        html
      }),
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) {
      // Log the provider's reply (never the visitor's message).
      const detail = (await response.text().catch(() => "")).slice(0, 300);
      console.error(`[contact] Resend send failed: HTTP ${response.status} ${detail}`);
      return json(res, 502, { success: false, message: SEND_FAILED });
    }
  } catch (err) {
    console.error(`[contact] Resend request error: ${err.message}`);
    return json(res, 502, { success: false, message: SEND_FAILED });
  }

  return json(res, 200, { success: true });
}

/* ---------- Server ---------- */

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");

  if (pathname === "/api/contact.php" || pathname === "/api/contact") {
    handleContact(req, res).catch((err) => {
      console.error(`[contact] Unexpected error: ${err.message}`);
      if (!res.headersSent) json(res, 500, { success: false, message: SEND_FAILED });
    });
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { ...SECURITY_HEADERS, Allow: "GET, HEAD" });
    return res.end();
  }

  const file = resolvePublic(pathname);
  if (!file) return notFound(req, res);
  sendFile(req, res, file);
});

server.listen(CONFIG.port, "0.0.0.0", () => {
  console.log(`Metaxur site running on http://localhost:${CONFIG.port}`);
});
