(() => {
  const DEFAULT_API = "https://codepulse-88227159676.asia-east1.run.app";

  const PROMO_SELECTORS = [
    'input[name*="coupon" i]',
    'input[id*="coupon" i]',
    'input[placeholder*="coupon" i]',
    'input[name*="promo" i]',
    'input[id*="promo" i]',
    'input[placeholder*="promo" i]',
    'input[name*="voucher" i]',
    'input[id*="voucher" i]',
    'input[placeholder*="voucher" i]',
    'input[placeholder*="discount code" i]',
    'input[aria-label*="promo" i]',
    'input[aria-label*="coupon" i]',
  ];

  function normalizeDomain(hostname) {
    return String(hostname || "")
      .toLowerCase()
      .replace(/^(www|m|store|open|shop|app)\./i, "");
  }

  function findPromoInput() {
    for (const selector of PROMO_SELECTORS) {
      const candidates = Array.from(document.querySelectorAll(selector));
      const visible = candidates.find((el) => {
        if (el.disabled || el.readOnly || el.type === "hidden") return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });
      if (visible) return visible;
    }
    return null;
  }

  function fillInputValue(el, code) {
    el.focus();
    const nativeSetter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      "value",
    )?.set;
    if (nativeSetter) {
      nativeSetter.call(el, code);
    } else {
      el.value = code;
    }
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true, key: "Enter" }));
  }

  // 1. Wallet Sync Bridge on CodePulse web app pages
  function syncWalletFromWebApp(ev) {
    try {
      const detail = ev && ev.detail ? ev.detail : null;
      if (detail && (Array.isArray(detail.wallet) || Array.isArray(detail.savedIds))) {
        const payload = { codepulse_wallet_synced_at: new Date().toISOString() };
        if (Array.isArray(detail.wallet)) payload.codepulse_wallet = detail.wallet;
        if (Array.isArray(detail.savedIds)) payload.codepulse_saved = detail.savedIds;
        chrome.storage.local.set(payload);
        return;
      }
      const rawWallet = window.localStorage.getItem("codepulse_wallet");
      const rawSaved = window.localStorage.getItem("codepulse_saved");
      if (!rawWallet && !rawSaved) return;
      const payload = { codepulse_wallet_synced_at: new Date().toISOString() };
      if (rawWallet) payload.codepulse_wallet = JSON.parse(rawWallet);
      if (rawSaved) payload.codepulse_saved = JSON.parse(rawSaved);
      chrome.storage.local.set(payload);
    } catch {
      // ignore storage errors
    }
  }

  const isCodePulseApp =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "codepulse-88227159676.asia-east1.run.app" ||
    window.location.hostname === "codepulse-c7xkvhzsua-de.a.run.app" ||
    window.location.hostname === "codepulse-deals.cloud.run" ||
    window.location.hostname === "codepulse-india.cloud.run";

  if (isCodePulseApp) {
    syncWalletFromWebApp();
    window.addEventListener("codepulse:wallet-sync", syncWalletFromWebApp);
    window.addEventListener("storage", syncWalletFromWebApp);
  }

  // 2. Listen for one-click Auto-Fill messages from popup
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || msg.type !== "CODEPULSE_AUTOFILL") return;
    const code = String(msg.code || "").trim();
    const input = findPromoInput();
    if (input) {
      fillInputValue(input, code);
      sendResponse({ ok: true, filled: true });
      return;
    }
    // Fallback: copy to clipboard so user can paste immediately
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    sendResponse({ ok: true, filled: false });
  });

  // 3. Inject subtle floating pill when a checkout promo input is detected on merchant pages
  async function maybeInjectPill() {
    if (isCodePulseApp) {
      return;
    }
    if (document.getElementById("codepulse-floating-pill")) return;

    const promoInput = findPromoInput();
    if (!promoInput) return;

    const domain = normalizeDomain(window.location.hostname);
    const stored = await chrome.storage.local.get(["codepulse_api_base", "codepulse_wallet"]);
    const apiBase = (stored.codepulse_api_base || DEFAULT_API).replace(/\/+$/, "");
    const wallet = Array.isArray(stored.codepulse_wallet) ? stored.codepulse_wallet : null;

    let bestCoupon = null;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2000);
      const res = await fetch(`${apiBase}/api/coupons?domain=${encodeURIComponent(domain)}`, {
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        let list = Array.isArray(data.coupons) ? data.coupons : [];
        if (wallet) {
          const eligible = list.filter(
            (c) => !c.paymentRequirement || wallet.includes(c.paymentRequirement),
          );
          if (eligible.length > 0) list = eligible;
        }
        bestCoupon = list[0] || null;
      }
    } catch {
      return;
    }

    if (!bestCoupon) return;

    const pill = document.createElement("div");
    pill.id = "codepulse-floating-pill";
    pill.className = "codepulse-pill";

    const scoreText =
      typeof bestCoupon.successRate === "number"
        ? `${bestCoupon.successRate}% worked`
        : "Community code";

    pill.innerHTML = `
      <div class="codepulse-pill-logo">⚡</div>
      <div class="codepulse-pill-meta">
        <span class="codepulse-pill-title">Best code: ${bestCoupon.code}</span>
        <span class="codepulse-pill-sub">${scoreText} · ${bestCoupon.title}</span>
      </div>
      <button type="button" class="codepulse-pill-btn" id="codepulse-autofill-btn">Auto-Fill</button>
      <button type="button" class="codepulse-pill-close" id="codepulse-close-btn" aria-label="Dismiss">×</button>
    `;

    document.body.appendChild(pill);

    pill.querySelector("#codepulse-autofill-btn").addEventListener("click", () => {
      const target = findPromoInput();
      const btn = pill.querySelector("#codepulse-autofill-btn");
      if (target) {
        fillInputValue(target, bestCoupon.code);
        btn.textContent = "Filled ✓";
        setTimeout(() => {
          btn.textContent = "Auto-Fill";
        }, 1800);
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(bestCoupon.code).catch(() => {});
        btn.textContent = "Copied!";
      }
    });

    pill.querySelector("#codepulse-close-btn").addEventListener("click", () => {
      pill.remove();
    });
  }

  // Run initially and once after SPA checkout renders
  setTimeout(maybeInjectPill, 800);
  setTimeout(maybeInjectPill, 2800);
})();
