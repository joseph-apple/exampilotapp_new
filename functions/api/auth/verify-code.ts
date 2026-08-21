/**
 * Cloudflare Pages Function — POST /api/auth/verify-code
 *
 * Verifies the HMAC token returned by send-verification together with the
 * 6-digit code the user entered. Completely stateless — no KV required.
 *
 * Body: { email: string, code: string, token: string }
 */

interface Env {
  OTP_SECRET?: string;
}

type TokenPayload = { email: string; code: string; exp: number };

async function parseToken(token: string, secret: string): Promise<TokenPayload | null> {
  const dot = token.indexOf(".");
  if (dot === -1) return null;
  try {
    const b64Payload = token.slice(0, dot);
    const b64Sig = token.slice(dot + 1);
    const payload = atob(b64Payload);
    const sigBytes = Uint8Array.from(atob(b64Sig), (c) => c.charCodeAt(0));

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes,
      new TextEncoder().encode(payload),
    );
    if (!valid) return null;
    return JSON.parse(payload) as TokenPayload;
  } catch {
    return null;
  }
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

  const { email, code, token } = body as {
    email?: string;
    code?: string;
    token?: string;
  };

  if (!email || !code || !token) {
    return new Response(
      JSON.stringify({ error: "Email, code, and token are required" }),
      { status: 400, headers: h },
    );
  }

  const secret = env.OTP_SECRET ?? "dev-secret-change-in-production";
  const data = await parseToken(token, secret);

  if (!data) {
    return new Response(
      JSON.stringify({ error: "Invalid or tampered verification token." }),
      { status: 400, headers: h },
    );
  }

  if (data.exp < Date.now()) {
    return new Response(
      JSON.stringify({ error: "Verification code has expired. Please request a new one." }),
      { status: 400, headers: h },
    );
  }

  if (data.email !== email.toLowerCase().trim()) {
    return new Response(
      JSON.stringify({ error: "Email mismatch." }),
      { status: 400, headers: h },
    );
  }

  if (data.code !== code.trim()) {
    return new Response(
      JSON.stringify({ error: "Invalid verification code. Please try again." }),
      { status: 400, headers: h },
    );
  }

  return new Response(
    JSON.stringify({ success: true, valid: true, message: "Email verified successfully." }),
    { status: 200, headers: h },
  );
};
