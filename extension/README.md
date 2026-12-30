# CodePulse Chrome Extension (Manifest V3 · v1.1.0)

Connected by default to the live **CodePulse** deployment: `https://codepulse-88227159676.asia-east1.run.app`

Features:
- Detects active merchant checkout domains and queries the live CodePulse API (with offline fallback cache).
- Syncs your saved **Cards & UPI Wallet** automatically from the live CodePulse web app (`https://codepulse-88227159676.asia-east1.run.app/wallet`).
- Injects a lightweight floating **Auto-Fill** pill on checkout pages when a promo/coupon input is found.
- One-click **Fill**, **Copy**, and **Worked / Expired** feedback.
- Configurable **API Base URL** (⚙ icon in popup header) to switch between live and local servers anytime.

## Load Unpacked in 3 Steps
1. Open Chrome, navigate to `chrome://extensions`, and enable **Developer mode**.
2. Click **Load unpacked** and select this `extension/` folder (or extract `extension.zip`).
3. Pin **CodePulse**, visit the live web app once while signed in to sync your saved Cards & UPI wallet, and open it on any supported merchant site.
