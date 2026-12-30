import { NextRequest } from 'next/server';
import { getPersistenceInfo, ingestCoupons } from '@/lib/coupon-store';
import { jsonWithCors, optionsCorsResponse } from '@/lib/cors';
import { parseRawDealLines } from '@/lib/deal-parser';
import type { CouponCategory, NewCouponPayload } from '@/types/coupon';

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

export function GET() {
  return jsonWithCors({
    ok: true,
    endpoint: '/api/coupons/ingest',
    auth: process.env.CODEPULSE_INGEST_KEY
      ? 'Requires x-ingest-key header matching CODEPULSE_INGEST_KEY'
      : 'Open in local dev (set CODEPULSE_INGEST_KEY in production)',
    persistence: getPersistenceInfo(),
    acceptedFormats: {
      structuredBatch: {
        feedName: 'optional-source-name',
        updateExisting: false,
        items: [
          {
            platform: 'Swiggy',
            domain: 'swiggy.com',
            category: 'Food',
            code: 'FEST200',
            title: 'Flat ₹200 OFF above ₹699',
            minOrder: 699,
            paymentRequirement: 'HDFC Credit',
            expiryDate: '2027-02-28',
            stackable: true,
          },
        ],
      },
      rawTextFeed: {
        feedName: 'telegram-deal-scraper',
        rawText: 'Swiggy: Flat ₹200 OFF above ₹699 with code FEST200 (HDFC Credit)',
      },
    },
  });
}

export async function POST(request: NextRequest) {
  const configuredKey = process.env.CODEPULSE_INGEST_KEY;
  if (configuredKey) {
    const provided = request.headers.get('x-ingest-key');
    if (provided !== configuredKey) {
      return jsonWithCors({ ok: false, error: 'Unauthorized: invalid x-ingest-key header.' }, 401);
    }
  }

  try {
    const body = (await request.json()) as {
      feedName?: string;
      updateExisting?: boolean;
      items?: Array<Partial<NewCouponPayload>>;
      rawText?: string;
    };

    const collected: NewCouponPayload[] = [];
    let unparsedLines: string[] = [];

    if (typeof body.rawText === 'string' && body.rawText.trim()) {
      const { parsed, unparsed } = parseRawDealLines(body.rawText);
      collected.push(...parsed);
      unparsedLines = unparsed;
    }

    if (Array.isArray(body.items)) {
      for (const item of body.items) {
        if (!item.platform?.trim() || !item.code?.trim() || !item.title?.trim()) {
          continue;
        }
        const category =
          item.category && VALID_CATEGORIES.has(item.category) ? item.category : 'Shopping';
        collected.push({
          platform: item.platform.trim(),
          domain: item.domain?.trim(),
          category,
          title: item.title.trim(),
          description: item.description?.trim(),
          code: item.code.trim().toUpperCase(),
          discountType: item.discountType,
          discountValue: item.discountValue,
          maxDiscount: item.maxDiscount,
          minOrder: Number(item.minOrder ?? 0),
          paymentRequirement: item.paymentRequirement ?? null,
          newUserOnly: Boolean(item.newUserOnly),
          offerKind: item.offerKind,
          stackable: Boolean(item.stackable),
          stackingNote: item.stackingNote,
          expiryDate: item.expiryDate || new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10),
        });
      }
    }

    if (collected.length === 0) {
      return jsonWithCors(
        {
          ok: false,
          error: 'No valid coupon items found. Provide `items` array or `rawText` deal lines.',
          unparsedLines,
        },
        400,
      );
    }

    const result = ingestCoupons(collected, {
      feedName: body.feedName?.trim() || 'API Feed',
      updateExisting: Boolean(body.updateExisting),
    });

    return jsonWithCors(
      {
        ok: true,
        summary: {
          received: collected.length,
          added: result.added.length,
          updated: result.updated.length,
          skipped: result.skipped.length,
          unparsed: unparsedLines.length,
        },
        added: result.added,
        updated: result.updated,
        skipped: result.skipped,
        unparsedLines,
      },
      201,
    );
  } catch {
    return jsonWithCors({ ok: false, error: 'Invalid JSON payload.' }, 400);
  }
}
