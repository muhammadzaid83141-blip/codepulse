import { NextRequest } from 'next/server';
import { isAuthorizedAdmin } from '@/lib/admin-auth';
import { upsertStore } from '@/lib/affiliate/sync';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';
import type { AffiliateNetwork } from '@/types/affiliate';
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

export async function POST(request: NextRequest) {
  const auth = await isAuthorizedAdmin(request);
  if (!auth.ok) {
    return jsonWithCors({ ok: false, error: 'Admin access required.' }, 403);
  }

  try {
    const body = (await request.json()) as {
      name?: string;
      slug?: string;
      website_url?: string;
      logo_url?: string | null;
      category?: CouponCategory;
      network?: AffiliateNetwork | null;
      campaign_id?: string | null;
      cashback_rate?: number | null;
      cashback_note?: string | null;
      status?: 'active' | 'inactive';
    };

    if (!body.name?.trim() || !body.website_url?.trim()) {
      return jsonWithCors({ ok: false, error: 'Store name and website_url are required.' }, 400);
    }

    const category =
      body.category && VALID_CATEGORIES.has(body.category) ? body.category : 'Shopping';

    const store = await upsertStore({
      name: body.name,
      slug: body.slug,
      website_url: body.website_url,
      logo_url: body.logo_url,
      category,
      network: body.network ?? null,
      campaign_id: body.campaign_id,
      cashback_rate:
        body.cashback_rate !== undefined && body.cashback_rate !== null && body.cashback_rate !== ('' as unknown as number)
          ? Number(body.cashback_rate)
          : null,
      cashback_note: body.cashback_note,
      status: body.status === 'inactive' ? 'inactive' : 'active',
    });

    return jsonWithCors({ ok: true, store }, 201);
  } catch (err) {
    console.error('POST /api/admin/stores failed:', err);
    return jsonWithCors({ ok: false, error: 'Failed to save store.' }, 500);
  }
}
