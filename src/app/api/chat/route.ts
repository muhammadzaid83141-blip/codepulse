import { NextRequest } from 'next/server';
import { generateChatReply } from '@/lib/chat-engine';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';
import { listCoupons } from '@/lib/coupon-store';

export function OPTIONS() {
  return optionsCorsResponse();
}

/**
 * Grounded Deal Assistant endpoint.
 * Answers questions strictly from live Firestore `offers` + official store metadata.
 * Zero hallucinated/fake codes, no external LLM key required.
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      message?: string;
      walletIds?: unknown;
    };

    const message = typeof body.message === 'string' ? body.message.slice(0, 300) : '';
    const walletIds = Array.isArray(body.walletIds)
      ? body.walletIds.filter((id): id is string => typeof id === 'string').slice(0, 20)
      : [];

    const liveOffers = await listCoupons();
    const response = generateChatReply(message, liveOffers, walletIds);

    return jsonWithCors({ ok: true, ...response }, 200);
  } catch (err) {
    console.error('POST /api/chat failed:', err);
    return jsonWithCors({ ok: false, error: 'Assistant is temporarily unavailable.' }, 500);
  }
}
