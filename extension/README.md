# CodePulse Chrome Extension (Manifest V3 · v1.1.0)

Features:
- Detects active merchant checkout domains and queries the CodePulse REST API (with offline fallback cache).
- Syncs your saved **Cards & UPI Wallet** automatically from the CodePulse web app (`http://localhost:3000/wallet`).
- Injects a lightweight floating **Auto-Fill** pill on checkout pages when a promo/coupon input is found.
- One-click **Fill**, **Copy**, and live **Worked / Expired** voting.
- Configurable **API Base URL** (⚙ icon in popup header) so you can point it to a deployed server anytime.

## Load Unpacked in 3 Steps
1. Start the **CodePulse Web App** locally (`npm run dev` in the project root).
2. Open Chrome, navigate to `chrome://extensions`, and enable **Developer mode**.
3. Click **Load unpacked** and select this `extension/` folder (or extract `extension.zip`).
