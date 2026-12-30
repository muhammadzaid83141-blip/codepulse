import fs from 'node:fs';
import path from 'node:path';
import { PLATFORM_DIRECTORY, SEED_COUPONS } from '@/data/coupons';
import { attachMeta, normalizeDomain } from '@/lib/coupon-utils';
import type { Coupon, CouponWithMeta, NewCouponPayload, VoteType } from '@/types/coupon';

const DATA_DIR = process.env.CODEPULSE_DATA_DIR || path.join(process.cwd(), '.codepulse-data');
const STORE_FILE = path.join(DATA_DIR, 'coupons.json');

declare global {
  var __codepulseCoupons: Coupon[] | undefined;
  var __codepulseStoreLoaded: boolean | undefined;
}

function readFromDisk(): Coupon[] | null {
  try {
    if (!fs.existsSync(STORE_FILE)) return null;
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as Coupon[];
    }
    return null;
  } catch {
    return null;
  }
}

function persistToDisk(items: Coupon[]): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpFile = `${STORE_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(items, null, 2), 'utf8');
    fs.renameSync(tmpFile, STORE_FILE);
  } catch {
    // Graceful fallback to in-memory storage on read-only filesystems
  }
}

function getStore(): Coupon[] {
  if (!globalThis.__codepulseStoreLoaded || !globalThis.__codepulseCoupons) {
    const disk = readFromDisk();
    if (disk) {
      globalThis.__codepulseCoupons = disk;
    } else {
      globalThis.__codepulseCoupons = SEED_COUPONS.map((c) => ({ ...c }));
      persistToDisk(globalThis.__codepulseCoupons);
    }
    globalThis.__codepulseStoreLoaded = true;
  }
  return globalThis.__codepulseCoupons;
}

export function getPersistenceInfo() {
  const store = getStore();
  return {
    backend: fs.existsSync(STORE_FILE) ? 'json-file' : 'memory',
    storePath: STORE_FILE,
    totalCoupons: store.length,
    platforms: new Set(store.map((c) => c.domain)).size,
  };
}

export function listCoupons(filters?: {
  domain?: string;
  category?: string;
  search?: string;
}): CouponWithMeta[] {
  let items = [...getStore()];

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
        (c.paymentRequirement && c.paymentRequirement.toLowerCase().includes(q)) ||
        c.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }

  return items
    .map(attachMeta)
    .sort((a, b) => {
      const scoreA = a.successRate ?? 50;
      const scoreB = b.successRate ?? 50;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return b.workedCount - a.workedCount;
    });
}

export function getStoreDomains(): string[] {
  const fromStore = getStore().map((c) => normalizeDomain(c.domain));
  const fromDir = PLATFORM_DIRECTORY.map((p) => p.domain);
  return Array.from(new Set([...fromDir, ...fromStore])).sort();
}

export function voteOnCoupon(id: string, vote: VoteType): CouponWithMeta | null {
  const store = getStore();
  const target = store.find((c) => c.id === id);
  if (!target) return null;

  if (vote === 'worked') {
    target.workedCount += 1;
    target.lastVerifiedAt = new Date().toISOString();
  } else {
    target.expiredCount += 1;
  }

  persistToDisk(store);
  return attachMeta(target);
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
): Coupon {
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

  return {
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
    currency: 'INR',
    paymentRequirement: payload.paymentRequirement ?? null,
    newUserOnly: Boolean(payload.newUserOnly),
    offerKind: payload.offerKind ?? (payload.paymentRequirement ? 'bank' : 'platform'),
    stackable: payload.stackable ?? false,
    stackingNote: payload.stackingNote?.trim() || undefined,
    workedCount: 0,
    expiredCount: 0,
    lastVerifiedAt: new Date().toISOString(),
    expiryDate: payload.expiryDate,
    source,
    tags,
  };
}

export function createCoupon(payload: NewCouponPayload): CouponWithMeta {
  const store = getStore();
  const created = buildCouponFromPayload(payload, 'community');
  store.unshift(created);
  persistToDisk(store);
  return attachMeta(created);
}

export function ingestCoupons(
  payloads: NewCouponPayload[],
  options?: { feedName?: string; updateExisting?: boolean },
): {
  added: CouponWithMeta[];
  updated: CouponWithMeta[];
  skipped: Array<{ domain: string; code: string; reason: string }>;
} {
  const store = getStore();
  const added: CouponWithMeta[] = [];
  const updated: CouponWithMeta[] = [];
  const skipped: Array<{ domain: string; code: string; reason: string }> = [];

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

    const existing = store.find(
      (c) => normalizeDomain(c.domain) === domain && c.code.toUpperCase() === code,
    );

    if (existing) {
      if (options?.updateExisting) {
        existing.title = payload.title.trim() || existing.title;
        existing.description = payload.description?.trim() || existing.description;
        existing.minOrder = Math.max(0, Number(payload.minOrder) || existing.minOrder);
        existing.expiryDate = payload.expiryDate || existing.expiryDate;
        existing.lastVerifiedAt = new Date().toISOString();
        updated.push(attachMeta(existing));
      } else {
        skipped.push({ domain, code, reason: 'Duplicate (already exists)' });
      }
      continue;
    }

    const created = buildCouponFromPayload(payload, 'verified', options?.feedName);
    store.unshift(created);
    added.push(attachMeta(created));
  }

  if (added.length > 0 || updated.length > 0) {
    persistToDisk(store);
  }

  return { added, updated, skipped };
}
