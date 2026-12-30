# CodePulse — Universal Coupon, Promo Code & Bank-Offer Hub

**CodePulse** is a fintech-style promo code aggregator pairing a **Next.js App Router** web app with a **Manifest V3 Chrome Extension**. It prioritizes live verification scores, payment-first wallet matching, stackable discount calculations, and zero-clutter trust signals.

## Architecture
- **Web App (`src/app/`):**
  - `/` — Instant Command Search Hub (`⌘K` / `/`), URL detection banner, category pills, **Match My Wallet** filter, sorting, and live `CouponCard` grid with copy morph and `Worked` confetti feedback.
  - `/store/[domain]` — Dedicated merchant detail page with live cart value stacking estimator.
  - `/analyze` — Smart URL Analyzer & Stacking Engine calculating **Estimated Final Payable Price** (`Platform Code + Bank Offer / UPI Cashback`).
  - `/wallet` — Save your Credit/Debit Cards & UPI apps once (`localStorage`, auto-synced to Chrome Extension).
  - `/saved` — Bookmarked codes for quick checkout access.
  - `/submit` — Community code submission form (starts at a neutral unverified state) + live community feed.
- **Persistent REST API (`src/app/api/coupons/`):**
  - `GET /api/coupons?domain=&category=&search=` — Serves matching offers with live success rates (CORS enabled).
  - `POST /api/coupons` — Adds a new community-submitted code.
  - `POST /api/coupons/vote` — Increments `workedCount` / `expiredCount` and recalculates success score.
  - `GET /api/coupons/ingest` — Returns ingestion schema & persistence status.
  - `POST /api/coupons/ingest` — Bulk JSON feed or unstructured `rawText` deal-snippet ingestion with deduplication (`domain + code`). Set `CODEPULSE_INGEST_KEY` to protect with `x-ingest-key`.
  - Persists atomically to `.codepulse-data/coupons.json` (gitignored; override directory via `CODEPULSE_DATA_DIR`).
- **Chrome Extension v1.1.0 (`extension/`, packaged as `extension.zip`):**
  - Crisp PNG icons (`16`, `48`, `128`).
  - Auto-detects active merchant domain, queries the API (with offline fallback), and supports configurable **API Base URL** (⚙ icon).
  - Automatically syncs your saved Cards & UPI Wallet from the web app via `content.js`.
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
curl -X POST http://localhost:3000/api/coupons/ingest \
  -H "Content-Type: application/json" \
  -d '{
    "feedName": "deal-feed",
    "rawText": "Swiggy: Flat ₹200 OFF above ₹699 with code FEST200 (HDFC Credit)"
  }'
```

## Loading the Chrome Extension
1. Run `npm run dev` (or configure your deployed URL via the popup's ⚙ button).
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select `extension/` (or unzip `extension.zip`).
