# node-mysql-production-kit

> 🇮🇩 **Bahasa Indonesia:** Baca panduan belajar dan dokumentasi lengkap dalam Bahasa Indonesia di **[README.id.md](./README.id.md)**.

A production-ready REST API starter kit built with **Node.js**, **Express**, and **Sequelize (MySQL)**. Designed to bridge the gap between basic CRUD tutorials and real-world backend engineering—featuring **JWT Access & Refresh Token rotation**, **Role-Based Access Control (RBAC)**, **HMAC-SHA256 Webhook verification**, **Idempotency-Key handling**, **Rate Limiting**, and **Docker Compose** support.

---

## Core Architecture & Features

- **Layered Modular Structure:** Clean separation across `config`, `models`, `middlewares`, `controllers`, `routes`, and `utils`.
- **Auto-Loaded Sequelize Models:** Model files export `(sequelize) => sequelize.define(...)` and optional `Model.associate = (models) => ...`, automatically loaded and wired by `src/models/index.js`.
- **JWT Authentication + Refresh Token Rotation:** Short-lived access tokens paired with SHA-256 hashed, revocable refresh tokens stored in MySQL.
- **Role-Based Access Control (RBAC):** Route-level role guards (`admin`, `staff`, `user`) via reusable middleware.
- **HMAC-SHA256 Webhook Security & Replay Protection:** Validates `X-Api-Key`, `X-Timestamp` (configurable tolerance window), and constant-time `X-Signature` verification over the raw request body.
- **Idempotency Middleware:** Enforces `Idempotency-Key` headers on critical write endpoints (transactions & payment callbacks) to prevent duplicate processing on network retries.
- **Security & Operational Hardening:** `helmet` HTTP security headers, configurable CORS, tiered in-memory rate limiter (`Retry-After` support), centralized error handling, and graceful `SIGINT`/`SIGTERM` shutdown.
- **Containerized Setup:** Ready-to-run `Dockerfile` and `docker-compose.yml` (Node.js + MySQL 8.0 with healthcheck).

---

## Project Structure

```text
node-mysql-production-kit/
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── package.json
├── README.md
├── README.id.md
└── src/
    ├── config/
    │   ├── database.js               # Sequelize MySQL connection & pool config
    │   └── env.js                    # Centralized environment loader
    ├── controllers/
    │   ├── auth.controller.js        # Register, login, token rotation, logout, profile
    │   ├── health.controller.js      # DB connectivity & uptime probe
    │   └── transaction.controller.js # Transaction creation & HMAC payment webhook
    ├── middlewares/
    │   ├── auth.middleware.js        # Bearer JWT verification & RBAC role guard
    │   ├── errorHandler.js           # Centralized error response formatter
    │   ├── hmacAuth.middleware.js    # API Key + Timestamp + HMAC-SHA256 verifier
    │   ├── idempotency.middleware.js # Idempotency-Key deduplication & replay cache
    │   └── rateLimiter.js            # Sliding-window rate limiter with Retry-After
    ├── models/
    │   ├── index.js                  # Auto model loader (*.js except index.js) & associate(db)
    │   ├── IdempotencyRecord.js      # Cached responses per idempotency key
    │   ├── RefreshToken.js           # Hashed refresh tokens & revocation state
    │   ├── Transaction.js            # Sample financial transaction entity
    │   └── User.js                   # User account & role schema
    ├── routes/
    │   ├── auth.routes.js
    │   ├── health.routes.js
    │   ├── index.js
    │   ├── transaction.routes.js
    │   └── webhook.routes.js
    ├── utils/
    │   ├── crypto.js                 # SHA-256, HMAC-SHA256, timingSafeEqual
    │   └── jwt.js                    # Access & Refresh token sign/verify helpers
    ├── app.js                        # Express app, rawBody capture, global middleware
    └── server.js                     # DB sync, HTTP listener, graceful shutdown
```

---

## Quick Start

### Option A: Run with Docker Compose (Recommended)

```bash
git clone [https://github.com/PoietesDev/node-mysql-production-kit.git](https://github.com/PoietesDev/node-mysql-production-kit.git)
cd node-mysql-production-kit
docker compose up --build
```

The API will be available at `http://localhost:4000` once MySQL passes its health check.

### Option B: Run Locally

1. **Clone and install dependencies:**
   ```bash
   git clone [https://github.com/PoietesDev/node-mysql-production-kit.git](https://github.com/PoietesDev/node-mysql-production-kit.git)
   cd node-mysql-production-kit
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Update `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`, and secret keys in `.env`.

3. **Create the MySQL database:**
   ```sql
   CREATE DATABASE node_mysql_prod_db;
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```

---

## API Endpoints

Base prefix: `/api/v1`

| Method | Endpoint | Auth / Security | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Verify API status, uptime, and MySQL connectivity |
| `POST` | `/api/v1/auth/register` | Public | Register a new user and issue token pair |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and issue token pair |
| `POST` | `/api/v1/auth/refresh` | Public (Refresh Token) | Rotate refresh token and issue new access/refresh pair |
| `POST` | `/api/v1/auth/logout` | Public (Refresh Token) | Revoke an active refresh token |
| `GET` | `/api/v1/auth/me` | `Bearer JWT` | Get current authenticated user profile |
| `GET` | `/api/v1/auth/admin-check` | `Bearer JWT` + `admin` role | Verify RBAC role restriction |
| `GET` | `/api/v1/transactions` | `Bearer JWT` | List transactions (all for `admin`, own for others) |
| `POST` | `/api/v1/transactions` | `Bearer JWT` + `Idempotency-Key` | Create a new transaction safely |
| `POST` | `/api/v1/webhooks/payment-callback` | `HMAC Headers` + `Idempotency-Key` | Receive signed payment status updates (`PAID`/`FAILED`) |

---

## Security Flow Examples

### 1. Idempotent Transaction Creation

Send a unique `Idempotency-Key` header (e.g., a UUIDv4). Re-sending the exact same request with the same key returns the cached response with header `X-Idempotent-Replay: true` without creating duplicate records. Reusing the key with a different payload returns `409 Conflict`.

```bash
curl -X POST http://localhost:4000/api/v1/transactions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000" \
  -d '{"referenceCode":"INV-2026-001","amount":150000,"currency":"IDR"}'
```

### 2. HMAC-SHA256 Webhook Verification

Webhook callers must sign `${timestamp}.${rawBody}` using `WEBHOOK_HMAC_SECRET` (hex digest):

```javascript
const crypto = require('crypto');

const secret = 'whsec_super_secret_hmac_signing_key';
const timestamp = Math.floor(Date.now() / 1000).toString();
const rawBody = JSON.stringify({ referenceCode: 'INV-2026-001', status: 'PAID' });

const signature = crypto
  .createHmac('sha256', secret)
  .update(`${timestamp}.${rawBody}`)
  .digest('hex');

console.log({ timestamp, signature });
```

Send the webhook request:

```bash
curl -X POST http://localhost:4000/api/v1/webhooks/payment-callback \
  -H "Content-Type: application/json" \
  -H "X-Api-Key: pk_live_demo_client_key" \
  -H "X-Timestamp: <TIMESTAMP>" \
  -H "X-Signature: <SIGNATURE>" \
  -H "Idempotency-Key: wh-evt-987654" \
  -d '{"referenceCode":"INV-2026-001","status":"PAID"}'
```

---

## Related Starter Kit

Looking for a simpler beginner-friendly template without authentication or webhook middleware? Check out **[node-mysql-kit](https://github.com/PoietesDev/node-mysql-kit)**.

---

## License

MIT — Created by **Chevy Tafsir Alamsyach ([PoietesDev](https://github.com/PoietesDev))**.