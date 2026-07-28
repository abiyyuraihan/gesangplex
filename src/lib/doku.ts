import crypto from "crypto";

// ============================================================================
// DOKU CHECKOUT API
// Docs: https://developers.doku.com/accept-payments/doku-checkout/integration-guide/backend-integration
// ============================================================================

// Hardcoded fallbacks for sandbox/dev (Next.js Turbopack may fail to load .env.local)
// In production (Vercel), these will be overridden by actual env vars.
const DOKU_CLIENT_ID_FALLBACK = "BRN-0223-1785235369069";
const DOKU_SECRET_KEY_FALLBACK = "SK-ZFrA9OxOFhWzuFWZYnwA";

const DOKU_CONFIG = {
  get clientId(): string {
    return process.env.DOKU_CLIENT_ID || DOKU_CLIENT_ID_FALLBACK;
  },
  get secretKey(): string {
    return process.env.DOKU_SECRET_KEY || DOKU_SECRET_KEY_FALLBACK;
  },
  get baseUrl(): string {
    return process.env.DOKU_IS_PRODUCTION === "true"
      ? "https://api.doku.com"
      : "https://api-sandbox.doku.com";
  },
};

// ============================================================================
// SIGNATURE GENERATION (HMAC-SHA256)
// ============================================================================

/**
 * Generates the HMAC-SHA256 signature for DOKU Checkout API requests.
 *
 * Signature components (separated by \n):
 *   Client-Id:<CLIENT_ID>
 *   Request-Id:<REQUEST_ID>
 *   Request-Timestamp:<TIMESTAMP>
 *   Request-Target:<ENDPOINT_PATH>
 *   Digest:<SHA256_BASE64_OF_BODY>
 *
 * The signature is: HMACSHA256=<base64(hmac-sha256(components, secretKey))>
 */
function generateSignature(
  requestId: string,
  timestamp: string,
  requestTarget: string,
  requestBody: string
): string {
  // 1. Generate digest: SHA-256 hash of request body, base64 encoded
  const digest = crypto
    .createHash("sha256")
    .update(requestBody)
    .digest("base64");

  // 2. Build signature components string
  const signatureComponents = [
    `Client-Id:${DOKU_CONFIG.clientId}`,
    `Request-Id:${requestId}`,
    `Request-Timestamp:${timestamp}`,
    `Request-Target:${requestTarget}`,
    `Digest:${digest}`,
  ].join("\n");

  // 3. HMAC-SHA256 sign with secret key
  const hmac = crypto
    .createHmac("sha256", DOKU_CONFIG.secretKey)
    .update(signatureComponents)
    .digest("base64");

  return `HMACSHA256=${hmac}`;
}

// ============================================================================
// GENERATE CHECKOUT URL
// ============================================================================

interface CheckoutParams {
  invoiceNumber: string;
  amount: number;
  callbackUrl?: string;
  paymentDueDate?: number; // minutes, default 60
}

interface CheckoutResponse {
  message: string[];
  response: {
    order: {
      amount: string;
      invoice_number: string;
      currency: string;
      session_id: string;
    };
    payment: {
      payment_due_date: number;
      token_id: string;
      url: string;
      expired_date: string;
    };
  };
}

/**
 * Creates a DOKU Checkout payment session and returns the payment URL.
 * The customer is redirected to this URL to complete payment (supports QRIS + other methods).
 */
export async function createCheckout(
  params: CheckoutParams
): Promise<CheckoutResponse> {
  const { invoiceNumber, amount, callbackUrl, paymentDueDate = 30 } = params;

  const requestTarget = "/checkout/v1/payment";
  const requestId = crypto.randomUUID();
  const timestamp = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");

  const requestBody = JSON.stringify({
    order: {
      amount: Math.round(amount),
      invoice_number: invoiceNumber,
      callback_url: callbackUrl,
      auto_redirect: true,
    },
    payment: {
      payment_due_date: paymentDueDate,
      payment_method_types: ["QRIS"],
    },
  });

  const signature = generateSignature(
    requestId,
    timestamp,
    requestTarget,
    requestBody
  );

  const response = await fetch(`${DOKU_CONFIG.baseUrl}${requestTarget}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Client-Id": DOKU_CONFIG.clientId,
      "Request-Id": requestId,
      "Request-Timestamp": timestamp,
      Signature: signature,
    },
    body: requestBody,
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("DOKU Checkout Error:", response.status, errorText);
    throw new Error(`DOKU Checkout Error: ${response.status} - ${errorText}`);
  }

  const data: CheckoutResponse = await response.json();
  return data;
}

// ============================================================================
// VERIFY NOTIFICATION SIGNATURE
// ============================================================================

/**
 * Verifies the HMAC-SHA256 signature from a DOKU payment notification (webhook).
 * Uses the same signature generation logic to compare.
 */
export function verifyNotificationSignature(
  clientId: string,
  requestId: string,
  requestTimestamp: string,
  requestTarget: string,
  requestBody: string,
  receivedSignature: string
): boolean {
  const digest = crypto
    .createHash("sha256")
    .update(requestBody)
    .digest("base64");

  const signatureComponents = [
    `Client-Id:${clientId}`,
    `Request-Id:${requestId}`,
    `Request-Timestamp:${requestTimestamp}`,
    `Request-Target:${requestTarget}`,
    `Digest:${digest}`,
  ].join("\n");

  const expectedHmac = crypto
    .createHmac("sha256", DOKU_CONFIG.secretKey)
    .update(signatureComponents)
    .digest("base64");

  const expectedSignature = `HMACSHA256=${expectedHmac}`;

  try {
    return crypto.timingSafeEqual(
      Buffer.from(receivedSignature),
      Buffer.from(expectedSignature)
    );
  } catch {
    return false;
  }
}
