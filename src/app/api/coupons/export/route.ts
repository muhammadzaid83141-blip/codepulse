import { NextRequest, NextResponse } from 'next/server';
import { isAuthorizedAdmin } from '@/lib/admin-auth';
import { listCoupons } from '@/lib/coupon-store';
import { CORS_HEADERS, jsonWithCors, optionsCorsResponse } from '@/lib/cors';

function csvCell(value: unknown): string {
  const str = String(value ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

export function OPTIONS() {
  return optionsCorsResponse();
}

export async function GET(request: NextRequest) {
  if (!(await isAuthorizedAdmin(request)).ok) {
    return jsonWithCors({ ok: false, error: 'Admin access required.' }, 403);
  }

  const format = (request.nextUrl.searchParams.get('format') || 'json').toLowerCase();
  const coupons = await listCoupons();
  const dateStamp = new Date().toISOString().slice(0, 10);

  if (format === 'csv') {
    const headers = [
      'id',
      'platform',
      'domain',
      'category',
      'code',
      'title',
      'discountType',
      'discountValue',
      'maxDiscount',
      'minOrder',
      'paymentRequirement',
      'newUserOnly',
      'offerKind',
      'stackable',
      'workedCount',
      'expiredCount',
      'successRate',
      'expiryDate',
      'source',
      'lastVerifiedAt',
    ];
    const rows = [
      headers.join(','),
      ...coupons.map((c) =>
        [
          c.id,
          c.platform,
          c.domain,
          c.category,
          c.code,
          c.title,
          c.discountType,
          c.discountValue,
          c.maxDiscount ?? '',
          c.minOrder,
          c.paymentRequirement ?? '',
          c.newUserOnly,
          c.offerKind,
          c.stackable,
          c.workedCount,
          c.expiredCount,
          c.successRate ?? '',
          c.expiryDate,
          c.source,
          c.lastVerifiedAt,
        ]
          .map(csvCell)
          .join(','),
      ),
    ];

    return new NextResponse(rows.join('\n'), {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="codepulse-coupons-${dateStamp}.csv"`,
      },
    });
  }

  return new NextResponse(JSON.stringify({ exportedAt: new Date().toISOString(), count: coupons.length, coupons }, null, 2), {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="codepulse-coupons-${dateStamp}.json"`,
    },
  });
}
