# GesanGplex Backend Workflow

Complete setup guide for the GesanGplex backend.

## 1. Environment Setup

Create a `.env.local` file in the project root with the following variables:

```env
# Database (Neon PostgreSQL)
DATABASE_URL="postgresql://username:password@hostname/database?sslmode=require"

# Auth.js
AUTH_SECRET="your-auth-secret-key"
AUTH_URL="http://localhost:3000"

# Google OAuth
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# Biteship (Shipping)
BITESHIP_API_KEY="your-biteship-api-key"

# DOKU Payment Gateway (QRIS)
DOKU_CLIENT_ID="your-doku-client-id"
DOKU_SECRET_KEY="your-doku-secret-key"
DOKU_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nyour-private-key\n-----END PRIVATE KEY-----"
DOKU_MERCHANT_ID="your-doku-merchant-id"
DOKU_IS_PRODUCTION="false"

# Cloudflare R2 (Optional - for product images)
CLOUDFLARE_R2_ACCESS_KEY_ID="your-access-key"
CLOUDFLARE_R2_SECRET_ACCESS_KEY="your-secret-key"
CLOUDFLARE_R2_BUCKET_NAME="gesangplex"
CLOUDFLARE_R2_ENDPOINT="https://your-account-id.r2.cloudflarestorage.com"
```

## 2. Google OAuth Setup

### Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Google+ API** and **Google Identity Services**

### Step 2: Configure OAuth Consent Screen

1. Navigate to **APIs & Services** → **OAuth consent screen**
2. Choose **External** user type
3. Fill in the app information:
   - App name: `GesanGplex`
   - User support email: Your email
   - Developer contact: Your email

### Step 3: Create OAuth Credentials

1. Navigate to **APIs & Services** → **Credentials**
2. Click **Create Credentials** → **OAuth 2.0 Client ID**
3. Application type: **Web application**
4. Add the following:

**Authorized JavaScript Origins:**

```
http://localhost:3000
https://your-production-domain.com
```

**Authorized Redirect URIs:**

```
http://localhost:3000/api/auth/callback/google
https://your-production-domain.com/api/auth/callback/google
```

5. Copy the **Client ID** and **Client Secret** to your `.env.local`

## 3. Neon Database Setup

### Step 1: Create Database

1. Go to [Neon Console](https://console.neon.tech/)
2. Create a new project
3. Copy the connection string to `DATABASE_URL`

### Step 2: Run Migrations

```bash
# Generate migrations from schema
npx drizzle-kit generate

# Push schema to database
npx drizzle-kit push

# (Optional) Open Drizzle Studio to view data
npx drizzle-kit studio
```

## 4. Running the Application

### Development

```bash
npm run dev
```

### Testing

```bash
npm run test
```

### Production Build

```bash
npm run build
npm run start
```

## 5. API Reference

### Authentication

| Endpoint            | Method | Description         |
| ------------------- | ------ | ------------------- |
| `/api/auth/signin`  | GET    | Sign in page        |
| `/api/auth/signout` | POST   | Sign out            |
| `/api/auth/session` | GET    | Get current session |

### Admin (Protected - Admin Only)

| Endpoint              | Method | Description                           |
| --------------------- | ------ | ------------------------------------- |
| `/api/admin/products` | GET    | List all products                     |
| `/api/admin/products` | POST   | Create a product                      |
| `/api/admin/orders`   | GET    | List all orders (optional `?status=`) |

### Shipping

| Endpoint              | Method | Description                       |
| --------------------- | ------ | --------------------------------- |
| `/api/shipping/areas` | GET    | Search areas (`?input=`)          |
| `/api/shipping/rates` | POST   | Get shipping rates with insurance |

### Payment (DOKU QRIS)

| Endpoint                     | Method | Description                                  |
| ---------------------------- | ------ | -------------------------------------------- |
| `/api/payment/tokenizer`     | POST   | Generate DOKU QRIS payment code              |
| `/api/payment/notification`  | POST   | DOKU payment webhook (signature-verified)    |
| `/api/payment/status`        | GET    | Poll payment status (`?orderId=`)            |

## 6. Promoting a User to Admin

After first login, manually update the user role in the Neon database:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your-email@example.com';
```

Or use Drizzle Studio:

```bash
npx drizzle-kit studio
```
