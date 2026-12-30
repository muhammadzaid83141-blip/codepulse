# CodePulse — Universal Coupon, Promo Code & Bank-Offer Hub

**CodePulse** is a fintech-style promo code aggregator pairing a **Next.js App Router** web app with a **Manifest V3 Chrome Extension**. It prioritizes live verification scores, payment-first wallet matching, stackable discount calculations, and zero-clutter trust signals.

## Live Deployment
- **Custom URL:** https://codepulse-deals.cloud.run
- **Alternate Custom URL:** https://codepulse-india.cloud.run
- **Cloud Run URL:** https://codepulse-88227159676.asia-east1.run.app

## Architecture
- **Web App (`src/app/`):**
  - `/` — Instant Command Search Hub (`⌘K` / `/`), URL detection banner, category pills, **Match My Wallet** filter, sorting, and live `CouponCard` grid with copy morph and `Worked` confetti feedback.
  - `/store/[domain]` — Dedicated merchant detail page with live cart value stacking estimator.
  - `/analyze` — Smart URL Analyzer & Stacking Engine calculating **Estimated Final Payable Price** (`Platform Code + Bank Offer / UPI Cashback`).
  - `/wallet` — Save your Credit/Debit Cards & UPI apps once (account-synced via Firestore, auto-bridged to the Chrome Extension).
  - `/saved` — Bookmarked codes synced to your account for quick checkout access.
  - `/submit` — Community code submission form (starts at a neutral unverified state) + live community feed.
- **Cloud Backend & REST API (`src/app/api/coupons/`):**
  - `GET /api/coupons?domain=&category=&search=` — Serves live offers from **Firestore Enterprise (`codepulse-db`)** with CORS enabled.
  - `POST /api/coupons` — Adds a new community-submitted code (requires verified Firebase Google Sign-In ID token).
  - `POST /api/coupons/vote` — Transactional 1-vote-per-user ledger (`couponVotes`) updating `workedCount` / `expiredCount` and live success score (requires verified Firebase ID token).
  - `GET /api/coupons/ingest` — Returns ingestion schema & database status.
  - `POST /api/coupons/ingest` — Bulk JSON feed or unstructured `rawText` deal-snippet ingestion with deduplication (`domain + code`). Protected by `CODEPULSE_INGEST_KEY` (`x-ingest-key`) or verified admin account.
- **Security Rules (`firestore.rules`):**
  - `coupons` & `couponVotes` locked strictly to Admin SDK (`allow read, write: if false;` for clients).
  - `userPreferences/{uid}` strictly owner-only (`get`, `create`, `update`, `delete`), `list` denied, immutable `ownerId`, explicit wallet enum validation, unique list bounds, and ISO-8601 `updatedAt` validation.
- **Chrome Extension v1.1.0 (`extension/`, packaged as `extension.zip`):**
  - Crisp PNG icons (`16`, `48`, `128`).
  - Connected directly to `https://codepulse-88227159676.asia-east1.run.app` (configurable via ⚙ icon in popup header) with offline fallback cache.
  - Auto-syncs your saved Cards & UPI Wallet from the live web app via `content.js`.
  - Detects promo/coupon input boxes on supported merchant checkout pages and displays a floating **Auto-Fill** pill.

## Local Development
```bash
npm install
npm run dev
```
Open `http://localhost:3000` in your browser.

For production build:
```bash
npm run build
npm run start
```

## Testing the Ingestion API
```bash
curl -X POST https://codepulse-deals.cloud.run/api/coupons/ingest \
  -H "Content-Type: application/json" \
  -H "x-ingest-key: <YOUR_CODEPULSE_INGEST_KEY>" \
  -d '{
    "feedName": "deal-feed",
    "rawText": "Swiggy: Flat ₹200 OFF above ₹699 with code FEST200 (HDFC Credit)"
  }'
```

## Loading the Chrome Extension
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select `extension/` (or unzip `extension.zip`).
3. Pin **CodePulse**, visit the live web app once while signed in to sync your saved Cards & UPI wallet, and open it on any supported merchant site.
