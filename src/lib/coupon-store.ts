import { PLATFORM_DIRECTORY, SEED_COUPONS } from '@/data/coupons';
import {
  attachMeta,
  getProductScope,
  isNoBankRequired,
  isNoMinPurchase,
  normalizeDomain,
} from '@/lib/coupon-utils';
import { getAdminDb } from '@/lib/firebase-admin';
import type { Coupon, CouponWithMeta, NewCouponPayload, ProductScope, VoteType } from '@/types/coupon';

const COUPONS_COLLECTION = 'coupons';
const VOTES_COLLECTION = 'couponVotes';

declare global {
  var __codepulseSeedPromise: Promise<void> | undefined;
}

function stripUndefined<T extends object>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out as T;
}

async function ensureSeeded(): Promise<void> {
  if (!globalThis.__codepulseSeedPromise) {
    globalThis.__codepulseSeedPromise = (async () => {
      const db = getAdminDb();
      const existingSnap = await db.collection(COUPONS_COLLECTION).select().get();
      const existingIds = new Set(existingSnap.docs.map((d) => d.id));
      const seedIds = new Set(SEED_COUPONS.map((c) => c.id));

      // Remove legacy synthetic placeholder docs AND any real-* seed IDs removed during audit.
      // Preserve user-submitted (comm-*) and feed-ingested (ing-*) offers.
      const staleIds = existingSnap.docs
        .map((d) => d.id)
        .filter((id) => !id.startsWith('comm-') && !id.startsWith('ing-') && !seedIds.has(id));

      for (let i = 0; i < staleIds.length; i += 400) {
        const delBatch = db.batch();
        for (const id of staleIds.slice(i, i + 400)) {
          delBatch.delete(db.collection(COUPONS_COLLECTION).doc(id));
        }
        await delBatch.commit();
      }

      const missing = SEED_COUPONS.filter((c) => !existingIds.has(c.id));
      if (missing.length === 0) return;

      for (let i = 0; i < missing.length; i += 400) {
        const batch = db.batch();
        for (const coupon of missing.slice(i, i + 400)) {
          const ref = db.collection(COUPONS_COLLECTION).doc(coupon.id);
          batch.set(ref, stripUndefined({ ...coupon }));
        }
        await batch.commit();
      }
    })().catch((err) => {
      globalThis.__codepulseSeedPromise = undefined;
      throw err;
    });
  }
  return globalThis.__codepulseSeedPromise;
}

export async function getPersistenceInfo() {
  await ensureSeeded();
  const db = getAdminDb();
  const snap = await db.collection(COUPONS_COLLECTION).select('domain').get();
  const domains = new Set<string>();
  for (const doc of snap.docs) {
    const d = doc.data()?.domain;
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
  await ensureSeeded();
  const db = getAdminDb();
  const snapshot = await db.collection(COUPONS_COLLECTION).get();
  let items: Coupon[] = snapshot.docs.map((d) => ({
    ...(d.data() as Coupon),
    id: d.id,
  }));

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
        (c.applicableProduct && c.applicableProduct.toLowerCase().includes(q)) ||
        (c.paymentRequirement && c.paymentRequirement.toLowerCase().includes(q)) ||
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
): Promise<CouponWithMeta | null> {
  await ensureSeeded();
  const db = getAdminDb();
  const couponRef = db.collection(COUPONS_COLLECTION).doc(id);
  const voteRef = db.collection(VOTES_COLLECTION).doc(`${id}_${uid}`);

  const updated = await db.runTransaction(async (tx) => {
    const couponSnap = await tx.get(couponRef);
    if (!couponSnap.exists) return null;

    const existingVoteSnap = await tx.get(voteRef);
    const data = couponSnap.data() as Coupon;
    let workedCount = Number(data.workedCount) || 0;
    let expiredCount = Number(data.expiredCount) || 0;
    let lastVerifiedAt = data.lastVerifiedAt;

    const prevVote = existingVoteSnap.exists
      ? (existingVoteSnap.data()?.vote as VoteType | undefined)
      : undefined;

    if (prevVote === vote) {
      return { ...data, id: couponSnap.id };
    }

    if (prevVote === 'worked') workedCount = Math.max(0, workedCount - 1);
    if (prevVote === 'expired') expiredCount = Math.max(0, expiredCount - 1);

    if (vote === 'worked') {
      workedCount += 1;
      lastVerifiedAt = new Date().toISOString();
    } else {
      expiredCount += 1;
    }

    tx.update(couponRef, { workedCount, expiredCount, lastVerifiedAt });
    tx.set(voteRef, {
      couponId: id,
      uid,
      vote,
      updatedAt: new Date().toISOString(),
    });

    return {
      ...data,
      id: couponSnap.id,
      workedCount,
      expiredCount,
      lastVerifiedAt,
    };
  });

  return updated ? attachMeta(updated) : null;
}

function deriveInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'CP';
}

function buildCouponFromPayload(
  payload: NewCouponPayload,
  source: 'community' | 'verified' = 'community',
  extraTag?: string,
  ownerId?: string,
): Coupon & { ownerId?: string } {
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
  const code = payload.code.trim().toUpperCase();

  const numMatch = payload.title.match(/(\d+(?:\.\d+)?)\s*%/);
  const flatMatch = payload.title.match(/₹\s*(\d[\d,]*)/);

  const inferredType = payload.discountType ?? (numMatch ? 'percent' : 'flat');
  const inferredValue =
    payload.discountValue ??
    (numMatch
      ? Number(numMatch[1])
      : flatMatch
        ? Number(flatMatch[1].replace(/,/g, ''))
        : 100);

  const tags = [source === 'community' ? 'Community Submitted' : 'Ingested Feed'];
  if (extraTag && !tags.includes(extraTag)) tags.push(extraTag);

  return stripUndefined({
    id: `${source === 'community' ? 'comm' : 'ing'}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    platform: matchedPlatform?.platform ?? payload.platform.trim(),
    domain,
    brandInitials: matchedPlatform?.brandInitials ?? deriveInitials(payload.platform),
    brandColor: matchedPlatform?.brandColor ?? '#10B981',
    category: matchedPlatform?.category ?? payload.category,
    title: payload.title.trim(),
    description:
      payload.description?.trim() ||
      `${source === 'community' ? 'Community-submitted' : 'Feed-ingested'} promo code for ${matchedPlatform?.platform ?? payload.platform.trim()}. Verify after applying at checkout.`,
    code,
    discountType: inferredType,
    discountValue: Number.isFinite(inferredValue) && inferredValue > 0 ? inferredValue : 100,
    maxDiscount:
      payload.maxDiscount !== undefined
        ? payload.maxDiscount
        : inferredType === 'percent'
          ? 500
          : inferredValue,
    minOrder: Math.max(0, Number(payload.minOrder) || 0),
    currency: 'INR' as const,
    paymentRequirement: payload.paymentRequirement ?? null,
    newUserOnly: Boolean(payload.newUserOnly),
    offerKind: payload.offerKind ?? (payload.paymentRequirement ? 'bank' : 'platform'),
    productScope:
      payload.productScope === 'specific_product' ? 'specific_product' : 'all_products',
    applicableProduct:
      payload.productScope === 'specific_product'
        ? payload.applicableProduct?.trim() || undefined
        : undefined,
    stackable: payload.stackable ?? false,
    stackingNote: payload.stackingNote?.trim() || undefined,
    workedCount: 0,
    expiredCount: 0,
    lastVerifiedAt: new Date().toISOString(),
    expiryDate: payload.expiryDate,
    source,
    tags,
    ownerId,
  });
}

export async function createCoupon(
  payload: NewCouponPayload,
  ownerId: string,
): Promise<CouponWithMeta> {
  await ensureSeeded();
  const db = getAdminDb();
  const created = buildCouponFromPayload(payload, 'community', undefined, ownerId);
  await db.collection(COUPONS_COLLECTION).doc(created.id).set(stripUndefined(created));
  return attachMeta(created);
}

export async function ingestCoupons(
  payloads: NewCouponPayload[],
  options?: { feedName?: string; updateExisting?: boolean; ownerId?: string },
): Promise<{
  added: CouponWithMeta[];
  updated: CouponWithMeta[];
  skipped: Array<{ domain: string; code: string; reason: string }>;
}> {
  await ensureSeeded();
  const db = getAdminDb();
  const existingSnap = await db.collection(COUPONS_COLLECTION).get();
  const byKey = new Map<string, Coupon>();
  for (const doc of existingSnap.docs) {
    const c = { ...(doc.data() as Coupon), id: doc.id };
    byKey.set(`${normalizeDomain(c.domain)}::${c.code.toUpperCase()}`, c);
  }

  const added: CouponWithMeta[] = [];
  const updated: CouponWithMeta[] = [];
  const skipped: Array<{ domain: string; code: string; reason: string }> = [];
  const batch = db.batch();
  let writes = 0;

  for (const payload of payloads) {
    const code = payload.code?.trim().toUpperCase();
    const rawDomain =
      payload.domain?.trim() ||
      PLATFORM_DIRECTORY.find((p) => p.platform.toLowerCase() === payload.platform.trim().toLowerCase())
        ?.domain ||
      `${payload.platform.trim().toLowerCase().replace(/[^a-z0-9]/g, '')}.com`;
    const domain = normalizeDomain(rawDomain);

    if (!code || code.length < 3 || !domain) {
      skipped.push({ domain: domain || 'unknown', code: code || '', reason: 'Missing valid code or domain' });
      continue;
    }

    const key = `${domain}::${code}`;
    const existing = byKey.get(key);

    if (existing) {
      if (options?.updateExisting) {
        const nextFields = {
          title: payload.title.trim() || existing.title,
          description: payload.description?.trim() || existing.description,
          minOrder: Math.max(0, Number(payload.minOrder) || existing.minOrder),
          expiryDate: payload.expiryDate || existing.expiryDate,
          lastVerifiedAt: new Date().toISOString(),
        };
        batch.update(db.collection(COUPONS_COLLECTION).doc(existing.id), nextFields);
        writes += 1;
        updated.push(attachMeta({ ...existing, ...nextFields }));
      } else {
        skipped.push({ domain, code, reason: 'Duplicate (already exists)' });
      }
      continue;
    }

    const created = buildCouponFromPayload(payload, 'verified', options?.feedName, options?.ownerId);
    batch.set(db.collection(COUPONS_COLLECTION).doc(created.id), stripUndefined(created));
    byKey.set(key, created);
    writes += 1;
    added.push(attachMeta(created));
  }

  if (writes > 0) {
    await batch.commit();
  }

  return { added, updated, skipped };
}

export async function updateCoupon(
  id: string,
  patch: Partial<
    Pick<
      Coupon,
      | 'title'
      | 'minOrder'
      | 'expiryDate'
      | 'stackable'
      | 'paymentRequirement'
      | 'productScope'
      | 'applicableProduct'
    >
  >,
): Promise<CouponWithMeta | null> {
  await ensureSeeded();
  const db = getAdminDb();
  const ref = db.collection(COUPONS_COLLECTION).doc(id);
  const snap = await ref.get();
  if (!snap.exists) return null;

  const updates: Partial<Coupon> = {};
  if (typeof patch.title === 'string' && patch.title.trim()) {
    updates.title = patch.title.trim();
  }
  if (patch.minOrder !== undefined && Number.isFinite(Number(patch.minOrder))) {
    updates.minOrder = Math.max(0, Number(patch.minOrder));
  }
  if (typeof patch.expiryDate === 'string' && patch.expiryDate.trim()) {
    updates.expiryDate = patch.expiryDate.trim();
  }
  if (typeof patch.stackable === 'boolean') {
    updates.stackable = patch.stackable;
  }
  if (patch.paymentRequirement !== undefined) {
    updates.paymentRequirement = patch.paymentRequirement || null;
  }
  if (patch.productScope === 'all_products' || patch.productScope === 'specific_product') {
    updates.productScope = patch.productScope;
    if (patch.productScope === 'all_products') {
      updates.applicableProduct = '';
    }
  }
  if (typeof patch.applicableProduct === 'string' && patch.applicableProduct.trim()) {
    updates.applicableProduct = patch.applicableProduct.trim();
  }
  updates.lastVerifiedAt = new Date().toISOString();

  await ref.update(updates);
  const merged = { ...(snap.data() as Coupon), ...updates, id: snap.id };
  return attachMeta(merged);
}

export async function deleteCoupon(id: string): Promise<boolean> {
  await ensureSeeded();
  const db = getAdminDb();
  const ref = db.collection(COUPONS_COLLECTION).doc(id);
  const snap = await ref.get();
  if (!snap.exists) return false;
  await ref.delete();
  return true;
}

