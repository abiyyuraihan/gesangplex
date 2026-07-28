import crypto from "crypto";
import fs from "fs";
import path from "path";

// ============================================================================
// CONFIGURATION
// ============================================================================

function loadPrivateKey(): string {
  // 1. Try reading from file first (most reliable)
  try {
    const keyPath = path.join(process.cwd(), "scripts", "keys", "private.pem");
    const key = fs.readFileSync(keyPath, "utf8");
    if (key) return key;
  } catch {
    // File not found, fall through to env var
  }

  // 2. Fallback to env var
  const envKey = process.env.DOKU_PRIVATE_KEY;
  if (!envKey) {
    throw new Error(
      "DOKU private key not found. Place it at scripts/keys/private.pem or set DOKU_PRIVATE_KEY env var."
    );
  }

  let key = envKey;
  // Handle escaped newlines from .env files
  key = key.replace(/\\n/g, "\n");
  // If the key doesn't have PEM headers, wrap it
  if (!key.includes("-----BEGIN")) {
    key = `-----BEGIN PRIVATE KEY-----\n${key}\n-----END PRIVATE KEY-----`;
  }
  return key;
}

const DOKU_CONFIG = {
  get clientId() {
    return process.env.DOKU_CLIENT_ID!;
  },
  get secretKey() {
    return process.env.DOKU_SECRET_KEY!;
  },
  get privateKey() {
    return loadPrivateKey();
  },
  get merchantId() {
    return process.env.DOKU_MERCHANT_ID!;
  },
  get baseUrl() {
    return process.env.DOKU_IS_PRODUCTION === "true"
      ? "https://api.doku.com"
      : "https://api-sandbox.doku.com";
  },
};

// ============================================================================
// TIMESTAMP
// ============================================================================

/**
 * Generates ISO 8601 timestamp in the format DOKU expects.
 * Example: "2026-07-28T10:15:00+07:00"
 */
export function getTimestamp(): string {
  const now = new Date();
  const offset = "+07:00"; // WIB (Indonesia Western Time)
  const pad = (n: number) => n.toString().padStart(2, "0");

  const year = now.getFullYear();
  const month = pad(now.getMonth() + 1);
  const day = pad(now.getDate());
  const hours = pad(now.getHours());
  const minutes = pad(now.getMinutes());
  const seconds = pad(now.getSeconds());

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}${offset}`;
}

// ============================================================================
// B2B ACCESS TOKEN (SHA256withRSA)
// ============================================================================

/**
 * Generates the X-SIGNATURE for B2B access token requests.
 * Algorithm: SHA256withRSA
 * StringToSign: clientId + "|" + timestamp
 */
function generateB2BSignature(timestamp: string): string {
  const stringToSign = `${DOKU_CONFIG.clientId}|${timestamp}`;
  const signer = crypto.createSign("SHA256");
  signer.update(stringToSign);
  signer.end();
  return signer.sign(DOKU_CONFIG.privateKey, "base64");
}

// Simple in-memory token cache
let cachedToken: { token: string; expiresAt: number } | null = null;

/**
 * Fetches a B2B access token from DOKU.
 * Caches the token until it expires.
 */
export async function getB2BAccessToken(): Promise<string> {
  // Return cached token if still valid (with 60s buffer)
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.token;
  }

  const timestamp = getTimestamp();
  const signature = generateB2BSignature(timestamp);

  const response = await fetch(
    `${DOKU_CONFIG.baseUrl}/authorization/v1/access-token/b2b`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CLIENT-KEY": DOKU_CONFIG.clientId,
        "X-TIMESTAMP": timestamp,
        "X-SIGNATURE": signature,
      },
      body: JSON.stringify({
        grantType: "client_credentials",
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error("DOKU B2B Token Error:", response.status, errorText);
    throw new Error(`Failed to get DOKU B2B access token: ${response.status}`);
  }

  const data = await response.json();

  // Cache the token
  // expiresIn is typically in seconds (e.g., 900 = 15 minutes)
  const expiresInMs = (data.expiresIn || 900) * 1000;
  cachedToken = {
    token: data.accessToken,
    expiresAt: Date.now() + expiresInMs,
  };

  return data.accessToken;
}

// ============================================================================
// TRANSACTION SIGNATURE (HMAC-SHA512)
// ============================================================================

/**
 * Generates the X-SIGNATURE for transactional API requests.
 * Algorithm: HMAC-SHA512
 * StringToSign: HTTPMethod + ":" + EndpointUrl + ":" + AccessToken + ":" +
 *               Lowercase(HexEncode(SHA-256(minify(RequestBody)))) + ":" + Timestamp
 */
function generateTransactionSignature(
  httpMethod: string,
  endpointUrl: string,
  accessToken: string,
  requestBody: string,
  timestamp: string
): string {
  // 1. SHA-256 hash of the minified request body
  const bodyHash = crypto
    .createHash("sha256")
    .update(requestBody)
    .digest("hex")
    .toLowerCase();

  // 2. Construct stringToSign
  const stringToSign = `${httpMethod}:${endpointUrl}:${accessToken}:${bodyHash}:${timestamp}`;

  // 3. HMAC-SHA512 with Secret Key
  const signature = crypto
    .createHmac("sha512", DOKU_CONFIG.secretKey)
    .update(stringToSign)
    .digest("base64");

  return signature;
}

// ============================================================================
// GENERATE QRIS
// ============================================================================

interface GenerateQRISParams {
  partnerReferenceNo: string; // Your unique order/transaction ID
  amount: number; // Amount in IDR (e.g., 150000)
  validityPeriod?: number; // QR validity in minutes (default: 30)
}

interface QRISResponse {
  responseCode: string;
  responseMessage: string;
  referenceNo: string;
  partnerReferenceNo: string;
  qrContent: string; // Raw QR content string to render as QR code
  qrUrl?: string; // Direct URL to QR image (if provided by DOKU)
  terminalId?: string;
}

/**
 * Generates a Dynamic QRIS payment code via DOKU SNAP Adapter API.
 */
export async function generateQRIS(
  params: GenerateQRISParams
): Promise<QRISResponse> {
  const { partnerReferenceNo, amount, validityPeriod = 30 } = params;

  const accessToken = await getB2BAccessToken();
  const timestamp = getTimestamp();
  const externalId = `${Date.now()}-${crypto.randomUUID().substring(0, 8)}`;
  const endpointUrl = "/snap-adapter/b2b/v1.0/qr/qr-mpm-generate";

  // Format amount as string with 2 decimal places
  const formattedAmount = amount.toFixed(2);

  const requestBody = JSON.stringify({
    partnerReferenceNo,
    amount: {
      value: formattedAmount,
      currency: "IDR",
    },
    merchantId: DOKU_CONFIG.merchantId,
    validityPeriod: `${validityPeriod}`,
  });

  const signature = generateTransactionSignature(
    "POST",
    endpointUrl,
    accessToken,
    requestBody,
    timestamp
  );

  const response = await fetch(`${DOKU_CONFIG.baseUrl}${endpointUrl}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
      "X-PARTNER-ID": DOKU_CONFIG.clientId,
      "X-EXTERNAL-ID": externalId,
      "X-TIMESTAMP": timestamp,
      "X-SIGNATURE": signature,
      "CHANNEL-ID": "H2H",
    },
    body: requestBody,
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("DOKU QRIS Error:", response.status, errorText);
    throw new Error(`Failed to generate QRIS: ${response.status}`);
  }

  const data: QRISResponse = await response.json();

  if (
    data.responseCode &&
    !data.responseCode.startsWith("200") &&
    !data.responseCode.startsWith("2007")
  ) {
    console.error("DOKU QRIS Error Response:", data);
    throw new Error(
      `DOKU QRIS Error: ${data.responseCode} - ${data.responseMessage}`
    );
  }

  return data;
}

// ============================================================================
// VERIFY NOTIFICATION SIGNATURE
// ============================================================================

/**
 * Verifies the HMAC-SHA512 signature from a DOKU payment notification (webhook).
 * Returns true if the signature is valid.
 */
export function verifyNotificationSignature(
  httpMethod: string,
  endpointUrl: string,
  accessToken: string,
  requestBody: string,
  timestamp: string,
  receivedSignature: string
): boolean {
  const bodyHash = crypto
    .createHash("sha256")
    .update(requestBody)
    .digest("hex")
    .toLowerCase();

  const stringToSign = `${httpMethod}:${endpointUrl}:${accessToken}:${bodyHash}:${timestamp}`;

  const expectedSignature = crypto
    .createHmac("sha512", DOKU_CONFIG.secretKey)
    .update(stringToSign)
    .digest("base64");

  try {
    return crypto.timingSafeEqual(
      Buffer.from(receivedSignature, "base64"),
      Buffer.from(expectedSignature, "base64")
    );
  } catch {
    return false;
  }
}
