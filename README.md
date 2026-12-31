# CodePulse — Verified Coupons & Tracked Cashback Platform

**CodePulse** is an affiliate-powered Indian coupon, deal, and tracked cashback platform built with **Next.js 16 App Router**, **Tailwind CSS v4**, **TypeScript**, **Firebase Auth**, **Firestore Enterprise (`codepulse-db`)**, **Cloud Run**, and a **Manifest V3 Chrome Extension**.

## Strict Trust Principles
- **Zero fake, invented, placeholder, or competitor-copied codes.** `SEED_COUPONS` and the Chrome extension offline fallback are intentionally empty.
- When affiliate API keys are not yet configured, Home, Store, and Category pages show an honest empty state: *"New verified offers coming soon"*.
- Every offer displays: store, title, code or `"No code needed"`, terms, minimum order, expiry date, last verified date, and affiliate disclosure.
- Cashback is **never instant** — states are strictly `pending`, `confirmed`, `paid`, or `reversed`.

## Live Deployment
- **Primary URL:** https://codepulse-deals.cloud.run
- **Alternate URL:** https://codepulse-india.cloud.run
- **Cloud Run URL:** https://codepulse-88227159676.asia-east1.run.app

## Data Model (Firestore Enterprise: `codepulse-db`)
- `stores` — affiliate store metadata (`cashback_rate` only when real)
- `offers` — unique ID `${source}_${external_id}` (enforces unique `(source, external_id)`)
- `clicks` — authenticated user clicks with unique `sub_id`
- `transactions` — unique ID `${network}_${network_transaction_id}`
- `wallet_ledger` — unique ID `${transaction_id}_${type}` (idempotent credits & reversals)
- `sync_runs` — audit log of Cuelinks / Admitad sync executions
- `cashback_claims` — missing-cashback claims submitted from `/wallet`
- `feedback_reports` — `"Worked / Didn't work"` reports submitted by users

## Environment Variables (`.env.example`)
Copy `.env.example` to `.env` and fill in your credentials (never commit `.env` or paste keys in chat):
- `CUELINKS_API_KEY`, `CUELINKS_CHANNEL_ID`, `CUELINKS_POSTBACK_SECRET`
- `ADMITAD_API_KEY`, `ADMITAD_PUBLISHER_ID`
- `NEXT_PUBLIC_APP_URL`, `CODEPULSE_ADMIN_EMAIL`, `CODEPULSE_INGEST_KEY`, `CASHBACK_SHARE_RATIO`

## Key Features (`v2.15.0`)
- **177 live verified, 2027-valid offers** (`120` promo codes + `57` no-code-needed bank/sale offers) across **32 stores in all 8 categories**: **Travel** (`64`), **Shopping** (`40`), **Quick Commerce** (`16` — PharmEasy, Apollo Pharmacy), **Fashion** (`14`), **Entertainment** (`13` — BookMyShow, Audible India), **Gaming** (`11` — Steam, Epic Games Store, GOG.com), **Tech & SaaS** (`10` — Hostinger India, Adobe, Surfshark, BigRock), and **Food** (`9` — EatClub, Faasos, BOX8, MOJO Pizza, Pizza Hut India) — imported once via `sync_runs/official_verified_20261231_v12` with exact official source URLs, expiry dates, and terms.
- **Grounded Deal Assistant Chatbot** (`POST /api/chat` + floating drawer) — answers questions strictly from live Firestore offers with one-click copy, expiring-soon lookup, cashback FAQ, and honest zero-offer fallbacks.
- **6-Hour Sync & Freshness Monitor** (`.github/workflows/freshness-monitor.yml`, `0 */6 * * *`) — triggers authorized Cuelinks & Admitad syncs when `CODEPULSE_INGEST_KEY` is set, verifies `POST /api/chat`, and reports expiring-soon counts.
- **Bulk Paste Importer** inside `/admin` → **Manual Add** — paste deal lines from Telegram channels or sites you personally test, preview parsed codes/discounts, and save with required Source + Expiry Date + Terms.
- **Payment-First Wallet Matching** — conservatively infers clear bank/card restrictions from offer titles & terms so **Match My Wallet** filters accurately.

## Key API Endpoints
- `GET /api/coupons` — active, non-expired verified offers (CORS enabled for Chrome extension)
- `POST /api/coupons` — add manually verified offer (requires auth, `sourceLabel`, `expiryDate`, `terms`)
- `POST /api/coupons/vote` — 1-vote-per-user Worked / Didn't work feedback
- `POST /api/chat` — grounded Deal Assistant answering strictly from live Firestore offers
- `POST /api/clicks` — creates `clicks` record with unique `sub_id` and appends `subid` to tracking URL
- `POST /api/postback/cuelinks` — verifies `CUELINKS_POSTBACK_SECRET` in constant time; maps `pending → pending`, `validated/payable → confirmed`, `paid → paid`, `rejected → reversed`
- `GET /api/wallet` & `POST /api/claims` — user cashback balances, transactions, and missing-cashback claims
- `GET/POST /api/admin/sync` — adapter status, last sync history, and **"Sync offers now"** trigger
- `GET /api/admin/overview`, `POST /api/admin/stores`, `POST /api/admin/offers`, `PATCH /api/admin/claims/[id]`, `PATCH /api/admin/transactions/[id]`

## Running Local Verification
```bash
npm ci
npm run lint
npx tsc --noEmit
npm test
npm run build
```

## Loading the Chrome Extension (`v2.0.0`)
1. Download or unzip `extension.zip` (or select `extension/` directly).
2. Open `chrome://extensions`, enable **Developer mode**, and click **Load unpacked**.
3. Sign in once on the web app to sync your saved card/UPI filter.
