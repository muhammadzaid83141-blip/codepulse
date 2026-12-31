import crypto from 'node:crypto';
import type { CashbackStatus } from '../../types/affiliate';

/**
 * Constant-time verification of the affiliate postback shared secret.
 * Never allows empty/missing configured secrets.
 */
export function verifyPostbackSecret(
  providedSecret: string | null | undefined,
  configuredSecret: string | null | undefined,
): boolean {
  const provided = String(providedSecret ?? '').trim();
  const configured = String(configuredSecret ?? '').trim();
  if (!provided || !configured) return false;

  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(configured, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Strict Cuelinks status mapping:
 *   pending            -> pending
 *   validated/payable  -> confirmed
 *   paid               -> paid
 *   rejected/cancelled -> reversed
 */
export function mapCuelinksStatus(rawStatus: string | null | undefined): CashbackStatus | null {
  const s = String(rawStatus ?? '').trim().toLowerCase();
  if (!s) return null;
  if (s === 'pending' || s === 'open' || s === 'unverified') return 'pending';
  if (s === 'validated' || s === 'payable' || s === 'approved' || s === 'confirmed') {
    return 'confirmed';
  }
  if (s === 'paid' || s === 'settled') return 'paid';
  if (s === 'rejected' || s === 'cancelled' || s === 'canceled' || s === 'declined' || s === 'reversed') {
    return 'reversed';
  }
  return null;
}

/**
 * Appends unique click sub_id to a merchant or affiliate network tracking URL.
 */
export function appendSubIdToUrl(rawUrl: string, subId: string): string {
  const target = new URL(rawUrl);
  target.searchParams.set('subid', subId);
  return target.toString();
}

/**
 * Computes user cashback share from reported affiliate commission.
 * Uses CASHBACK_SHARE_RATIO env var (0..1, defaults to 0.5) rounded to 2 decimals.
 */
export function computeUserCashback(commission: number, shareRatioEnv?: string): number {
  const rawCommission = Number(commission);
  if (!Number.isFinite(rawCommission) || rawCommission <= 0) return 0;
  const parsedRatio = shareRatioEnv !== undefined && shareRatioEnv !== '' ? Number(shareRatioEnv) : 0.5;
  const ratio = Number.isFinite(parsedRatio) ? Math.min(1, Math.max(0, parsedRatio)) : 0.5;
  return Math.round(rawCommission * ratio * 100) / 100;
}

export function generateSubId(prefix = 'cp'): string {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(5).toString('hex')}`;
}
