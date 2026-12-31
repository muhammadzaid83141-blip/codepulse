import { PLATFORM_DIRECTORY } from '@/data/coupons';
import { normalizeDomain } from '@/lib/coupon-utils';
import type {
  AdapterStatus,
  FetchOffersParams,
  NormalizedSyncBatch,
  OfferSourceAdapter,
} from '@/lib/affiliate/adapter';
import type { OfferRecord, OfferType, StoreRecord } from '@/types/affiliate';
import type { CouponCategory } from '@/types/coupon';

const CUELINKS_OFFERS_ENDPOINT = 'https://developers.cuelinks.com/pub_api/v3/offers';

interface CuelinksRawPrice {
  min_order?: number | string | null;
  minimum_order?: number | string | null;
  min_purchase?: number | string | null;
  max_discount?: number | string | null;
  price?: number | string | null;
}

interface CuelinksRawOffer {
  id: number | string;
  campaign_id?: number | string | null;
  campaign?: string | { id?: number | string; name?: string; url?: string; domain?: string; logo?: string };
  store_name?: string;
  merchant?: string;
  title?: string;
  description?: string | null;
  coupon_code?: string | null;
  offer_type?: string | null;
  tracking_url?: string | null;
  url?: string | null;
  landing_url?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  valid_till?: string | null;
  percent_off?: number | string | null;
  flat_off?: number | string | null;
  prices?: CuelinksRawPrice | string | null;
  terms?: string | null;
  categories?: string | Array<string | { name?: string }>;
  image_url?: string | null;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'store';
}

function parseNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^0-9.]/g, '');
    if (!cleaned) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function mapCategory(raw: CuelinksRawOffer['categories'], matched?: CouponCategory): CouponCategory {
  if (matched) return matched;
  const text = Array.isArray(raw)
    ? raw.map((item) => (typeof item === 'string' ? item : item?.name || '')).join(' ').toLowerCase()
    : String(raw || '').toLowerCase();
  if (text.includes('food') || text.includes('dining') || text.includes('restaurant')) return 'Food';
  if (text.includes('grocery') || text.includes('quick') || text.includes('medicine') || text.includes('health')) return 'Quick Commerce';
  if (text.includes('travel') || text.includes('flight') || text.includes('hotel') || text.includes('bus')) return 'Travel';
  if (text.includes('fashion') || text.includes('apparel') || text.includes('beauty')) return 'Fashion';
  if (text.includes('software') || text.includes('saas') || text.includes('tech') || text.includes('hosting')) return 'Tech & SaaS';
  if (text.includes('movie') || text.includes('ott') || text.includes('music') || text.includes('entertainment')) return 'Entertainment';
  if (text.includes('game') || text.includes('gaming')) return 'Gaming';
  return 'Shopping';
}

function extractIsoDate(raw: string | null | undefined, fallback: string | null): string | null {
  if (!raw) return fallback;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toISOString().slice(0, 10);
}

export class CuelinksAdapter implements OfferSourceAdapter {
  readonly network = 'cuelinks' as const;

  getStatus(): AdapterStatus {
    const missingEnvVars: string[] = [];
    if (!process.env.CUELINKS_API_KEY?.trim()) missingEnvVars.push('CUELINKS_API_KEY');
    if (!process.env.CUELINKS_CHANNEL_ID?.trim()) missingEnvVars.push('CUELINKS_CHANNEL_ID');
    const configured = Boolean(process.env.CUELINKS_API_KEY?.trim());
    return {
      network: this.network,
      configured,
      missingEnvVars,
      message: configured
        ? missingEnvVars.length > 0
          ? 'CUELINKS_API_KEY is set. Optional CUELINKS_CHANNEL_ID is blank (add it if required by your account).'
          : 'Cuelinks API credentials configured and ready to sync.'
        : 'CUELINKS_API_KEY is not configured. Add CUELINKS_API_KEY (and optional CUELINKS_CHANNEL_ID) in your environment variables to sync live verified offers.',
    };
  }

  async fetchOffers(params: FetchOffersParams = {}): Promise<NormalizedSyncBatch> {
    const apiKey = process.env.CUELINKS_API_KEY?.trim();
    if (!apiKey) {
      throw new Error(
        'CUELINKS_API_KEY is missing. Set CUELINKS_API_KEY in environment variables before running Cuelinks sync.',
      );
    }

    const page = Math.max(1, params.page ?? 1);
    const perPage = Math.min(100, Math.max(1, params.perPage ?? 50));
    const url = new URL(CUELINKS_OFFERS_ENDPOINT);
    url.searchParams.set('page', String(page));
    url.searchParams.set('per_page', String(perPage));
    if (params.offerType) {
      url.searchParams.set('offer_type', params.offerType);
    }
    if (params.validOn) {
      url.searchParams.set('valid_on', params.validOn);
    }
    const channelId = process.env.CUELINKS_CHANNEL_ID?.trim();
    if (channelId) {
      url.searchParams.set('channel_id', channelId);
    }

    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Token ${apiKey}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      const bodyPreview = (await res.text().catch(() => '')).slice(0, 240);
      throw new Error(`Cuelinks API returned HTTP ${res.status}${bodyPreview ? `: ${bodyPreview}` : ''}`);
    }

    const json = (await res.json()) as {
      offers?: CuelinksRawOffer[];
      data?: CuelinksRawOffer[];
      meta?: { total_pages?: number; current_page?: number };
    };

    const rawOffers = Array.isArray(json.offers)
      ? json.offers
      : Array.isArray(json.data)
        ? json.data
        : Array.isArray(json)
          ? (json as unknown as CuelinksRawOffer[])
          : [];

    const nowIso = new Date().toISOString();
    const storesMap = new Map<string, StoreRecord>();
    const offers: OfferRecord[] = [];

    for (const raw of rawOffers) {
      const externalId = String(raw.id ?? '').trim();
      const title = String(raw.title ?? '').trim();
      if (!externalId || !title) continue;

      const campaignObj = typeof raw.campaign === 'object' && raw.campaign ? raw.campaign : null;
      const storeName = String(
        raw.store_name ||
          raw.merchant ||
          campaignObj?.name ||
          (typeof raw.campaign === 'string' ? raw.campaign : '') ||
          'Partner Store',
      ).trim();

      const landingUrl = String(raw.landing_url || raw.url || campaignObj?.url || '').trim();
      const derivedDomain = normalizeDomain(
        campaignObj?.domain || landingUrl || `${slugify(storeName)}.com`,
      );
      const directoryEntry = PLATFORM_DIRECTORY.find(
        (p) =>
          p.domain === derivedDomain ||
          p.platform.toLowerCase() === storeName.toLowerCase() ||
          p.aliases.some((a) => storeName.toLowerCase().includes(a)),
      );

      const storeDomain = directoryEntry?.domain || derivedDomain || `${slugify(storeName)}.com`;
      const storeSlug = slugify(directoryEntry?.platform || storeName);
      const storeId = `cuelinks_${slugify(String(raw.campaign_id || campaignObj?.id || storeSlug))}`;
      const category = mapCategory(raw.categories, directoryEntry?.category);

      if (!storesMap.has(storeId)) {
        storesMap.set(storeId, {
          id: storeId,
          name: directoryEntry?.platform || storeName,
          slug: storeSlug,
          logo_url: raw.image_url || campaignObj?.logo || null,
          website_url: landingUrl || `https://${storeDomain}`,
          category,
          network: 'cuelinks',
          campaign_id: raw.campaign_id ? String(raw.campaign_id) : campaignObj?.id ? String(campaignObj.id) : null,
          cashback_rate: null, // Only populated when confirmed by real campaign commission terms
          status: 'active',
          updated_at: nowIso,
        });
      }

      const rawCode = String(raw.coupon_code ?? '').trim();
      const offerType: OfferType =
        raw.offer_type?.toLowerCase() === 'coupon' || rawCode.length > 0 ? 'coupon' : 'deal';

      const pricesObj = typeof raw.prices === 'object' && raw.prices ? raw.prices : null;
      const minOrder = pricesObj
        ? parseNumber(pricesObj.min_order ?? pricesObj.minimum_order ?? pricesObj.min_purchase)
        : null;
      const maxDiscount = pricesObj ? parseNumber(pricesObj.max_discount) : null;

      const percentOff = parseNumber(raw.percent_off);
      const flatOff = parseNumber(raw.flat_off);
      const discountType =
        percentOff && percentOff > 0 ? 'percent' : flatOff && flatOff > 0 ? 'flat' : null;
      const discountValue =
        discountType === 'percent' ? percentOff : discountType === 'flat' ? flatOff : null;

      const startDate = extractIsoDate(raw.start_date, null);
      const endDate = extractIsoDate(raw.end_date || raw.valid_till, null);
      if (!endDate) {
        // Never invent an expiry date — skip or flag strictly if network omits end_date.
        continue;
      }

      const isExpired = new Date(`${endDate}T23:59:59Z`).getTime() < Date.now();
      const terms = String(
        raw.terms ||
          (typeof raw.prices === 'string' && raw.prices.trim() ? raw.prices.trim() : '') ||
          raw.description ||
          'Refer to merchant checkout page for full offer terms and eligibility.',
      ).trim();

      offers.push({
        id: `cuelinks_${externalId}`,
        store_id: storeId,
        store_name: directoryEntry?.platform || storeName,
        store_domain: storeDomain,
        category,
        source: 'cuelinks',
        external_id: externalId,
        title,
        description: String(raw.description || title).trim(),
        code: rawCode ? rawCode.toUpperCase() : null,
        offer_type: offerType,
        tracking_url: raw.tracking_url?.trim() || null,
        landing_url: landingUrl || `https://${storeDomain}`,
        discount_type: discountType,
        discount_value: discountValue,
        max_discount: maxDiscount,
        min_order: minOrder,
        start_date: startDate,
        end_date: endDate,
        last_verified_at: nowIso,
        verification_status: 'network_verified',
        terms,
        status: isExpired ? 'inactive' : 'active',
        worked_count: 0,
        expired_count: 0,
        cashback_eligible: Boolean(raw.tracking_url?.trim()),
        cashback_rate: null,
      });
    }

    const totalPages = json.meta?.total_pages ?? 1;
    const hasMore = json.meta ? page < totalPages : rawOffers.length >= perPage;

    return {
      stores: Array.from(storesMap.values()),
      offers,
      hasMore,
      rawCount: rawOffers.length,
    };
  }
}
