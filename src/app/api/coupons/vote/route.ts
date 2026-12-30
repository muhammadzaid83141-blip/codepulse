import { NextRequest } from 'next/server';
import { voteOnCoupon } from '@/lib/coupon-store';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';
import type { VoteType } from '@/types/coupon';

export function OPTIONS() {
  return optionsCorsResponse();
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { id?: string; vote?: VoteType };
    const { id, vote } = body;

    if (!id || typeof id !== 'string') {
      return jsonWithCors({ ok: false, error: 'Coupon id is required.' }, 400);
    }
    if (vote !== 'worked' && vote !== 'expired') {
      return jsonWithCors({ ok: false, error: 'Vote must be "worked" or "expired".' }, 400);
    }

    const updated = voteOnCoupon(id, vote);
    if (!updated) {
      return jsonWithCors({ ok: false, error: 'Coupon not found.' }, 404);
    }

    return jsonWithCors({
      ok: true,
      coupon: updated,
      successRate: updated.successRate,
    });
  } catch {
    return jsonWithCors({ ok: false, error: 'Invalid JSON payload.' }, 400);
  }
}
