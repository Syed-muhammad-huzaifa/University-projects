# InfoSecLab 2FA — Two-Factor Authentication Security System

A full-stack Next.js Two-Factor Authentication (2FA) prototype built for the **Information Security Lab** using security best practices:

- **Factor 1 (Password)**: Salted `bcrypt` password hashing (12 rounds), timing-safe dummy hash verification for unknown usernames, and sliding-window rate limiting.
- **Factor 2 (TOTP — RFC 6238)**: 160-bit per-user Base32 secret, QR code enrollment (`qrcode`), 6-digit 30-second codes (`otpauth`) compatible with **Google Authenticator** and **Microsoft Authenticator**, and replay-attack protection (`last_totp_step`).
- **Two-Stage Session Isolation**: Separate signed HTTP-only HS256 JWT cookies (`infosec_setup_2fa`, `infosec_pending_2fa`, `infosec_session`) ensure protected routes (`/dashboard`, `/api/auth/session`) cannot be accessed without completing both factors.
- **Storage & Audit Trail**: Supports **Neon Serverless PostgreSQL** (`@neondatabase/serverless`) when `DATABASE_URL` is configured in `.env`, with automatic local **SQLite** fallback (`data/auth.db`) when `DATABASE_URL` is empty.

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Environment variables (`.env`)**:
   - `DATABASE_URL` — Paste your Neon PostgreSQL connection string here for cloud/Vercel use (leave empty locally to use SQLite).
   - `AUTH_SESSION_SECRET` — Random 32+ character secret used to sign HTTP-only cookies.

## Deploying to Vercel with Neon DB

1. Create a PostgreSQL database on [Neon](https://neon.tech) and copy its pooled/direct connection string (`?sslmode=require`).
2. Push this repo to GitHub and import it into **Vercel**.
3. Add these Environment Variables in Vercel Project Settings:
   - `DATABASE_URL` = your Neon connection string
   - `AUTH_SESSION_SECRET` = a strong random 64-character hex string
4. Deploy—tables (`users`, `auth_logs`) are created automatically on first request.

3. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. **Run automated security tests**:
   ```bash
   npm test
   ```

5. **Production build & start**:
   ```bash
   npm run build
   npm start
   ```

## Authentication Flow

1. **Register (`/register`)**: Create an account (username + password >= 8 chars). Password is salted and hashed with `bcrypt` before saving to SQLite.
2. **2FA Setup (`/setup-2fa`)**: Scan the QR code (or copy the manual Base32 key) into Google Authenticator or Microsoft Authenticator, then verify a 6-digit code to activate 2FA.
3. **Sign In Step 1 (`/login`)**: Enter username and password. On success, a short-lived `pending_2fa` cookie is issued.
4. **Sign In Step 2 (`/verify-2fa`)**: Enter the current 6-digit TOTP code. On success, a full `infosec_session` cookie is issued.
5. **Protected Dashboard (`/dashboard`)**: Displays session status, authentication audit log, and a safe SQLite inspector proving passwords are stored only as bcrypt hashes.
