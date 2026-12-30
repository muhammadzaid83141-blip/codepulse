import { NextRequest } from 'next/server';
import { createCoupon, listCoupons } from '@/lib/coupon-store';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';
import type { CouponCategory, NewCouponPayload, PaymentInstrumentId } from '@/types/coupon';

const VALID_CATEGORIES = new Set<CouponCategory>([
  'Shopping',
  'Food',
  'Quick Commerce',
  'Travel',
  'Fashion',
  'Tech & SaaS',
  'Entertainment',
  'Gaming',
]);

export function OPTIONS() {
  return optionsCorsResponse();
}

export function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const domain = searchParams.get('domain') ?? undefined;
  const category = searchParams.get('category') ?? undefined;
  const search = searchParams.get('search') ?? undefined;

  const coupons = listCoupons({ domain, category, search });

  return jsonWithCors({
    ok: true,
    count: coupons.length,
    filters: { domain: domain ?? null, category: category ?? null, search: search ?? null },
    coupons,
    fetchedAt: new Date().toISOString(),
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Partial<NewCouponPayload>;

    if (!body.platform?.trim()) {
      return jsonWithCors({ ok: false, error: 'Platform name is required.' }, 400);
    }
    if (!body.code?.trim() || body.code.trim().length < 3) {
      return jsonWithCors({ ok: false, error: 'Promo code must be at least 3 characters.' }, 400);
    }
    if (!body.title?.trim()) {
      return jsonWithCors({ ok: false, error: 'Discount headline is required.' }, 400);
    }
    if (!body.category || !VALID_CATEGORIES.has(body.category)) {
      return jsonWithCors({ ok: false, error: 'Please select a valid category.' }, 400);
    }
    if (!body.expiryDate?.trim()) {
      return jsonWithCors({ ok: false, error: 'Expiry date is required.' }, 400);
    }

    const coupon = createCoupon({
      platform: body.platform,
      domain: body.domain,
      category: body.category,
      title: body.title,
      description: body.description,
      code: body.code,
      discountType: body.discountType,
      discountValue: body.discountValue,
      maxDiscount: body.maxDiscount,
      minOrder: Number(body.minOrder ?? 0),
      paymentRequirement: (body.paymentRequirement || null) as PaymentInstrumentId | null,
      newUserOnly: Boolean(body.newUserOnly),
      offerKind: body.offerKind,
      stackable: Boolean(body.stackable),
      stackingNote: body.stackingNote,
      expiryDate: body.expiryDate,
    });

    return jsonWithCors({ ok: true, coupon }, 201);
  } catch {
    return jsonWithCors({ ok: false, error: 'Invalid JSON payload.' }, 400);
  }
}
