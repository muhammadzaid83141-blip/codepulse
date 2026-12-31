import { PLATFORM_DIRECTORY } from '@/data/coupons';
import { AdmitadAdapter } from '@/lib/affiliate/admitad';
import { CuelinksAdapter } from '@/lib/affiliate/cuelinks';
import type { AdapterStatus, OfferSourceAdapter } from '@/lib/affiliate/adapter';
import {
  appendSubIdToUrl,
  computeUserCashback,
  generateSubId,
  mapCuelinksStatus,
} from '@/lib/affiliate/postback';
import { normalizeDomain } from '@/lib/coupon-utils';
import { getAdminDb } from '@/lib/firebase-admin';
import type {
  AffiliateNetwork,
  CashbackClaimRecord,
  CashbackStatus,
  ClickRecord,
  FeedbackReportRecord,
  OfferRecord,
  OfferType,
  StoreRecord,
  SyncRunRecord,
  TransactionRecord,
  WalletLedgerRecord,
  WalletLedgerType,
} from '@/types/affiliate';
import type { CouponCategory } from '@/types/coupon';

export const COLLECTIONS = {
  stores: 'stores',
  offers: 'offers',
  clicks: 'clicks',
  transactions: 'transactions',
  walletLedger: 'wallet_ledger',
  syncRuns: 'sync_runs',
  claims: 'cashback_claims',
  feedbackReports: 'feedback_reports',
} as const;

const ADAPTERS: Record<'cuelinks' | 'admitad', OfferSourceAdapter> = {
  cuelinks: new CuelinksAdapter(),
  admitad: new AdmitadAdapter(),
};

function stripUndefined<T extends object>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out as T;
}

export function getNetworkStatuses(): AdapterStatus[] {
  return [ADAPTERS.cuelinks.getStatus(), ADAPTERS.admitad.getStatus()];
}

function statusToLedgerType(status: CashbackStatus): WalletLedgerType {
  switch (status) {
    case 'confirmed':
      return 'cashback_confirmed';
    case 'paid':
      return 'cashback_paid';
    case 'reversed':
      return 'cashback_reversed';
    case 'pending':
    default:
      return 'cashback_pending';
  }
}

/**
 * Syncs offers from a configured affiliate network adapter into Firestore `stores` + `offers`.
 * - Deterministic ID `${source}_${external_id}` enforces uniqueness on (source, external_id).
 * - Marks expired/missing offers for that network as `status: 'inactive'`.
 * - NEVER deletes `transactions`, `clicks`, or `wallet_ledger` history.
 */
export async function syncOffersFromNetwork(
  network: 'cuelinks' | 'admitad',
  options?: { offerType?: OfferType; validOn?: string; maxPages?: number },
): Promise<SyncRunRecord> {
  const adapter = ADAPTERS[network];
  const db = getAdminDb();
  const startedAt = new Date().toISOString();
  const runId = `${network}_${Date.now()}`;

  const adapterStatus = adapter.getStatus();
  if (!adapterStatus.configured) {
    const skippedRun: SyncRunRecord = {
      id: runId,
      network,
      status: 'skipped',
      started_at: startedAt,
      finished_at: new Date().toISOString(),
      fetched_count: 0,
      upserted_count: 0,
      deactivated_count: 0,
      message: adapterStatus.message,
    };
    await db.collection(COLLECTIONS.syncRuns).doc(runId).set(skippedRun);
    return skippedRun;
  }

  try {
    const validOn = options?.validOn ?? new Date().toISOString().slice(0, 10);
    const maxPages = Math.min(20, Math.max(1, options?.maxPages ?? 5));

    const allStores = new Map<string, StoreRecord>();
    const allOffers = new Map<string, OfferRecord>();
    let fetchedCount = 0;

    for (let page = 1; page <= maxPages; page++) {
      const batch = await adapter.fetchOffers({
        page,
        perPage: 50,
        offerType: options?.offerType,
        validOn,
      });
      fetchedCount += batch.rawCount;
      for (const s of batch.stores) allStores.set(s.id, s);
      for (const o of batch.offers) allOffers.set(o.id, o);
      if (!batch.hasMore || batch.rawCount === 0) break;
    }

    // Preserve user feedback counts on existing offers
    const existingSnap = await db
      .collection(COLLECTIONS.offers)
      .where('source', '==', network)
      .get();
    const existingMap = new Map<string, OfferRecord>();
    for (const d of existingSnap.docs) {
      existingMap.set(d.id, d.data() as OfferRecord);
    }

    // Upsert stores
    const storeList = Array.from(allStores.values());
    for (let i = 0; i < storeList.length; i += 400) {
      const batch = db.batch();
      for (const store of storeList.slice(i, i + 400)) {
        batch.set(db.collection(COLLECTIONS.stores).doc(store.id), stripUndefined(store), {
          merge: true,
        });
      }
      await batch.commit();
    }

    // Upsert offers (unique doc ID = `${source}_${external_id}`)
    const offerList = Array.from(allOffers.values());
    for (let i = 0; i < offerList.length; i += 400) {
      const batch = db.batch();
      for (const offer of offerList.slice(i, i + 400)) {
        const prev = existingMap.get(offer.id);
        const merged: OfferRecord = {
          ...offer,
          worked_count: prev?.worked_count ?? 0,
          expired_count: prev?.expired_count ?? 0,
        };
        batch.set(db.collection(COLLECTIONS.offers).doc(offer.id), stripUndefined(merged));
      }
      await batch.commit();
    }

    // Mark expired or no-longer-returned offers for this network inactive (never delete history)
    let deactivatedCount = 0;
    const todayMs = Date.now();
    const toDeactivate: string[] = [];
    for (const [id, prev] of existingMap.entries()) {
      const expired = new Date(`${prev.end_date}T23:59:59Z`).getTime() < todayMs;
      const missingFromFullSync = !options?.offerType && !allOffers.has(id);
      if (prev.status === 'active' && (expired || missingFromFullSync)) {
        toDeactivate.push(id);
      }
    }
    for (let i = 0; i < toDeactivate.length; i += 400) {
      const batch = db.batch();
      for (const id of toDeactivate.slice(i, i + 400)) {
        batch.update(db.collection(COLLECTIONS.offers).doc(id), {
          status: 'inactive',
          last_verified_at: new Date().toISOString(),
        });
        deactivatedCount += 1;
      }
      await batch.commit();
    }

    const successRun: SyncRunRecord = {
      id: runId,
      network,
      status: 'success',
      started_at: startedAt,
      finished_at: new Date().toISOString(),
      fetched_count: fetchedCount,
      upserted_count: offerList.length,
      deactivated_count: deactivatedCount,
      message: `Synced ${offerList.length} offer(s) from ${network}; marked ${deactivatedCount} expired/stale offer(s) inactive.`,
    };
    await db.collection(COLLECTIONS.syncRuns).doc(runId).set(successRun);
    return successRun;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown sync error';
    const errorRun: SyncRunRecord = {
      id: runId,
      network,
      status: 'error',
      started_at: startedAt,
      finished_at: new Date().toISOString(),
      fetched_count: 0,
      upserted_count: 0,
      deactivated_count: 0,
      message,
    };
    await db.collection(COLLECTIONS.syncRuns).doc(runId).set(errorRun);
    return errorRun;
  }
}

export async function getLastSyncRuns(limit = 10): Promise<SyncRunRecord[]> {
  const db = getAdminDb();
  const snap = await db
    .collection(COLLECTIONS.syncRuns)
    .orderBy('finished_at', 'desc')
    .limit(limit)
    .get();
  return snap.docs.map((d) => ({ ...(d.data() as SyncRunRecord), id: d.id }));
}

export async function listStores(): Promise<StoreRecord[]> {
  const db = getAdminDb();
  const snap = await db.collection(COLLECTIONS.stores).get();
  return snap.docs.map((d) => ({ ...(d.data() as StoreRecord), id: d.id }));
}

export async function upsertStore(input: {
  name: string;
  slug?: string;
  website_url: string;
  logo_url?: string | null;
  category: CouponCategory;
  network?: AffiliateNetwork | null;
  campaign_id?: string | null;
  cashback_rate?: number | null;
  cashback_note?: string | null;
  status?: 'active' | 'inactive';
}): Promise<StoreRecord> {
  const db = getAdminDb();
  const domain = normalizeDomain(input.website_url);
  const slug =
    input.slug?.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-') ||
    domain.replace(/[^a-z0-9]+/g, '-');
  const id = `store_${slug}`;
  const record: StoreRecord = stripUndefined({
    id,
    name: input.name.trim(),
    slug,
    logo_url: input.logo_url?.trim() || null,
    website_url: input.website_url.trim().startsWith('http')
      ? input.website_url.trim()
      : `https://${domain}`,
    category: input.category,
    network: input.network ?? null,
    campaign_id: input.campaign_id?.trim() || null,
    cashback_rate:
      typeof input.cashback_rate === 'number' && Number.isFinite(input.cashback_rate)
        ? input.cashback_rate
        : null,
    cashback_note: input.cashback_note?.trim() || null,
    status: input.status ?? 'active',
    updated_at: new Date().toISOString(),
  });
  await db.collection(COLLECTIONS.stores).doc(id).set(record, { merge: true });
  return record;
}

/**
 * Manual admin offer creation — strictly requires source + expiry (end_date) + terms.
 * Always marked `verification_status: 'manually_verified'`.
 */
export async function createManualOffer(input: {
  store_name: string;
  store_domain: string;
  category: CouponCategory;
  title: string;
  description?: string;
  code?: string | null;
  offer_type: OfferType;
  tracking_url?: string | null;
  landing_url?: string;
  discount_type?: 'flat' | 'percent' | null;
  discount_value?: number | null;
  max_discount?: number | null;
  min_order?: number | null;
  start_date?: string | null;
  end_date: string;
  terms: string;
  source_label: string;
  source_url?: string;
  cashback_eligible?: boolean;
  cashback_rate?: number | null;
  owner_id: string;
}): Promise<OfferRecord> {
  const db = getAdminDb();
  const domain = normalizeDomain(input.store_domain);
  const directoryEntry = PLATFORM_DIRECTORY.find((p) => p.domain === domain);
  const storeSlug = (directoryEntry?.platform || input.store_name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  const externalId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const id = `manual_${externalId}`;
  const nowIso = new Date().toISOString();
  const cleanCode = input.code?.trim() ? input.code.trim().toUpperCase() : null;

  const offer: OfferRecord = stripUndefined({
    id,
    store_id: `store_${storeSlug}`,
    store_name: directoryEntry?.platform || input.store_name.trim(),
    store_domain: domain,
    category: directoryEntry?.category ?? input.category,
    source: 'manual',
    external_id: externalId,
    title: input.title.trim(),
    description: input.description?.trim() || `${input.title.trim()} — ${input.source_label.trim()}`,
    code: cleanCode,
    offer_type: cleanCode ? 'coupon' : input.offer_type,
    tracking_url: input.tracking_url?.trim() || null,
    landing_url: input.landing_url?.trim() || input.source_url?.trim() || `https://${domain}`,
    discount_type: input.discount_type ?? null,
    discount_value: input.discount_value ?? null,
    max_discount: input.max_discount ?? null,
    min_order: input.min_order !== undefined ? input.min_order : null,
    start_date: input.start_date?.trim() || nowIso.slice(0, 10),
    end_date: input.end_date.trim(),
    last_verified_at: nowIso,
    verification_status: 'manually_verified',
    terms: `${input.terms.trim()} (Source: ${input.source_label.trim()})`,
    status: 'active',
    worked_count: 0,
    expired_count: 0,
    cashback_eligible: Boolean(input.cashback_eligible && input.tracking_url?.trim()),
    cashback_rate:
      typeof input.cashback_rate === 'number' && Number.isFinite(input.cashback_rate)
        ? input.cashback_rate
        : null,
    owner_id: input.owner_id,
  });

  await db.collection(COLLECTIONS.offers).doc(id).set(offer);
  return offer;
}

export async function recordClick(input: {
  userId: string;
  offerId: string | null;
  storeId: string;
  targetUrl: string;
}): Promise<{ click: ClickRecord; redirectUrl: string }> {
  const db = getAdminDb();
  const subId = generateSubId('cp');
  const clickId = subId;
  const redirectUrl = appendSubIdToUrl(input.targetUrl, subId);

  const click: ClickRecord = {
    id: clickId,
    user_id: input.userId,
    offer_id: input.offerId,
    store_id: input.storeId,
    sub_id: subId,
    tracking_url: redirectUrl,
    created_at: new Date().toISOString(),
  };

  await db.collection(COLLECTIONS.clicks).doc(clickId).set(click);
  return { click, redirectUrl };
}

/**
 * Processes an affiliate network postback (Cuelinks).
 * - Enforces unique transactions via doc ID `${network}_${network_transaction_id}`.
 * - Matches `click` by `sub_id` to resolve `user_id` + `click_id`.
 * - Appends idempotent `wallet_ledger` record keyed `${transaction_id}_${type}`.
 * - Strict statuses: pending, confirmed, paid, reversed.
 */
export async function processAffiliatePostback(input: {
  network: AffiliateNetwork;
  networkTransactionId: string;
  subId: string;
  saleAmount: number;
  commission: number;
  rawStatus: string;
  storeName?: string | null;
}): Promise<{ transaction: TransactionRecord; ledgerEntry: WalletLedgerRecord | null; matchedClick: boolean }> {
  const mappedStatus = mapCuelinksStatus(input.rawStatus);
  if (!mappedStatus) {
    throw new Error(`Unsupported postback status: ${input.rawStatus}`);
  }

  const db = getAdminDb();
  const txDocId = `${input.network}_${input.networkTransactionId.trim()}`;
  const txRef = db.collection(COLLECTIONS.transactions).doc(txDocId);

  // Look up matching click by sub_id
  let clickId: string | null = null;
  let userId: string | null = null;
  if (input.subId.trim()) {
    const clickSnap = await db
      .collection(COLLECTIONS.clicks)
      .where('sub_id', '==', input.subId.trim())
      .limit(1)
      .get();
    if (!clickSnap.empty) {
      const clickData = clickSnap.docs[0].data() as ClickRecord;
      clickId = clickSnap.docs[0].id;
      userId = clickData.user_id || null;
    }
  }

  const nowIso = new Date().toISOString();
  const userCashback = computeUserCashback(input.commission, process.env.CASHBACK_SHARE_RATIO);

  const result = await db.runTransaction(async (tx) => {
    const existingTxSnap = await tx.get(txRef);
    const existing = existingTxSnap.exists ? (existingTxSnap.data() as TransactionRecord) : null;

    // Never regress a paid transaction back to pending
    const finalStatus: CashbackStatus =
      existing?.status === 'paid' && mappedStatus === 'pending' ? 'paid' : mappedStatus;

    const record: TransactionRecord = {
      id: txDocId,
      network: input.network,
      network_transaction_id: input.networkTransactionId.trim(),
      click_id: clickId ?? existing?.click_id ?? null,
      sub_id: input.subId.trim(),
      user_id: userId ?? existing?.user_id ?? null,
      store_name: input.storeName?.trim() || existing?.store_name || null,
      sale_amount: Number.isFinite(input.saleAmount) ? Math.max(0, input.saleAmount) : 0,
      commission: Number.isFinite(input.commission) ? Math.max(0, input.commission) : 0,
      user_cashback: userCashback,
      status: finalStatus,
      created_at: existing?.created_at ?? nowIso,
      validated_at:
        finalStatus === 'confirmed' || finalStatus === 'paid' || finalStatus === 'reversed'
          ? nowIso
          : existing?.validated_at ?? null,
      updated_at: nowIso,
    };

    tx.set(txRef, record);

    let ledgerEntry: WalletLedgerRecord | null = null;
    if (record.user_id) {
      const ledgerType = statusToLedgerType(finalStatus);
      const ledgerId = `${txDocId}_${ledgerType}`;
      const ledgerAmount = finalStatus === 'reversed' ? -Math.abs(userCashback) : userCashback;
      ledgerEntry = {
        id: ledgerId,
        user_id: record.user_id,
        transaction_id: txDocId,
        amount: ledgerAmount,
        type: ledgerType,
        created_at: nowIso,
      };
      tx.set(db.collection(COLLECTIONS.walletLedger).doc(ledgerId), ledgerEntry);
    }

    return {
      transaction: record,
      ledgerEntry,
      matchedClick: Boolean(record.click_id),
    };
  });

  return result;
}

export async function getUserWalletSummary(userId: string) {
  const db = getAdminDb();
  const [txSnap, claimSnap, clickSnap] = await Promise.all([
    db.collection(COLLECTIONS.transactions).where('user_id', '==', userId).get(),
    db.collection(COLLECTIONS.claims).where('user_id', '==', userId).get(),
    db.collection(COLLECTIONS.clicks).where('user_id', '==', userId).get(),
  ]);

  const transactions = txSnap.docs
    .map((d) => ({ ...(d.data() as TransactionRecord), id: d.id }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const claims = claimSnap.docs
    .map((d) => ({ ...(d.data() as CashbackClaimRecord), id: d.id }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const totals = {
    pending: 0,
    confirmed: 0,
    paid: 0,
    reversed: 0,
  };

  for (const t of transactions) {
    totals[t.status] = Math.round((totals[t.status] + (Number(t.user_cashback) || 0)) * 100) / 100;
  }

  return {
    totals,
    clickCount: clickSnap.size,
    transactions,
    claims,
    minimumPayoutInr: 250,
  };
}

export async function createCashbackClaim(input: {
  userId: string;
  userEmail: string | null;
  storeName: string;
  orderId: string;
  orderDate: string;
  orderAmount: number;
  note: string;
}): Promise<CashbackClaimRecord> {
  const db = getAdminDb();
  const id = `claim_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const record: CashbackClaimRecord = {
    id,
    user_id: input.userId,
    user_email: input.userEmail,
    store_name: input.storeName.trim(),
    order_id: input.orderId.trim(),
    order_date: input.orderDate.trim(),
    order_amount: Math.max(0, Number(input.orderAmount) || 0),
    note: input.note.trim(),
    status: 'open',
    created_at: new Date().toISOString(),
  };
  await db.collection(COLLECTIONS.claims).doc(id).set(record);
  return record;
}

export async function recordFeedbackReport(input: {
  offerId: string;
  userId: string;
  vote: 'worked' | 'expired';
  comment?: string | null;
}): Promise<FeedbackReportRecord> {
  const db = getAdminDb();
  const id = `${input.offerId}_${input.userId}`;
  const record: FeedbackReportRecord = {
    id,
    offer_id: input.offerId,
    user_id: input.userId,
    vote: input.vote,
    comment: input.comment?.trim() || null,
    created_at: new Date().toISOString(),
  };
  await db.collection(COLLECTIONS.feedbackReports).doc(id).set(record);
  return record;
}

export async function getAdminOverview() {
  const db = getAdminDb();
  const [storesSnap, offersSnap, txSnap, syncSnap, claimsSnap, feedbackSnap] = await Promise.all([
    db.collection(COLLECTIONS.stores).get(),
    db.collection(COLLECTIONS.offers).get(),
    db.collection(COLLECTIONS.transactions).orderBy('created_at', 'desc').limit(50).get(),
    db.collection(COLLECTIONS.syncRuns).orderBy('finished_at', 'desc').limit(15).get(),
    db.collection(COLLECTIONS.claims).orderBy('created_at', 'desc').limit(50).get(),
    db.collection(COLLECTIONS.feedbackReports).orderBy('created_at', 'desc').limit(50).get(),
  ]);

  return {
    networks: getNetworkStatuses(),
    stores: storesSnap.docs.map((d) => ({ ...(d.data() as StoreRecord), id: d.id })),
    offers: offersSnap.docs.map((d) => ({ ...(d.data() as OfferRecord), id: d.id })),
    transactions: txSnap.docs.map((d) => ({ ...(d.data() as TransactionRecord), id: d.id })),
    syncRuns: syncSnap.docs.map((d) => ({ ...(d.data() as SyncRunRecord), id: d.id })),
    claims: claimsSnap.docs.map((d) => ({ ...(d.data() as CashbackClaimRecord), id: d.id })),
    feedbackReports: feedbackSnap.docs.map((d) => ({
      ...(d.data() as FeedbackReportRecord),
      id: d.id,
    })),
  };
}
