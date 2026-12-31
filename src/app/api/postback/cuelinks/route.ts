import { NextRequest } from 'next/server';
import { verifyPostbackSecret, mapCuelinksStatus } from '@/lib/affiliate/postback';
import { processAffiliatePostback } from '@/lib/affiliate/sync';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';

export function OPTIONS() {
  return optionsCorsResponse();
}

/**
 * Affiliate postback/webhook endpoint for Cuelinks.
 * Verifies shared secret from CUELINKS_POSTBACK_SECRET using constant-time compare.
 * Accepts JSON or form-encoded bodies, plus secret via header or query string.
 */
export async function POST(request: NextRequest) {
  const configuredSecret = process.env.CUELINKS_POSTBACK_SECRET;
  if (!configuredSecret?.trim()) {
    return jsonWithCors(
      {
        ok: false,
        error: 'CUELINKS_POSTBACK_SECRET is not configured on the server.',
      },
      503,
    );
  }

  const providedSecret =
    request.headers.get('x-postback-secret') ||
    request.headers.get('x-webhook-secret') ||
    request.nextUrl.searchParams.get('secret') ||
    '';

  if (!verifyPostbackSecret(providedSecret, configuredSecret)) {
    return jsonWithCors({ ok: false, error: 'Invalid postback secret.' }, 401);
  }

  try {
    const contentType = request.headers.get('content-type') || '';
    let payload: Record<string, unknown> = {};

    if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      for (const [k, v] of form.entries()) {
        payload[k] = typeof v === 'string' ? v : v.name;
      }
    } else {
      payload = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    }

    const networkTransactionId = String(
      payload.transaction_id ??
        payload.network_transaction_id ??
        request.nextUrl.searchParams.get('transaction_id') ??
        '',
    ).trim();

    const subId = String(
      payload.sub_id ??
        payload.subid ??
        payload.sub_id1 ??
        request.nextUrl.searchParams.get('sub_id') ??
        request.nextUrl.searchParams.get('subid') ??
        '',
    ).trim();

    const saleAmount = Number(
      payload.sale_amount ??
        payload.order_amount ??
        request.nextUrl.searchParams.get('sale_amount') ??
        0,
    );
    const commission = Number(
      payload.commission ??
        payload.payout ??
        request.nextUrl.searchParams.get('commission') ??
        0,
    );
    const rawStatus = String(
      payload.status ?? request.nextUrl.searchParams.get('status') ?? '',
    ).trim();
    const storeName = String(
      payload.store_name ?? payload.campaign_name ?? request.nextUrl.searchParams.get('store_name') ?? '',
    ).trim();

    if (!networkTransactionId) {
      return jsonWithCors({ ok: false, error: 'transaction_id is required.' }, 400);
    }
    if (!mapCuelinksStatus(rawStatus)) {
      return jsonWithCors(
        {
          ok: false,
          error: `Unsupported status "${rawStatus}". Expected pending, validated, payable, paid, or rejected.`,
        },
        400,
      );
    }

    const result = await processAffiliatePostback({
      network: 'cuelinks',
      networkTransactionId,
      subId,
      saleAmount: Number.isFinite(saleAmount) ? saleAmount : 0,
      commission: Number.isFinite(commission) ? commission : 0,
      rawStatus,
      storeName: storeName || null,
    });

    return jsonWithCors({
      ok: true,
      matchedClick: result.matchedClick,
      transaction: result.transaction,
      ledgerEntry: result.ledgerEntry,
    });
  } catch (err) {
    console.error('POST /api/postback/cuelinks failed:', err);
    return jsonWithCors({ ok: false, error: 'Failed to process postback payload.' }, 500);
  }
}
