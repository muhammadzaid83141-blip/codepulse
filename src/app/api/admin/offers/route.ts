import { NextRequest } from 'next/server';
import { isAuthorizedAdmin } from '@/lib/admin-auth';
import { createManualOffer } from '@/lib/affiliate/sync';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';
import type { OfferType } from '@/types/affiliate';
import type { CouponCategory } from '@/types/coupon';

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

/**
 * Manual admin offer creation — strictly requires source + expiry (end_date) + terms.
 * Marks verification_status = 'manually_verified'.
 */
export async function POST(request: NextRequest) {
  const auth = await isAuthorizedAdmin(request);
  if (!auth.ok) {
    return jsonWithCors({ ok: false, error: 'Admin access required.' }, 403);
  }

  try {
    const body = (await request.json()) as {
      store_name?: string;
      store_domain?: string;
      category?: CouponCategory;
      title?: string;
      description?: string;
      code?: string | null;
      offer_type?: OfferType;
      tracking_url?: string | null;
      landing_url?: string;
      discount_type?: 'flat' | 'percent' | null;
      discount_value?: number | null;
      max_discount?: number | null;
      min_order?: number | null;
      start_date?: string | null;
      end_date?: string;
      terms?: string;
      source_label?: string;
      source_url?: string;
      cashback_eligible?: boolean;
      cashback_rate?: number | null;
    };

    if (!body.store_name?.trim() || !body.store_domain?.trim()) {
      return jsonWithCors({ ok: false, error: 'Store name and domain are required.' }, 400);
    }
    if (!body.title?.trim()) {
      return jsonWithCors({ ok: false, error: 'Offer title is required.' }, 400);
    }
    if (!body.source_label?.trim()) {
      return jsonWithCors(
        { ok: false, error: 'Source is required for every manually verified offer.' },
        400,
      );
    }
    if (!body.end_date?.trim()) {
      return jsonWithCors(
        { ok: false, error: 'Expiry date (end_date) is required for every offer.' },
        400,
      );
    }
    if (!body.terms?.trim()) {
      return jsonWithCors(
        { ok: false, error: 'Terms are required for every manually verified offer.' },
        400,
      );
    }

    const category =
      body.category && VALID_CATEGORIES.has(body.category) ? body.category : 'Shopping';

    const offer = await createManualOffer({
      store_name: body.store_name,
      store_domain: body.store_domain,
      category,
      title: body.title,
      description: body.description,
      code: body.code || null,
      offer_type: body.offer_type === 'coupon' ? 'coupon' : 'deal',
      tracking_url: body.tracking_url || null,
      landing_url: body.landing_url,
      discount_type: body.discount_type ?? null,
      discount_value: body.discount_value ?? null,
      max_discount: body.max_discount ?? null,
      min_order:
        body.min_order !== undefined && body.min_order !== null ? Number(body.min_order) : null,
      start_date: body.start_date || null,
      end_date: body.end_date,
      terms: body.terms,
      source_label: body.source_label,
      source_url: body.source_url,
      cashback_eligible: Boolean(body.cashback_eligible),
      cashback_rate:
        body.cashback_rate !== undefined && body.cashback_rate !== null
          ? Number(body.cashback_rate)
          : null,
      owner_id: auth.uid || 'admin',
    });

    return jsonWithCors({ ok: true, offer }, 201);
  } catch (err) {
    console.error('POST /api/admin/offers failed:', err);
    return jsonWithCors({ ok: false, error: 'Failed to create manual offer.' }, 500);
  }
}
