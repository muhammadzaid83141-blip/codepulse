import { PLATFORM_DIRECTORY } from '@/data/coupons';
import {
  OFFICIAL_IMPORT_SENTINEL_ID,
  OFFICIAL_VERIFIED_OFFERS,
  OFFICIAL_VERIFIED_STORES,
} from '@/data/official-merchant-offers';
import { COLLECTIONS, recordFeedbackReport } from '@/lib/affiliate/sync';
import {
  attachMeta,
  getProductScope,
  inferPaymentRequirement,
  isNoBankRequired,
  isNoMinPurchase,
  normalizeDomain,
} from '@/lib/coupon-utils';
import { getAdminDb } from '@/lib/firebase-admin';
import type { OfferRecord, SyncRunRecord } from '@/types/affiliate';
import type {
  Coupon,
  CouponWithMeta,
  NewCouponPayload,
  PaymentInstrumentId,
  ProductScope,
  VoteType,
} from '@/types/coupon';

const LEGACY_COUPONS_COLLECTION = 'coupons';
const VOTES_COLLECTION = 'couponVotes';

declare global {
  var __codepulsePurgePromise: Promise<void> | undefined;
}

function stripUndefined<T extends object>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out as T;
}

function deriveInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'CP';
}

/**
 * Deletes ALL legacy fake / copied / competitor-scraped docs from the old `coupons`
 * collection so zero fake codes remain anywhere in Firestore. Never touches
 * `transactions`, `clicks`, `wallet_ledger`, or `cashback_claims`.
 *
 * Also performs a ONE-TIME idempotent import of officially verified, source-linked,
 * non-expired merchant offers (`manual_official_*`), guarded by
 * `sync_runs/official_verified_20261231` so admins can edit/delete them freely.
 */
async function ensureLegacyPurged(): Promise<void> {
  if (!globalThis.__codepulsePurgePromise) {
    globalThis.__codepulsePurgePromise = (async () => {
      const db = getAdminDb();
      const legacySnap = await db.collection(LEGACY_COUPONS_COLLECTION).select().get();
      if (!legacySnap.empty) {
        const ids = legacySnap.docs.map((d) => d.id);
        for (let i = 0; i < ids.length; i += 400) {
          const batch = db.batch();
          for (const id of ids.slice(i, i + 400)) {
            batch.delete(db.collection(LEGACY_COUPONS_COLLECTION).doc(id));
          }
          await batch.commit();
        }
      }

      // Also guard against any legacy non-network/non-manual docs ever landing in `offers`
      const offersSnap = await db.collection(COLLECTIONS.offers).select().get();
      const invalidOfferIds = offersSnap.docs
        .map((d) => d.id)
        .filter(
          (id) =>
            !id.startsWith('cuelinks_') &&
            !id.startsWith('admitad_') &&
            !id.startsWith('manual_'),
        );
      for (let i = 0; i < invalidOfferIds.length; i += 400) {
        const batch = db.batch();
        for (const id of invalidOfferIds.slice(i, i + 400)) {
          batch.delete(db.collection(COLLECTIONS.offers).doc(id));
        }
        await batch.commit();
      }

      // One-time import of officially verified merchant offers (never overwrites admin edits/deletes or votes)
      const sentinelRef = db.collection(COLLECTIONS.syncRuns).doc(OFFICIAL_IMPORT_SENTINEL_ID);
      const sentinelSnap = await sentinelRef.get();
      if (!sentinelSnap.exists) {
        const nowIso = new Date().toISOString();
        const nowMs = Date.now();
        const existingOfferIds = new Set(offersSnap.docs.map((d) => d.id));
        const activeOfficialOffers = OFFICIAL_VERIFIED_OFFERS.filter((offer) => {
          if (existingOfferIds.has(offer.id)) return false;
          const expMs = new Date(`${offer.end_date}T23:59:59Z`).getTime();
          return !Number.isNaN(expMs) && expMs >= nowMs;
        });

        const batch = db.batch();
        for (const store of OFFICIAL_VERIFIED_STORES) {
          batch.set(db.collection(COLLECTIONS.stores).doc(store.id), stripUndefined(store), {
            merge: true,
          });
        }
        for (const offer of activeOfficialOffers) {
          batch.set(db.collection(COLLECTIONS.offers).doc(offer.id), stripUndefined(offer));
        }
        const auditRun: SyncRunRecord = {
          id: OFFICIAL_IMPORT_SENTINEL_ID,
          network: 'manual',
          status: 'success',
          started_at: nowIso,
          finished_at: nowIso,
          fetched_count: OFFICIAL_VERIFIED_OFFERS.length,
          upserted_count: activeOfficialOffers.length,
          deactivated_count: 0,
          message: `One-time import of ${activeOfficialOffers.length} new officially verified merchant offer(s) from ixigo.com, easemytrip.com, and in.bookmyshow.com (source URLs, 2027 expiry dates, terms; no fake cashback or votes).`,
        };
        batch.set(sentinelRef, auditRun);
        await batch.commit();
      }
    })().catch((err) => {
      globalThis.__codepulsePurgePromise = undefined;
      throw err;
    });
  }
  return globalThis.__codepulsePurgePromise;
}

export function offerRecordToCoupon(offer: OfferRecord): Coupon {
  const matchedPlatform = PLATFORM_DIRECTORY.find(
    (p) =>
      p.domain === normalizeDomain(offer.store_domain) ||
      p.platform.toLowerCase() === offer.store_name.toLowerCase(),
  );

  const hasCode = Boolean(offer.code && offer.code.trim());
  const sourceLabel =
    offer.source === 'cuelinks'
      ? 'Cuelinks Verified'
      : offer.source === 'admitad'
        ? 'Admitad Verified'
        : 'Manually Verified';

  const tags: string[] = [
    offer.verification_status === 'network_verified'
      ? 'Network Verified'
      : offer.verification_status === 'manually_verified'
        ? 'Manually Verified'
        : 'Unverified',
  ];
  if (offer.cashback_eligible) tags.push('Cashback Eligible');
  if ((offer.min_order ?? 0) <= 0) tags.push('No Min Purchase');

  return stripUndefined({
    id: offer.id,
    platform: matchedPlatform?.platform ?? offer.store_name,
    domain: matchedPlatform?.domain ?? normalizeDomain(offer.store_domain),
    brandInitials: matchedPlatform?.brandInitials ?? deriveInitials(offer.store_name),
    brandColor: matchedPlatform?.brandColor ?? '#10B981',
    category: matchedPlatform?.category ?? offer.category,
    title: offer.title,
    description: offer.description || offer.terms,
    code: hasCode ? offer.code!.toUpperCase() : 'NO-CODE',
    discountType: offer.discount_type ?? 'flat',
    discountValue: offer.discount_value ?? 0,
    maxDiscount: offer.max_discount ?? null,
    minOrder: Math.max(0, Number(offer.min_order ?? 0)),
    currency: 'INR' as const,
    paymentRequirement: inferPaymentRequirement(offer.title, offer.terms),
    newUserOnly: false,
    offerKind: offer.cashback_eligible ? 'cashback' : 'platform',
    productScope: 'all_products' as ProductScope,
    stackable: false,
    workedCount: Number(offer.worked_count) || 0,
    expiredCount: Number(offer.expired_count) || 0,
    lastVerifiedAt: offer.last_verified_at,
    expiryDate: offer.end_date,
    source: offer.source === 'manual' ? 'community' : 'verified',
    sourceLabel,
    sourceUrl: offer.landing_url,
    noCodeRequired: !hasCode,
    tags,
    network: offer.source,
    externalId: offer.external_id,
    storeId: offer.store_id,
    offerType: offer.offer_type,
    trackingUrl: offer.tracking_url,
    landingUrl: offer.landing_url,
    startDate: offer.start_date,
    terms: offer.terms,
    verificationStatus: offer.verification_status,
    cashbackEligible: offer.cashback_eligible,
    cashbackRate: offer.cashback_rate,
    status: offer.status,
  });
}

export async function getPersistenceInfo() {
  await ensureLegacyPurged();
  const db = getAdminDb();
  const snap = await db.collection(COLLECTIONS.offers).where('status', '==', 'active').get();
  const domains = new Set<string>();
  for (const doc of snap.docs) {
    const d = doc.data()?.store_domain;
    if (typeof d === 'string') domains.add(d);
  }
  return {
    backend: 'firestore-enterprise',
    databaseId: 'codepulse-db',
    totalCoupons: snap.size,
    platforms: domains.size,
  };
}

export async function listCoupons(filters?: {
  domain?: string;
  category?: string;
  search?: string;
  scope?: ProductScope;
  noMin?: boolean;
  noBank?: boolean;
}): Promise<CouponWithMeta[]> {
  await ensureLegacyPurged();
  const db = getAdminDb();
  const snapshot = await db.collection(COLLECTIONS.offers).where('status', '==', 'active').get();
  const nowMs = Date.now();

  let items: Coupon[] = snapshot.docs
    .map((d) => ({ ...(d.data() as OfferRecord), id: d.id }))
    .filter((offer) => {
      if (!offer.end_date) return false;
      const expMs = new Date(`${offer.end_date}T23:59:59Z`).getTime();
      return !Number.isNaN(expMs) && expMs >= nowMs;
    })
    .map(offerRecordToCoupon);

  if (filters?.domain) {
    const normalized = normalizeDomain(filters.domain);
    items = items.filter((c) => {
      const cDom = normalizeDomain(c.domain);
      return (
        cDom === normalized ||
        cDom.includes(normalized) ||
        normalized.includes(cDom) ||
        c.platform.toLowerCase().includes(normalized.split('.')[0])
      );
    });
  }

  if (filters?.category && filters.category !== 'All') {
    const cat = filters.category.toLowerCase();
    items = items.filter((c) => c.category.toLowerCase() === cat);
  }

  if (filters?.scope) {
    items = items.filter((c) => getProductScope(c) === filters.scope);
  }

  if (filters?.noMin) {
    items = items.filter((c) => isNoMinPurchase(c));
  }

  if (filters?.noBank) {
    items = items.filter((c) => isNoBankRequired(c));
  }

  if (filters?.search) {
    const q = filters.search.trim().toLowerCase();
    const normDomain = normalizeDomain(q);
    items = items.filter(
      (c) =>
        c.platform.toLowerCase().includes(q) ||
        c.domain.toLowerCase().includes(q) ||
        (normDomain && c.domain.includes(normDomain)) ||
        c.category.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        (c.terms && c.terms.toLowerCase().includes(q)) ||
        c.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }

  return items.map(attachMeta).sort((a, b) => {
    const scoreA = a.successRate ?? 50;
    const scoreB = b.successRate ?? 50;
    if (scoreB !== scoreA) return scoreB - scoreA;
    return b.workedCount - a.workedCount;
  });
}

export async function voteOnCoupon(
  id: string,
  vote: VoteType,
  uid: string,
  comment?: string,
): Promise<CouponWithMeta | null> {
  await ensureLegacyPurged();
  const db = getAdminDb();
  const offerRef = db.collection(COLLECTIONS.offers).doc(id);
  const voteRef = db.collection(VOTES_COLLECTION).doc(`${id}_${uid}`);

  const updated = await db.runTransaction(async (tx) => {
    const offerSnap = await tx.get(offerRef);
    if (!offerSnap.exists) return null;

    const existingVoteSnap = await tx.get(voteRef);
    const data = offerSnap.data() as OfferRecord;
    let workedCount = Number(data.worked_count) || 0;
    let expiredCount = Number(data.expired_count) || 0;
    let lastVerifiedAt = data.last_verified_at;

    const prevVote = existingVoteSnap.exists
      ? (existingVoteSnap.data()?.vote as VoteType | undefined)
      : undefined;

    if (prevVote !== vote) {
      if (prevVote === 'worked') workedCount = Math.max(0, workedCount - 1);
      if (prevVote === 'expired') expiredCount = Math.max(0, expiredCount - 1);

      if (vote === 'worked') {
        workedCount += 1;
        lastVerifiedAt = new Date().toISOString();
      } else {
        expiredCount += 1;
      }

      tx.update(offerRef, {
        worked_count: workedCount,
        expired_count: expiredCount,
        last_verified_at: lastVerifiedAt,
      });
      tx.set(voteRef, {
        couponId: id,
        uid,
        vote,
        updatedAt: new Date().toISOString(),
      });
    }

    return {
      ...data,
      id: offerSnap.id,
      worked_count: workedCount,
      expired_count: expiredCount,
      last_verified_at: lastVerifiedAt,
    } as OfferRecord;
  });

  if (updated) {
    await recordFeedbackReport({ offerId: id, userId: uid, vote, comment }).catch(() => {});
  }

  return updated ? attachMeta(offerRecordToCoupon(updated)) : null;
}

export async function createCoupon(
  payload: NewCouponPayload,
  ownerId?: string,
): Promise<CouponWithMeta> {
  await ensureLegacyPurged();
  const db = getAdminDb();

  const matchedPlatform = PLATFORM_DIRECTORY.find(
    (p) =>
      p.platform.toLowerCase() === payload.platform.trim().toLowerCase() ||
      (payload.domain && p.domain === normalizeDomain(payload.domain)),
  );
  const rawDomain =
    payload.domain?.trim() ||
    matchedPlatform?.domain ||
    `${payload.platform.trim().toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;
  const domain = normalizeDomain(rawDomain);
  const externalId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const id = `manual_${externalId}`;
  const cleanCode = payload.noCodeRequired ? null : payload.code.trim().toUpperCase();
  const nowIso = new Date().toISOString();

  const offer: OfferRecord = stripUndefined({
    id,
    store_id: `store_${(matchedPlatform?.platform || payload.platform).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    store_name: matchedPlatform?.platform ?? payload.platform.trim(),
    store_domain: domain,
    category: matchedPlatform?.category ?? payload.category,
    source: 'manual',
    external_id: externalId,
    title: payload.title.trim(),
    description: payload.description?.trim() || payload.terms?.trim() || payload.title.trim(),
    code: cleanCode,
    offer_type: cleanCode ? 'coupon' : 'deal',
    tracking_url: null,
    landing_url: payload.sourceUrl?.trim() || `https://${domain}`,
    discount_type: payload.discountType ?? null,
    discount_value: payload.discountValue ?? null,
    max_discount: payload.maxDiscount ?? null,
    min_order: Math.max(0, Number(payload.minOrder) || 0),
    start_date: nowIso.slice(0, 10),
    end_date: payload.expiryDate,
    last_verified_at: nowIso,
    verification_status: 'manually_verified',
    terms: `${(payload.terms || payload.description || 'Check merchant checkout for eligibility.').trim()}${
      payload.sourceLabel ? ` (Source: ${payload.sourceLabel.trim()})` : ''
    }`,
    status: 'active',
    worked_count: 0,
    expired_count: 0,
    cashback_eligible: false,
    cashback_rate: null,
    owner_id: ownerId,
  });

  await db.collection(COLLECTIONS.offers).doc(id).set(offer);
  return attachMeta(offerRecordToCoupon(offer));
}

export async function updateCoupon(
  id: string,
  patch: {
    title?: string;
    minOrder?: number;
    expiryDate?: string;
    stackable?: boolean;
    paymentRequirement?: PaymentInstrumentId | null;
    productScope?: ProductScope;
    applicableProduct?: string;
    status?: 'active' | 'inactive';
  },
): Promise<CouponWithMeta | null> {
  await ensureLegacyPurged();
  const db = getAdminDb();
  const ref = db.collection(COLLECTIONS.offers).doc(id);
  const snap = await ref.get();
  if (!snap.exists) return null;

  const updates: Record<string, unknown> = {
    last_verified_at: new Date().toISOString(),
  };
  if (typeof patch.title === 'string' && patch.title.trim()) updates.title = patch.title.trim();
  if (typeof patch.minOrder === 'number' && Number.isFinite(patch.minOrder)) {
    updates.min_order = Math.max(0, patch.minOrder);
  }
  if (typeof patch.expiryDate === 'string' && patch.expiryDate.trim()) {
    updates.end_date = patch.expiryDate.trim();
  }
  if (patch.status === 'active' || patch.status === 'inactive') {
    updates.status = patch.status;
  }

  await ref.update(updates);
  const next = await ref.get();
  return attachMeta(offerRecordToCoupon({ ...(next.data() as OfferRecord), id: next.id }));
}

export async function deleteCoupon(id: string): Promise<boolean> {
  await ensureLegacyPurged();
  const db = getAdminDb();
  const ref = db.collection(COLLECTIONS.offers).doc(id);
  const snap = await ref.get();
  if (!snap.exists) return false;
  await ref.delete();
  return true;
}

export async function ingestCoupons(
  items: NewCouponPayload[],
  options?: { feedName?: string; updateExisting?: boolean; ownerId?: string },
) {
  await ensureLegacyPurged();
  const added: CouponWithMeta[] = [];
  const skipped: Array<{ code: string; domain: string; reason: string }> = [];

  for (const item of items) {
    if (!item.sourceLabel && !options?.feedName) {
      skipped.push({ code: item.code, domain: item.domain || '', reason: 'Source is required' });
      continue;
    }
    if (!item.expiryDate) {
      skipped.push({ code: item.code, domain: item.domain || '', reason: 'Expiry date is required' });
      continue;
    }
    if (!item.terms && !item.description) {
      skipped.push({ code: item.code, domain: item.domain || '', reason: 'Terms are required' });
      continue;
    }
    const created = await createCoupon(
      { ...item, sourceLabel: item.sourceLabel || options?.feedName },
      options?.ownerId,
    );
    added.push(created);
  }

  return { added, updated: [] as CouponWithMeta[], skipped };
}
