import { NextRequest } from 'next/server';
import { createCoupon, listCoupons } from '@/lib/coupon-store';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';
import { verifyRequestUser } from '@/lib/firebase-admin';
import type { CouponCategory, NewCouponPayload, PaymentInstrumentId, ProductScope } from '@/types/coupon';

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

const VALID_SCOPES = new Set<ProductScope>(['all_products', 'specific_product']);

export function OPTIONS() {
  return optionsCorsResponse();
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const domain = searchParams.get('domain') ?? undefined;
    const category = searchParams.get('category') ?? undefined;
    const search = searchParams.get('search') ?? undefined;
    const rawScope = searchParams.get('scope');
    const scope =
      rawScope && VALID_SCOPES.has(rawScope as ProductScope)
        ? (rawScope as ProductScope)
        : undefined;
    const noMin = searchParams.get('noMin') === 'true' || searchParams.get('noMin') === '1';
    const noBank = searchParams.get('noBank') === 'true' || searchParams.get('noBank') === '1';

    const coupons = await listCoupons({
      domain,
      category,
      search,
      scope,
      noMin: noMin || undefined,
      noBank: noBank || undefined,
    });

    return jsonWithCors({
      ok: true,
      count: coupons.length,
      filters: {
        domain: domain ?? null,
        category: category ?? null,
        search: search ?? null,
        scope: scope ?? null,
        noMin: noMin || false,
        noBank: noBank || false,
      },
      coupons,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('GET /api/coupons failed:', err);
    return jsonWithCors({ ok: false, error: 'Failed to load coupons from database.' }, 500);
  }
}

export async function POST(request: NextRequest) {
  const user = await verifyRequestUser(request);
  if (!user) {
    return jsonWithCors(
      { ok: false, error: 'Sign in with Google to submit a community promo code.' },
      401,
    );
  }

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
    if (!body.sourceLabel?.trim()) {
      return jsonWithCors(
        { ok: false, error: 'Source (e.g. Official Merchant Page or email offer) is required.' },
        400,
      );
    }
    const termsText = (body.terms || body.description || '').trim();
    if (!termsText) {
      return jsonWithCors(
        { ok: false, error: 'Terms & conditions are required for every offer.' },
        400,
      );
    }

    const productScope: ProductScope =
      body.productScope === 'specific_product' ? 'specific_product' : 'all_products';
    const applicableProduct =
      productScope === 'specific_product' ? body.applicableProduct?.trim() : undefined;
    if (productScope === 'specific_product' && !applicableProduct) {
      return jsonWithCors(
        { ok: false, error: 'Please specify which product or category this code applies to.' },
        400,
      );
    }

    const coupon = await createCoupon(
      {
        platform: body.platform,
        domain: body.domain,
        category: body.category,
        title: body.title,
        description: termsText,
        terms: termsText,
        sourceLabel: body.sourceLabel.trim(),
        sourceUrl: body.sourceUrl?.trim() || undefined,
        code: body.code,
        discountType: body.discountType,
        discountValue: body.discountValue,
        maxDiscount: body.maxDiscount,
        minOrder: Number(body.minOrder ?? 0),
        paymentRequirement: (body.paymentRequirement || null) as PaymentInstrumentId | null,
        newUserOnly: Boolean(body.newUserOnly),
        offerKind: body.offerKind,
        productScope,
        applicableProduct,
        stackable: Boolean(body.stackable),
        stackingNote: body.stackingNote,
        expiryDate: body.expiryDate,
      },
      user.uid,
    );

    return jsonWithCors({ ok: true, coupon }, 201);
  } catch (err) {
    console.error('POST /api/coupons failed:', err);
    return jsonWithCors({ ok: false, error: 'Invalid JSON payload or database write failed.' }, 400);
  }
}
