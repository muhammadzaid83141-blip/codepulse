import { OFFICIAL_OFFER_URLS, PLATFORM_DIRECTORY } from '../data/coupons';
import type { CouponWithMeta } from '../types/coupon';

export interface ChatOfferCard {
  id: string;
  platform: string;
  domain: string;
  title: string;
  code: string;
  noCodeRequired: boolean;
  expiryDate: string;
  minOrder: number;
  terms: string;
  sourceLabel: string;
  sourceUrl: string | null;
  cashbackEligible: boolean;
  verificationStatus: string | undefined;
}

export interface ChatLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface ChatResponse {
  reply: string;
  offers: ChatOfferCard[];
  links: ChatLink[];
  suggestions: string[];
  groundedCount: number;
}

const DEFAULT_SUGGESTIONS = [
  'Best ixigo codes',
  'BookMyShow card offers',
  'EaseMyTrip bus or flight codes',
  'Offers expiring soon',
  'How does cashback work?',
];

function toOfferCard(c: CouponWithMeta): ChatOfferCard {
  return {
    id: c.id,
    platform: c.platform,
    domain: c.domain,
    title: c.title,
    code: c.noCodeRequired ? 'NO-CODE' : c.code,
    noCodeRequired: Boolean(c.noCodeRequired || c.code === 'NO-CODE'),
    expiryDate: c.expiryDate,
    minOrder: c.minOrder,
    terms: c.terms || c.description,
    sourceLabel: c.sourceLabel || 'Verified Official Source',
    sourceUrl: c.sourceUrl || c.landingUrl || OFFICIAL_OFFER_URLS[c.domain] || null,
    cashbackEligible: Boolean(c.cashbackEligible),
    verificationStatus: c.verificationStatus,
  };
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9.\s-]+/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'any',
  'are',
  'can',
  'you',
  'me',
  'my',
  'on',
  'in',
  'of',
  'to',
  'is',
  'it',
  'at',
  'with',
  'get',
  'give',
  'find',
  'show',
  'have',
  'need',
  'want',
  'some',
  'code',
  'codes',
  'coupon',
  'coupons',
  'offer',
  'offers',
  'deal',
  'deals',
  'promo',
  'discount',
  'please',
  'today',
  'now',
  'live',
  'active',
  'working',
  'real',
  'best',
  'all',
]);

function detectPlatformMention(lower: string) {
  for (const entry of PLATFORM_DIRECTORY) {
    const names = [entry.platform.toLowerCase(), entry.domain.toLowerCase(), ...entry.aliases];
    for (const alias of names) {
      if (alias.length >= 3 && lower.includes(alias)) {
        return entry;
      }
    }
  }
  return null;
}

/**
 * Grounded, zero-hallucination CodePulse Deal Assistant.
 * Every promo code or offer returned comes strictly from the live `offers` array passed in
 * from Firestore — never invents, guesses, or scrapes unverified codes.
 */
export function generateChatReply(
  rawMessage: string,
  offers: CouponWithMeta[],
  walletIds: string[] = [],
  nowMs: number = Date.now(),
): ChatResponse {
  const message = rawMessage.trim();
  const lower = message.toLowerCase();

  const activeOffers = offers.filter((o) => {
    if (!o.expiryDate) return false;
    const exp = new Date(`${o.expiryDate}T23:59:59Z`).getTime();
    return !Number.isNaN(exp) && exp >= nowMs;
  });

  if (!message || /^(hi|hello|hey|namaste|help|start|menu)\b/.test(lower)) {
    const codeCount = activeOffers.filter((o) => !o.noCodeRequired && o.code !== 'NO-CODE').length;
    const storeCount = new Set(activeOffers.map((o) => o.domain)).size;
    return {
      reply:
        `Hi! I'm the **CodePulse Deal Assistant**. I only share live, verified offers from our database (no fake or guessed codes).\n\n` +
        `Right now I see **${activeOffers.length} active verified offer(s)** across **${storeCount} store(s)** (${codeCount} with promo codes). Ask me for a brand, card, category, expiring deals, or how cashback tracking works!`,
      offers: activeOffers.slice(0, 3).map(toOfferCard),
      links: [
        { label: 'Browse All Stores', href: '/stores' },
        { label: 'Smart URL Analyzer', href: '/analyze' },
      ],
      suggestions: DEFAULT_SUGGESTIONS,
      groundedCount: activeOffers.length,
    };
  }

  // Cashback & tracking FAQ
  if (/(cashback|wallet|payout|pending|confirmed|reversed|claim|missing)/.test(lower)) {
    return {
      reply:
        `Here's how **tracked cashback** works on CodePulse:\n` +
        `1. Sign in and click through an **eligible affiliate offer** (marked *Cashback Eligible*). Your click gets a unique tracking \`sub_id\`.\n` +
        `2. Cashback starts as **Pending**, then moves to **Confirmed** once the merchant validates your order (usually after the return window), **Paid** on payout (minimum **₹250**), or **Reversed** if cancelled/returned.\n` +
        `3. Current official manual offers show instant discounts **without** cashback until Cuelinks/Admitad affiliate tracking is active.\n` +
        `4. Missing a tracked transaction? Submit an order claim inside your **Wallet** page.`,
      offers: [],
      links: [
        { label: 'Open My Wallet', href: '/wallet' },
        { label: 'Cashback Terms', href: '/cashback-terms' },
        { label: 'Affiliate Disclosure', href: '/affiliate-disclosure' },
      ],
      suggestions: ['Best ixigo codes', 'BookMyShow card offers', 'How are codes updated?'],
      groundedCount: activeOffers.length,
    };
  }

  // How codes are sourced / updated / Telegram / 6-hour sync FAQ
  if (/(telegram|scrap|update|6\s*h|six\s*h|source|sync|cuelinks|admitad|fresh|fake)/.test(lower)) {
    return {
      reply:
        `CodePulse enforces a **strict zero-fake-code policy**:\n` +
        `• We do **not** scrape spammy Telegram loot channels or competitor sites (GrabOn, CashKaro, CouponDunia) because most repost expired or hijacked affiliate links.\n` +
        `• Offers come only from **authorized affiliate APIs** (Cuelinks v3, Admitad) or **officially verified merchant pages** with source URL, expiry date, and terms.\n` +
        `• Our **6-Hour Sync & Freshness Monitor** checks every 6 hours (\`0 */6 * * *\`), triggers affiliate syncs when API keys are set, and automatically hides expired offers.`,
      offers: [],
      links: [
        { label: 'Submit Verified Offer', href: '/submit' },
        { label: 'Admin Sync Status', href: '/admin' },
      ],
      suggestions: ['Best ixigo codes', 'EaseMyTrip bus or flight codes', 'Offers expiring soon'],
      groundedCount: activeOffers.length,
    };
  }

  // Chrome Extension / Submit FAQ
  if (/(extension|chrome|submit|add\s+(?:a\s+)?code|analyze|url|stack)/.test(lower)) {
    return {
      reply:
        `You can save even more with CodePulse tools:\n` +
        `• **Smart URL Analyzer**: Paste a store or product link to filter active offers by store and cart value.\n` +
        `• **Submit a Code**: Share a real offer with its **official source URL, expiry date, and terms**.\n` +
        `• **Chrome Extension (v2.0.0)**: Detects the active site and pulls live verified offers from \`/api/coupons\`.`,
      offers: [],
      links: [
        { label: 'Smart URL Analyzer', href: '/analyze' },
        { label: 'Submit a Verified Code', href: '/submit' },
        {
          label: 'Download Chrome Extension',
          href: 'https://github.com/muhammadzaid83141-blip/codepulse/raw/v2.13.0/extension.zip',
          external: true,
        },
      ],
      suggestions: DEFAULT_SUGGESTIONS,
      groundedCount: activeOffers.length,
    };
  }

  // Expiring soon intent
  if (/(expir|soon|ending|urgent|this week|last chance)/.test(lower)) {
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const soon = [...activeOffers]
      .filter((o) => {
        const exp = new Date(`${o.expiryDate}T23:59:59Z`).getTime();
        return exp - nowMs <= sevenDaysMs;
      })
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

    if (soon.length > 0) {
      return {
        reply: `These **${soon.length} verified offer(s)** expire within the next 7 days — grab them before they auto-hide:`,
        offers: soon.slice(0, 6).map(toOfferCard),
        links: [{ label: 'View All Offers', href: '/' }],
        suggestions: ['Best ixigo codes', 'BookMyShow card offers', 'Offers with no code needed'],
        groundedCount: activeOffers.length,
      };
    }

    const upcoming = [...activeOffers].sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
    return {
      reply:
        upcoming.length > 0
          ? `Good news — none of our active offers expire in the next 7 days! Here are the soonest upcoming expiries:`
          : `There are no active offers right now. Check back after the next 6-hour sync.`,
      offers: upcoming.slice(0, 4).map(toOfferCard),
      links: [{ label: 'Browse All Offers', href: '/' }],
      suggestions: DEFAULT_SUGGESTIONS,
      groundedCount: activeOffers.length,
    };
  }

  // No-code-needed intent
  if (/(no\s*-?\s*code|automatic|without\s+code|auto\s+apply)/.test(lower)) {
    const noCode = activeOffers.filter((o) => o.noCodeRequired || o.code === 'NO-CODE');
    return {
      reply:
        noCode.length > 0
          ? `Found **${noCode.length} verified offer(s)** that need **no promo code** — just select the bank/payment offer at checkout:`
          : `There are no active "No code needed" offers right now.`,
      offers: noCode.slice(0, 6).map(toOfferCard),
      links: [{ label: 'Browse All Offers', href: '/' }],
      suggestions: ['Best ixigo codes', 'EaseMyTrip bus or flight codes', 'How does cashback work?'],
      groundedCount: activeOffers.length,
    };
  }

  // Promo-code-only intent
  const wantsPromoCodesOnly =
    /(only\s+codes?|promo\s+codes?|with\s+code)/.test(lower) &&
    !detectPlatformMention(lower);

  // Detect explicit bank / payment / wallet keywords
  const bankKeywords = [
    'hdfc',
    'icici',
    'axis',
    'sbi',
    'kotak',
    'rbl',
    'idfc',
    'yes bank',
    'j&k',
    'au ',
    'au bank',
    'mobikwik',
    'upi',
    'paytm',
    'phonepe',
    'gpay',
    'google pay',
    'amazon pay',
    'emi',
  ];
  const matchedBanks = bankKeywords.filter((k) => lower.includes(k));
  const mentionedPlatform = detectPlatformMention(lower);
  const queryTokens = tokenize(lower).filter((t) => !STOP_WORDS.has(t));
  const wantsWalletMatch = /(my\s+wallet|my\s+cards|match\s+my)/.test(lower);

  // Score active offers honestly using text fields only.
  // When the user explicitly names a store, restrict candidates to that store so counts stay exact.
  const candidateOffers = mentionedPlatform
    ? activeOffers.filter((o) => o.domain === mentionedPlatform.domain)
    : activeOffers;

  const scored = candidateOffers
    .map((offer) => {
      let score = 0;
      const haystack = [
        offer.platform,
        offer.domain,
        offer.category,
        offer.title,
        offer.description,
        offer.code,
        offer.terms || '',
        ...(offer.tags || []),
      ]
        .join(' ')
        .toLowerCase();

      if (mentionedPlatform && offer.domain === mentionedPlatform.domain) score += 10;
      if (wantsPromoCodesOnly && !offer.noCodeRequired && offer.code !== 'NO-CODE') score += 5;

      for (const bk of matchedBanks) {
        if (haystack.includes(bk.trim())) score += 6;
      }

      if (wantsWalletMatch && walletIds.length > 0) {
        for (const wid of walletIds) {
          const bankWord = wid.toLowerCase().split(' ')[0];
          if (bankWord.length >= 3 && haystack.includes(bankWord)) score += 4;
        }
      }

      for (const token of queryTokens) {
        if (haystack.includes(token)) score += 2;
      }

      // Bonus for travel/flight/hotel/bus/cab/movie synonyms
      if (/\b(flight|flights|airfare)\b/.test(lower) && haystack.includes('flight')) score += 4;
      if (/\b(hotel|hotels|stay|room)\b/.test(lower) && haystack.includes('hotel')) score += 4;
      if (/\b(bus|buses)\b/.test(lower) && haystack.includes('bus')) score += 4;
      if (/\b(cab|cabs|airport|taxi)\b/.test(lower) && haystack.includes('cab')) score += 4;
      if (/\b(movie|movies|cinema|ticket|tickets)\b/.test(lower) && haystack.includes('movie')) score += 4;
      if (/\b(new user|first booking|first order)\b/.test(lower) && /new user|first/.test(haystack)) {
        score += 4;
      }

      return { offer, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.offer.expiryDate.localeCompare(b.offer.expiryDate));

  if (scored.length > 0) {
    const top = scored.slice(0, 6).map((x) => x.offer);
    const links: ChatLink[] = [];
    if (mentionedPlatform) {
      links.push({
        label: `All ${mentionedPlatform.platform} Offers`,
        href: `/store/${mentionedPlatform.domain}`,
      });
      const officialUrl = OFFICIAL_OFFER_URLS[mentionedPlatform.domain];
      if (officialUrl) {
        links.push({
          label: `${mentionedPlatform.platform} Official Offers Page`,
          href: officialUrl,
          external: true,
        });
      }
    } else {
      links.push({ label: 'Browse All Offers', href: '/' });
    }

    const intro = mentionedPlatform
      ? `Found **${scored.length} verified offer(s)** for **${mentionedPlatform.platform}**:`
      : wantsWalletMatch
        ? `Based on your saved wallet instruments (${walletIds.join(', ') || 'none saved'}), here are **${scored.length} matching verified offer(s)**:`
        : `Found **${scored.length} live verified offer(s)** matching *"${message}"*:`;

    return {
      reply: intro,
      offers: top.map(toOfferCard),
      links,
      suggestions: ['Offers expiring soon', 'No code needed offers', 'How does cashback work?'],
      groundedCount: activeOffers.length,
    };
  }

  // Honest fallback when a mentioned store has 0 active verified offers
  if (mentionedPlatform) {
    const officialUrl = OFFICIAL_OFFER_URLS[mentionedPlatform.domain];
    const links: ChatLink[] = [
      { label: `Open ${mentionedPlatform.platform} Page`, href: `/store/${mentionedPlatform.domain}` },
    ];
    if (officialUrl) {
      links.push({
        label: `Check ${mentionedPlatform.platform} Official Offers`,
        href: officialUrl,
        external: true,
      });
    }
    links.push({ label: 'Submit Verified Code', href: '/submit' });

    return {
      reply:
        `I don't have any **verified active offers** for **${mentionedPlatform.platform}** in CodePulse right now — and I won't guess or show fake/expired codes.\n\n` +
        `Check their official offers page below, or wait for the next **6-hour affiliate sync** once Cuelinks/Admitad is connected.`,
      offers: [],
      links,
      suggestions: ['Best ixigo codes', 'EaseMyTrip bus or flight codes', 'BookMyShow card offers'],
      groundedCount: activeOffers.length,
    };
  }

  return {
    reply:
      `I couldn't find verified active offers matching *"${message}"*. Right now our live catalog covers **${Array.from(new Set(activeOffers.map((o) => o.platform))).join(', ') || '0 stores'}** (${activeOffers.length} verified active offers) — zero fake or scraped codes.\n\n` +
      `Try asking about flowers, cakes, gifts, flights, hotels, buses, cabs, movie tickets, or bank offers (HDFC, ICICI, SBI, Axis, Kotak, RBL, AU, IDFC, MobiKwik).`,
    offers: activeOffers.slice(0, 3).map(toOfferCard),
    links: [
      { label: 'Browse All Stores', href: '/stores' },
      { label: 'Smart URL Analyzer', href: '/analyze' },
    ],
    suggestions: DEFAULT_SUGGESTIONS,
    groundedCount: activeOffers.length,
  };
}
