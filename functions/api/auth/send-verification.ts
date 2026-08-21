/**
 * Cloudflare Pages Function — POST /api/auth/send-verification
 *
 * Generates a 6-digit OTP, signs it into an HMAC token (stateless — no KV needed),
 * optionally emails it via Resend, and always returns { token } so the client can
 * pass it back to the verify endpoint.
 *
 * Environment variables (set in Cloudflare Pages dashboard → Settings → Environment variables):
 *   OTP_SECRET       — random string used to sign tokens  (REQUIRED in production)
 *   RESEND_API_KEY   — Resend API key for sending emails  (optional; omit for dev-only)
 *   SMTP_FROM        — "From" address, e.g. "ExamPilot <noreply@exampilot.app>"
 *
 * For local wrangler dev, put these in a .dev.vars file (never commit it).
 */

interface Env {
  OTP_SECRET?: string;
  RESEND_API_KEY?: string;
  SMTP_FROM?: string;
}

async function buildToken(email: string, code: string, secret: string): Promise<string> {
  const exp = Date.now() + 10 * 60 * 1000; // 10 minutes
  const payload = JSON.stringify({ email, code, exp });
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  const sigB64 = btoa(String.fromCharCode(...new Uint8Array(sig)));
  return btoa(payload) + "." + sigB64;
}

export const onRequestPost = async ({
  request,
  env,
}: {
  request: Request;
  env: Env;
}): Promise<Response> => {
  const h = { "Content-Type": "application/json" };

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), { status: 400, headers: h });
  }

  const rawEmail = body.email;
  if (!rawEmail || typeof rawEmail !== "string" || !rawEmail.includes("@")) {
    return new Response(
      JSON.stringify({ error: "Valid email address is required" }),
      { status: 400, headers: h },
    );
  }

  const email = rawEmail.toLowerCase().trim();
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const secret = env.OTP_SECRET ?? "dev-secret-change-in-production";
  const token = await buildToken(email, code, secret);

  // ── Try to send via Resend if configured ──────────────────────────────
  if (env.RESEND_API_KEY) {
    try {
      const emailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: env.SMTP_FROM ?? "ExamPilot <noreply@exampilot.app>",
          to: [email],
          subject: "Your ExamPilot verification code",
          text: `Your ExamPilot verification code is: ${code}\n\nThis code expires in 10 minutes.`,
          html: `
            <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:480px;margin:0 auto;padding:40px 24px;">
              <h1 style="color:#0f1724;font-size:24px;margin:0 0 8px;">Verify your email</h1>
              <p style="color:#6b7280;margin:0 0 32px;">Enter the code below to verify your ExamPilot account.</p>
              <div style="background:#f0f4ff;border-radius:12px;padding:24px;text-align:center;margin-bottom:32px;">
                <span style="font-size:36px;font-weight:700;letter-spacing:8px;color:#1d4ed8;">${code}</span>
              </div>
              <p style="color:#9ca3af;font-size:14px;">This code expires in 10 minutes.</p>
            </div>
          `,
        }),
      });
      if (emailRes.ok) {
        return new Response(
          JSON.stringify({ success: true, token, message: "Verification code sent to your email." }),
          { status: 200, headers: h },
        );
      }
    } catch {
      // fall through to dev-mode response
    }
  }

  // ── Dev mode — return code in response ────────────────────────────────
  return new Response(
    JSON.stringify({
      success: true,
      token,
      message: env.RESEND_API_KEY
        ? "Email failed to send — code shown below."
        : "No email configured — code shown below for development.",
      devCode: code,
    }),
    { status: 200, headers: h },
  );
};
