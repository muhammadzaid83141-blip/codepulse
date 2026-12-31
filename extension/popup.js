const DEFAULT_API_BASE = "https://codepulse-88227159676.asia-east1.run.app";

const FALLBACK_COUPONS = [
  {
    id: "real-sw-amex150",
    platform: "Swiggy",
    domain: "swiggy.com",
    title: "Up to ₹150 OFF Swiggy Food Orders",
    code: "AMEX150",
    minOrder: 600,
    paymentRequirement: "Axis Credit",
    productScope: "all_products",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "Axis Bank",
  },
  {
    id: "real-sw-swiggyit",
    platform: "Swiggy",
    domain: "swiggy.com",
    title: "Up to 50% OFF (Max ₹100) Select Restaurants",
    code: "SWIGGYIT",
    minOrder: 159,
    paymentRequirement: null,
    productScope: "specific_product",
    applicableProduct: "Select Partner Restaurants",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "GrabOn",
  },
  {
    id: "real-zm-savebite50",
    platform: "Zomato",
    domain: "zomato.com",
    title: "Flat 50% OFF (Max ₹100) Select Restaurants",
    code: "SAVEBITE50",
    minOrder: 149,
    paymentRequirement: null,
    productScope: "specific_product",
    applicableProduct: "Select Restaurants",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "CashKaro",
  },
  {
    id: "real-my-extra50",
    platform: "Myntra",
    domain: "myntra.com",
    title: "Extra ₹50 OFF on Orders Above ₹400",
    code: "EXTRA50",
    minOrder: 400,
    paymentRequirement: null,
    productScope: "all_products",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "CouponDunia",
  },
  {
    id: "real-rb-festive300",
    platform: "redBus",
    domain: "redbus.in",
    title: "Save up to ₹300 on Bus Tickets",
    code: "FESTIVE300",
    minOrder: 0,
    paymentRequirement: null,
    productScope: "specific_product",
    applicableProduct: "Bus Tickets",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "Official redBus",
  },
  {
    id: "real-ny-new10",
    platform: "Nykaa",
    domain: "nykaa.com",
    title: "Extra 10% OFF First Web Order",
    code: "NEW10",
    minOrder: 0,
    paymentRequirement: null,
    productScope: "all_products",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "Official Nykaa",
  },
  {
    id: "real-zp-quicksave200",
    platform: "Zepto",
    domain: "zeptonow.com",
    title: "Extra up to ₹200 OFF Orders Above ₹1,299",
    code: "QUICKSAVE200",
    minOrder: 1299,
    paymentRequirement: null,
    productScope: "all_products",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "GrabOn",
  },
  {
    id: "real-mt-mmtdeal",
    platform: "MakeMyTrip",
    domain: "makemytrip.com",
    title: "Up to ₹5,000 OFF Domestic Flights",
    code: "MMTDEAL",
    minOrder: 0,
    paymentRequirement: null,
    productScope: "specific_product",
    applicableProduct: "Domestic Flights",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "Official MakeMyTrip",
  },
  {
    id: "real-pe-saveit",
    platform: "PharmEasy",
    domain: "pharmeasy.in",
    title: "Flat 17% OFF Orders Above ₹1,000",
    code: "SAVEIT",
    minOrder: 1000,
    paymentRequirement: null,
    productScope: "all_products",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "GrabOn",
  },
  {
    id: "real-1m-1mgnew",
    platform: "Tata 1mg",
    domain: "1mg.com",
    title: "Extra 15% OFF First Allopathy Medicine Order",
    code: "1MGNEW",
    minOrder: 999,
    paymentRequirement: null,
    productScope: "specific_product",
    applicableProduct: "Allopathy Medicines",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "GrabOn",
  },
  {
    id: "real-dm-cart50",
    platform: "Domino's India",
    domain: "dominos.co.in",
    title: "40% OFF up to ₹50 on Core Pizza Delivery",
    code: "CART50",
    minOrder: 0,
    paymentRequirement: null,
    productScope: "specific_product",
    applicableProduct: "Core Pizzas (Delivery)",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "Dealsmagnet",
  },
  {
    id: "real-aj-new30-v2",
    platform: "Ajio",
    domain: "ajio.com",
    title: "Flat 30% OFF First Purchase on AJIO (Max ₹500)",
    code: "NEW30",
    minOrder: 0,
    paymentRequirement: null,
    productScope: "all_products",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "GrabOn",
  },
  {
    id: "real-aj-checkoutnow",
    platform: "Ajio",
    domain: "ajio.com",
    title: "Extra ₹250 OFF Orders ₹2,000+",
    code: "CHECKOUTNOW",
    minOrder: 2000,
    paymentRequirement: null,
    productScope: "all_products",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "GrabOn",
  },
  {
    id: "real-fc-site38grb",
    platform: "FirstCry",
    domain: "firstcry.com",
    title: "Flat 38% OFF Sitewide + Club Membership",
    code: "SITE38GRB",
    minOrder: 0,
    paymentRequirement: null,
    productScope: "all_products",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "GrabOn",
  },
  {
    id: "real-ct-hdfcmilleniact",
    platform: "Cleartrip",
    domain: "cleartrip.com",
    title: "Up to 7% OFF Flights (HDFC Millennia CC)",
    code: "HDFCMILLENIACT",
    minOrder: 0,
    paymentRequirement: "HDFC Credit",
    productScope: "specific_product",
    applicableProduct: "Flight Bookings",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "CashKaro",
  },
  {
    id: "real-ix-instant",
    platform: "ixigo",
    domain: "ixigo.com",
    title: "Flat 25% OFF Airport & Domestic Cabs (Max ₹125)",
    code: "INSTANT",
    minOrder: 0,
    paymentRequirement: null,
    productScope: "specific_product",
    applicableProduct: "Airport & Domestic Cabs",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "Official ixigo",
  },
  {
    id: "real-bb-earn2027",
    platform: "BigBasket",
    domain: "bigbasket.com",
    title: "20% Cashback up to ₹2,027 (₹169 × 12 Weeks)",
    code: "EARN2027",
    minOrder: 1,
    paymentRequirement: null,
    productScope: "all_products",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "DesiDime",
  },
  {
    id: "real-dt-kotak750",
    platform: "District",
    domain: "district.in",
    title: "15% Instant OFF District Dining (Max ₹750)",
    code: "KOTAK750",
    minOrder: 3000,
    paymentRequirement: "Kotak Debit",
    productScope: "specific_product",
    applicableProduct: "District / Zomato Dining Bills",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "Official Kotak Bank",
  },
  {
    id: "real-lk-newyear",
    platform: "Lenskart",
    domain: "lenskart.com",
    title: "30%–40% OFF Select Eyewear & Sunglasses",
    code: "NEWYEAR",
    minOrder: 0,
    paymentRequirement: null,
    productScope: "specific_product",
    applicableProduct: "Select Eyeglasses & Sunglasses",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "Official Lenskart",
  },
  {
    id: "real-uc-salonathome",
    platform: "Urban Company",
    domain: "urbancompany.com",
    title: "25% OFF Urban Company Services (Max ₹200)",
    code: "SALONATHOME",
    minOrder: 0,
    paymentRequirement: null,
    productScope: "all_products",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "GrabOn",
  },
  {
    id: "real-z5-premium10",
    platform: "ZEE5",
    domain: "zee5.com",
    title: "Flat 10% OFF ZEE5 Premium Subscription",
    code: "Z5DDEMR3ES8OQS",
    minOrder: 0,
    paymentRequirement: null,
    productScope: "specific_product",
    applicableProduct: "ZEE5 Premium Plans",
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    sourceLabel: "GrabOn",
  },
];

let apiBase = DEFAULT_API_BASE;
let activeDomain = "";
let activeCoupons = [];
let userVotes = {};
let savedWallet = null;
let walletFilterOn = false;
let isOffline = false;
let activeTabId = null;

const statusEl = document.getElementById("connection-status");
const domainPillEl = document.getElementById("domain-pill");
const listEl = document.getElementById("coupon-list");
const overrideInput = document.getElementById("merchant-override");
const searchBtn = document.getElementById("search-btn");
const stackingLink = document.getElementById("open-stacking-link");
const walletLink = document.getElementById("open-wallet-link");
const settingsToggle = document.getElementById("settings-toggle");
const settingsPanel = document.getElementById("settings-panel");
const apiBaseInput = document.getElementById("api-base-input");
const saveApiBtn = document.getElementById("save-api-btn");
const walletToggle = document.getElementById("wallet-toggle");
const walletCountEl = document.getElementById("wallet-count");
const walletSyncNoteEl = document.getElementById("wallet-sync-note");

function normalizeDomain(input) {
  const raw = String(input || "").trim().toLowerCase();
  if (!raw) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return u.hostname.replace(/^(www|m|store|open|shop|app)\./i, "");
  } catch {
    return raw.split("/")[0].replace(/^(www|m|store|open|shop|app)\./i, "");
  }
}

function getSuccessRate(c) {
  const total = (c.workedCount || 0) + (c.expiredCount || 0);
  if (total === 0) return null;
  return Math.round(((c.workedCount || 0) / total) * 100);
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text ?? "");
  return div.innerHTML;
}

function setStatus(text, offline = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle("offline", offline);
  isOffline = offline;
}

function loadState() {
  return new Promise((resolve) => {
    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(
        ["codepulse_votes", "codepulse_api_base", "codepulse_wallet", "codepulse_wallet_filter"],
        (res) => resolve(res || {}),
      );
    } else {
      resolve({});
    }
  });
}

function saveState(obj) {
  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
    chrome.storage.local.set(obj);
  }
}

function updateWalletUI() {
  const hasWallet = Array.isArray(savedWallet) && savedWallet.length > 0;
  walletToggle.classList.toggle("active", walletFilterOn && hasWallet);
  walletToggle.setAttribute("aria-pressed", String(walletFilterOn && hasWallet));
  walletCountEl.textContent = walletFilterOn && hasWallet ? `${savedWallet.length} saved` : "All";
  walletSyncNoteEl.textContent = hasWallet
    ? `${savedWallet.length} cards/UPI synced`
    : "Open web app to sync cards";
}

function updateLinks() {
  const analyzeUrl = activeDomain
    ? `${apiBase}/analyze?url=${encodeURIComponent(`https://${activeDomain}`)}`
    : `${apiBase}/analyze`;
  stackingLink.href = analyzeUrl;
  walletLink.href = `${apiBase}/wallet`;
}

function getActiveTabInfo() {
  return new Promise((resolve) => {
    if (typeof chrome === "undefined" || !chrome.tabs) {
      resolve({ id: null, hostname: "swiggy.com" });
      return;
    }
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      if (!tab) return resolve({ id: null, hostname: "" });
      activeTabId = tab.id ?? null;
      if (!tab.url || /^chrome|^edge|^about|^http:\/\/localhost|^http:\/\/127\.0\.0\.1/.test(tab.url)) {
        return resolve({ id: activeTabId, hostname: "" });
      }
      resolve({ id: activeTabId, hostname: normalizeDomain(tab.url) });
    });
  });
}

function applyWalletFilter(coupons) {
  if (!walletFilterOn || !Array.isArray(savedWallet) || savedWallet.length === 0) {
    return coupons;
  }
  return coupons.filter((c) => !c.paymentRequirement || savedWallet.includes(c.paymentRequirement));
}

async function fetchCoupons(domain) {
  activeDomain = normalizeDomain(domain);
  domainPillEl.textContent = activeDomain || "top verified";
  updateLinks();

  try {
    const query = activeDomain
      ? `${apiBase}/api/coupons?domain=${encodeURIComponent(activeDomain)}`
      : `${apiBase}/api/coupons`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);
    const res = await fetch(query, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    activeCoupons = Array.isArray(data.coupons) ? data.coupons : [];
    setStatus("LIVE API CONNECTED", false);

    if (activeCoupons.length === 0 && activeDomain) {
      const allRes = await fetch(`${apiBase}/api/coupons`);
      if (allRes.ok) {
        const allData = await allRes.json();
        activeCoupons = (allData.coupons || []).slice(0, 6);
        renderCoupons(
          applyWalletFilter(activeCoupons),
          `No exact offers for ${activeDomain}. Showing top verified codes:`,
        );
        return;
      }
    }
    renderCoupons(applyWalletFilter(activeCoupons));
  } catch {
    setStatus("OFFLINE FALLBACK MODE", true);
    let matches = activeDomain
      ? FALLBACK_COUPONS.filter(
          (c) =>
            c.domain.includes(activeDomain) ||
            activeDomain.includes(c.domain) ||
            c.platform.toLowerCase().includes(activeDomain.split(".")[0]),
        )
      : FALLBACK_COUPONS;

    let banner = null;
    if (matches.length === 0) {
      matches = FALLBACK_COUPONS.slice(0, 5);
      banner = `Offline cache: showing top codes (${activeDomain || "all stores"}).`;
    }
    activeCoupons = matches;
    renderCoupons(applyWalletFilter(activeCoupons), banner);
  }
}

function renderCoupons(coupons, note = null) {
  if (!coupons || coupons.length === 0) {
    listEl.innerHTML = `<div class="empty-state">No codes match ${escapeHtml(
      activeDomain || "this page",
    )}${walletFilterOn ? " with your synced wallet" : ""}. Try toggling Wallet Match or searching another store.</div>`;
    return;
  }

  const ranked = [...coupons].sort((a, b) => {
    const sa = getSuccessRate(a) ?? 50;
    const sb = getSuccessRate(b) ?? 50;
    return sb - sa;
  });

  const noteHtml = note
    ? `<div style="font-size:11px;color:#a1a1aa;padding:2px 2px 4px;">${escapeHtml(note)}</div>`
    : "";

  listEl.innerHTML =
    noteHtml +
    ranked
      .map((c) => {
        const rate = getSuccessRate(c);
        const vote = userVotes[c.id];
        const scoreLabel = rate === null ? "Unverified" : `${rate}% worked`;
        const minLabel = Number(c.minOrder) > 0 ? `Min ₹${c.minOrder}` : "No Min Purchase";
        const payLabel = c.paymentRequirement || "No Card / Bank";
        const scopeLabel =
          c.productScope === "specific_product" && c.applicableProduct
            ? `Only: ${c.applicableProduct}`
            : "All Products";

        const codeRowHtml = c.noCodeRequired
          ? `<div class="code-row">
              <div class="code-box" style="font-family:inherit;font-size:11px;font-weight:500;">Auto / Clipped Offer</div>
              <a class="copy-btn" style="text-decoration:none;display:inline-flex;align-items:center;" href="${escapeHtml(c.sourceUrl || `https://${c.domain}`)}" target="_blank" rel="noopener noreferrer">Open</a>
            </div>`
          : `<div class="code-row">
              <div class="code-box">${escapeHtml(c.code)}</div>
              <button type="button" class="fill-btn" data-fill-code="${escapeHtml(c.code)}" title="Auto-fill on active checkout page">Fill</button>
              <button type="button" class="copy-btn" data-code="${escapeHtml(c.code)}">Copy</button>
            </div>`;

        return `
        <article class="card" data-id="${escapeHtml(c.id)}">
          <div class="card-top">
            <div>
              <div class="card-platform">${escapeHtml(c.platform)}${c.sourceLabel ? ` · ${escapeHtml(c.sourceLabel)}` : ""}</div>
              <div class="card-title">${escapeHtml(c.title)}</div>
            </div>
            ${c.stackable ? '<span class="stack-badge">Stackable</span>' : ""}
          </div>
          <div class="tags">
            <span class="tag">${escapeHtml(scopeLabel)}</span>
            <span class="tag">${escapeHtml(minLabel)}</span>
            <span class="tag">${escapeHtml(payLabel)}</span>
          </div>
          ${codeRowHtml}
          <div class="meter-row">
            <span class="score" data-score-for="${escapeHtml(c.id)}">${escapeHtml(scoreLabel)}</span>
            <div class="vote-group">
              <button type="button" class="vote-btn worked ${vote === "worked" ? "active" : ""}" data-vote="worked" data-id="${escapeHtml(c.id)}">👍 Worked</button>
              <button type="button" class="vote-btn expired ${vote === "expired" ? "active" : ""}" data-vote="expired" data-id="${escapeHtml(c.id)}">👎 Expired</button>
            </div>
          </div>
        </article>`;
      })
      .join("");
}

listEl.addEventListener("click", async (e) => {
  const fillBtn = e.target.closest(".fill-btn");
  if (fillBtn) {
    const code = fillBtn.getAttribute("data-fill-code");
    if (activeTabId !== null && typeof chrome !== "undefined" && chrome.tabs && chrome.tabs.sendMessage) {
      chrome.tabs.sendMessage(activeTabId, { type: "CODEPULSE_AUTOFILL", code }, (response) => {
        if (chrome.runtime.lastError || !response || !response.filled) {
          navigator.clipboard?.writeText(code).catch(() => {});
          fillBtn.textContent = "Copied";
        } else {
          fillBtn.textContent = "Filled ✓";
        }
        setTimeout(() => {
          fillBtn.textContent = "Fill";
        }, 1500);
      });
    } else {
      navigator.clipboard?.writeText(code).catch(() => {});
      fillBtn.textContent = "Copied";
      setTimeout(() => {
        fillBtn.textContent = "Fill";
      }, 1500);
    }
    return;
  }

  const copyBtn = e.target.closest(".copy-btn");
  if (copyBtn) {
    const code = copyBtn.getAttribute("data-code");
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    copyBtn.textContent = "Copied!";
    copyBtn.classList.add("copied");
    setTimeout(() => {
      copyBtn.textContent = "Copy";
      copyBtn.classList.remove("copied");
    }, 1500);
    return;
  }

  const voteBtn = e.target.closest(".vote-btn");
  if (voteBtn) {
    const id = voteBtn.getAttribute("data-id");
    const vote = voteBtn.getAttribute("data-vote");
    const target = activeCoupons.find((c) => c.id === id);
    if (!target) return;

    if (vote === "worked") target.workedCount = (target.workedCount || 0) + 1;
    else target.expiredCount = (target.expiredCount || 0) + 1;

    userVotes[id] = vote;
    saveState({ codepulse_votes: userVotes });

    const scoreEl = listEl.querySelector(`[data-score-for="${CSS.escape(id)}"]`);
    const newRate = getSuccessRate(target);
    if (scoreEl && newRate !== null) {
      scoreEl.textContent = `${newRate}% worked`;
    }

    const card = voteBtn.closest(".card");
    card.querySelectorAll(".vote-btn").forEach((btn) => btn.classList.remove("active"));
    voteBtn.classList.add("active");

    if (!isOffline) {
      try {
        await fetch(`${apiBase}/api/coupons/vote`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, vote }),
        });
      } catch {
        // Keep local vote if network drops
      }
    }
  }
});

settingsToggle.addEventListener("click", () => {
  settingsPanel.classList.toggle("hidden");
  apiBaseInput.value = apiBase;
});

saveApiBtn.addEventListener("click", () => {
  const cleaned = apiBaseInput.value.trim().replace(/\/+$/, "");
  if (cleaned) {
    apiBase = cleaned;
    saveState({ codepulse_api_base: apiBase });
    settingsPanel.classList.add("hidden");
    void fetchCoupons(activeDomain);
  }
});

walletToggle.addEventListener("click", () => {
  walletFilterOn = !walletFilterOn;
  saveState({ codepulse_wallet_filter: walletFilterOn });
  updateWalletUI();
  renderCoupons(applyWalletFilter(activeCoupons));
});

searchBtn.addEventListener("click", () => {
  void fetchCoupons(overrideInput.value.trim());
});

overrideInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    void fetchCoupons(overrideInput.value.trim());
  }
});

(async () => {
  const state = await loadState();
  userVotes = state.codepulse_votes || {};
  apiBase = (state.codepulse_api_base || DEFAULT_API_BASE).replace(/\/+$/, "");
  savedWallet = Array.isArray(state.codepulse_wallet) ? state.codepulse_wallet : null;
  walletFilterOn = Boolean(state.codepulse_wallet_filter && savedWallet && savedWallet.length > 0);
  apiBaseInput.value = apiBase;
  updateWalletUI();

  const tabInfo = await getActiveTabInfo();
  overrideInput.value = tabInfo.hostname;
  await fetchCoupons(tabInfo.hostname);
})();
