/**
 * Local development API server — mirrors the Cloudflare Pages Functions exactly.
 *
 * Run via: tsx watch server.ts   (started automatically by `npm run dev`)
 *
 * Uses the same HMAC-token approach as the Pages Functions so behaviour is
 * identical locally and in production.
 *
 * Optional environment variables (put in a .env file or export before running):
 *   OTP_SECRET       — token signing secret (defaults to a dev placeholder)
 *   RESEND_API_KEY   — Resend API key; if absent, OTP is logged + returned as devCode
 *   SMTP_FROM        — "From" address for emails
 *   PORT             — port to listen on (default 3001)
 */

import express from "express";
import { createHmac, timingSafeEqual } from "crypto";

const app = express();
app.use(express.json());

// ── HMAC token helpers ────────────────────────────────────────────────────────

function buildToken(email: string, code: string, secret: string): string {
  const exp = Date.now() + 10 * 60 * 1000;
  const payload = JSON.stringify({ email, code, exp });
  const sig = createHmac("sha256", secret).update(payload).digest("base64");
  return Buffer.from(payload).toString("base64") + "." + sig;
}

type TokenPayload = { email: string; code: string; exp: number };

function parseToken(token: string, secret: string): TokenPayload | null {
  const dot = token.indexOf(".");
  if (dot === -1) return null;
  try {
    const b64Payload = token.slice(0, dot);
    const b64Sig = token.slice(dot + 1);
    const payload = Buffer.from(b64Payload, "base64").toString();
    const expected = createHmac("sha256", secret).update(payload).digest("base64");
    // Constant-time comparison
    const a = Buffer.from(expected);
    const b = Buffer.from(b64Sig);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    return JSON.parse(payload) as TokenPayload;
  } catch {
    return null;
  }
}

// ── Routes ────────────────────────────────────────────────────────────────────

app.post("/api/auth/send-verification", async (req, res) => {
  const { email: rawEmail } = req.body as { email?: string };
  if (!rawEmail || typeof rawEmail !== "string" || !rawEmail.includes("@")) {
    res.status(400).json({ error: "Valid email address is required" });
    return;
  }

  const email = rawEmail.toLowerCase().trim();
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const secret = process.env.OTP_SECRET ?? "dev-secret-change-in-production";
  const token = buildToken(email, code, secret);

  // Try Resend if configured
  if (process.env.RESEND_API_KEY) {
    try {
      const emailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: process.env.SMTP_FROM ?? "ExamPilot <noreply@exampilot.app>",
          to: [email],
          subject: "Your ExamPilot verification code",
          text: `Your ExamPilot verification code is: ${code}\n\nThis code expires in 10 minutes.`,
          html: `<div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:40px 24px;"><h1 style="color:#0f1724;">Verify your email</h1><div style="background:#f0f4ff;border-radius:12px;padding:24px;text-align:center;"><span style="font-size:36px;font-weight:700;letter-spacing:8px;color:#1d4ed8;">${code}</span></div><p style="color:#9ca3af;font-size:14px;">This code expires in 10 minutes.</p></div>`,
        }),
      });
      if (emailRes.ok) {
        res.json({ success: true, token, message: "Verification code sent to your email." });
        return;
      }
    } catch {
      // fall through
    }
  }

  // Dev mode — log and return devCode
  console.log(`[ExamPilot] OTP for ${email}: ${code}`);
  res.json({
    success: true,
    token,
    message: process.env.RESEND_API_KEY
      ? "Email failed to send — code shown below."
      : "No email configured — code shown below for development.",
    devCode: code,
  });
});

app.post("/api/auth/verify-code", (req, res) => {
  const { email, code, token } = req.body as {
    email?: string;
    code?: string;
    token?: string;
  };

  if (!email || !code || !token) {
    res.status(400).json({ error: "Email, code, and token are required" });
    return;
  }

  const secret = process.env.OTP_SECRET ?? "dev-secret-change-in-production";
  const data = parseToken(token, secret);

  if (!data) {
    res.status(400).json({ error: "Invalid or tampered verification token." });
    return;
  }
  if (data.exp < Date.now()) {
    res.status(400).json({ error: "Verification code has expired. Please request a new one." });
    return;
  }
  if (data.email !== email.toLowerCase().trim()) {
    res.status(400).json({ error: "Email mismatch." });
    return;
  }
  if (data.code !== code.trim()) {
    res.status(400).json({ error: "Invalid verification code. Please try again." });
    return;
  }

  res.json({ success: true, valid: true, message: "Email verified successfully." });
});

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT ?? 3001;
app.listen(PORT, () => {
  console.log(`[ExamPilot] Dev API server on http://localhost:${PORT}`);
  if (!process.env.OTP_SECRET) {
    console.log("[ExamPilot] OTP_SECRET not set — using dev placeholder (fine for local dev).");
  }
  if (!process.env.RESEND_API_KEY) {
    console.log("[ExamPilot] No RESEND_API_KEY — OTP codes will be returned in the API response.");
  }
});
