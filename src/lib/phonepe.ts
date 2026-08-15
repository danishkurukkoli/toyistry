/**
 * PhonePe Standard Checkout (v2) — OAuth2 client_credentials auth, shared by the
 * order-creation and verification routes.
 *
 * API contract verified against developer.phonepe.com (Authorization, Create
 * Payment, Order Status references) — not guessed.
 */

const IS_PROD = process.env.NEXT_PUBLIC_PHONEPE_ENV === "production";

// Token and Pay/Status APIs live on different path prefixes under (in prod) the
// same host — confirmed against the docs, not a typo.
const TOKEN_BASE = IS_PROD
  ? "https://api.phonepe.com/apis/identity-manager"
  : "https://api-preprod.phonepe.com/apis/pg-sandbox";

export const PHONEPE_PG_BASE = IS_PROD
  ? "https://api.phonepe.com/apis/pg"
  : "https://api-preprod.phonepe.com/apis/pg-sandbox";

let cachedToken: { accessToken: string; expiresAt: number } | null = null;

/** Fetches an OAuth token, cached in memory and refreshed ~2 min before it expires. */
export async function getPhonePeAccessToken(): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.expiresAt - 120 > now) {
    return cachedToken.accessToken;
  }

  const clientId = process.env.PHONEPE_CLIENT_ID;
  const clientSecret = process.env.PHONEPE_CLIENT_SECRET;
  const clientVersion = process.env.PHONEPE_CLIENT_VERSION || "1";
  if (!clientId || !clientSecret) {
    throw new Error("PhonePe credentials not configured");
  }

  const res = await fetch(`${TOKEN_BASE}/v1/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      client_version: clientVersion,
      grant_type: "client_credentials",
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    console.error("PhonePe auth failed:", { httpStatus: res.status, data });
    throw new Error(data?.message || "Failed to authenticate with PhonePe");
  }

  cachedToken = { accessToken: data.access_token, expiresAt: Number(data.expires_at) };
  return cachedToken.accessToken;
}

export type PhonePeOutcome = "paid" | "pending" | "failed";

/**
 * PhonePe's order state is one of COMPLETED / PENDING / FAILED. PENDING (still
 * settling) and an inconclusive API error are never reported as "failed" — a
 * customer who actually paid must never be told they weren't charged.
 */
export async function getPhonePeOrderStatus(
  merchantOrderId: string
): Promise<{ outcome: PhonePeOutcome; state?: string; reason?: string; amount?: number }> {
  // Token acquisition can itself fail (network blip, transient PhonePe auth outage).
  // That's just as inconclusive as a bad status response, so it's contained here
  // rather than thrown — a caller-level try/catch would 500 the whole request and
  // lose the "we don't know yet, keep polling" nuance.
  let accessToken: string;
  try {
    accessToken = await getPhonePeAccessToken();
  } catch (err) {
    return { outcome: "pending", reason: err instanceof Error ? err.message : "Auth failed" };
  }

  const res = await fetch(
    `${PHONEPE_PG_BASE}/checkout/v2/order/${encodeURIComponent(merchantOrderId)}/status?details=false&errorContext=true`,
    { headers: { Authorization: `O-Bearer ${accessToken}` }, cache: "no-store" }
  );
  const data = await res.json();

  if (!res.ok) {
    // Only a 404 proves the order doesn't exist. An auth hiccup or PhonePe outage
    // means we simply don't know the state yet.
    return {
      outcome: res.status === 404 ? "failed" : "pending",
      reason: data?.message || `PhonePe returned ${res.status}`,
    };
  }

  const state: string = data.state;
  if (state === "COMPLETED") return { outcome: "paid", state, amount: data.amount };
  if (state === "FAILED") return { outcome: "failed", state, reason: data.errorCode, amount: data.amount };
  // PENDING, or any state not in the documented set — treat as still-settling.
  return { outcome: "pending", state, amount: data.amount };
}
