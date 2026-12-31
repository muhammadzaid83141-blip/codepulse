import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { OFFICIAL_OFFER_URLS, PLATFORM_DIRECTORY, SEED_COUPONS } from '../src/data/coupons';
import {
  OFFICIAL_VERIFIED_OFFERS,
  OFFICIAL_VERIFIED_STORES,
} from '../src/data/official-merchant-offers';
import {
  appendSubIdToUrl,
  computeUserCashback,
  generateSubId,
  mapCuelinksStatus,
  verifyPostbackSecret,
} from '../src/lib/affiliate/postback';
import {
  attachMeta,
  calculateCouponDiscount,
  categoryToSlug,
  computeBestStack,
  getExpiryStatus,
  getProductScope,
  getSuccessRate,
  inferPaymentRequirement,
  isNoBankRequired,
  isNoMinPurchase,
  isProbablyUrl,
  maskCode,
  normalizeDomain,
  slugToCategory,
} from '../src/lib/coupon-utils';
import type { Coupon } from '../src/types/coupon';

describe('zero fake/copied seed codes invariant', () => {
  it('keeps SEED_COUPONS intentionally empty and pure store metadata intact', () => {
    assert.equal(SEED_COUPONS.length, 0, 'SEED_COUPONS must stay empty — no fake or copied codes');
    assert.ok(PLATFORM_DIRECTORY.length >= 30);

    for (const p of PLATFORM_DIRECTORY) {
      assert.ok(
        OFFICIAL_OFFER_URLS[p.domain]?.startsWith('https://'),
        `Missing OFFICIAL_OFFER_URLS entry for ${p.domain}`,
      );
    }
  });

  it('keeps OFFICIAL_VERIFIED_OFFERS strictly source-cited with zero fake cashback or votes', () => {
    assert.ok(OFFICIAL_VERIFIED_STORES.length >= 1);
    assert.ok(OFFICIAL_VERIFIED_OFFERS.length >= 1);
    const ids = new Set<string>();
    const forbidden = /grabon|cashkaro|coupondunia|couponzguru|desidime|paisawapas/i;

    for (const offer of OFFICIAL_VERIFIED_OFFERS) {
      assert.ok(offer.id.startsWith('manual_official_'), `Invalid id prefix: ${offer.id}`);
      assert.ok(!ids.has(offer.id), `Duplicate id: ${offer.id}`);
      ids.add(offer.id);
      assert.equal(offer.source, 'manual');
      assert.equal(offer.verification_status, 'manually_verified');
      assert.equal(offer.cashback_eligible, false);
      assert.equal(offer.cashback_rate, null);
      assert.equal(offer.worked_count, 0);
      assert.equal(offer.expired_count, 0);
      assert.ok(offer.landing_url.startsWith('https://'));
      assert.ok(!forbidden.test(offer.landing_url), `Forbidden source URL: ${offer.landing_url}`);
      assert.match(offer.end_date, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(offer.terms.trim().length > 20);
    }
  });
});

describe('affiliate postback helpers', () => {
  it('verifies postback secrets in constant time and rejects missing/wrong secrets', () => {
    assert.equal(verifyPostbackSecret('test-secret-123', 'test-secret-123'), true);
    assert.equal(verifyPostbackSecret('wrong-secret', 'test-secret-123'), false);
    assert.equal(verifyPostbackSecret('', 'test-secret-123'), false);
    assert.equal(verifyPostbackSecret('test-secret-123', ''), false);
    assert.equal(verifyPostbackSecret(null, undefined), false);
  });

  it('maps Cuelinks statuses strictly to pending/confirmed/paid/reversed', () => {
    assert.equal(mapCuelinksStatus('pending'), 'pending');
    assert.equal(mapCuelinksStatus('validated'), 'confirmed');
    assert.equal(mapCuelinksStatus('payable'), 'confirmed');
    assert.equal(mapCuelinksStatus('paid'), 'paid');
    assert.equal(mapCuelinksStatus('rejected'), 'reversed');
    assert.equal(mapCuelinksStatus('cancelled'), 'reversed');
    assert.equal(mapCuelinksStatus('bogus'), null);
  });

  it('appends sub_id cleanly and computes user cashback share safely', () => {
    const subId = generateSubId('cp');
    assert.ok(subId.startsWith('cp_'));
    const out = appendSubIdToUrl('https://linksredirect.com/?pub_id=123', subId);
    assert.equal(new URL(out).searchParams.get('subid'), subId);

    assert.equal(computeUserCashback(100, '0.5'), 50);
    assert.equal(computeUserCashback(100, '0.6'), 60);
    assert.equal(computeUserCashback(0, '0.5'), 0);
    assert.equal(computeUserCashback(-20, '0.5'), 0);
  });
});

describe('coupon-utils core helpers', () => {
  it('computes success rate safely including zero votes', () => {
    assert.equal(getSuccessRate(0, 0), null);
    assert.equal(getSuccessRate(90, 10), 90);
    assert.equal(getSuccessRate(2, 1), 67);
  });

  it('masks promo codes consistently', () => {
    assert.equal(maskCode('AB'), '••');
    assert.equal(maskCode('SAMPLECODE'), 'SA•••••DE');
  });

  it('maps category slugs round-trip cleanly', () => {
    assert.equal(categoryToSlug('Quick Commerce'), 'quick-commerce');
    assert.equal(categoryToSlug('Tech & SaaS'), 'tech-saas');
    assert.equal(slugToCategory('quick-commerce'), 'Quick Commerce');
    assert.equal(slugToCategory('tech-saas'), 'Tech & SaaS');
    assert.equal(slugToCategory('unknown-cat'), null);
  });

  it('detects URLs and normalizes merchant domains', () => {
    assert.equal(isProbablyUrl('https://www.myntra.com/shoes/nike'), true);
    assert.equal(isProbablyUrl('swiggy food offer'), false);
    assert.equal(normalizeDomain('https://www.myntra.com/sports-shoes/nike/123'), 'myntra.com');
    assert.equal(normalizeDomain('https://store.steampowered.com/app/570'), 'steampowered.com');
    assert.equal(normalizeDomain('https://online.kfc.co.in/menu'), 'online.kfc.co.in');
  });

  it('classifies expiry statuses and scope flags accurately', () => {
    const now = new Date('2026-12-30T12:00:00Z').getTime();
    assert.equal(getExpiryStatus('2026-12-20', now).status, 'expired');
    assert.equal(getExpiryStatus('2026-12-30', now).label, 'Expires today');
    assert.equal(getExpiryStatus('2027-01-05', now).status, 'expiring-soon');
    assert.equal(getExpiryStatus('2027-02-28', now).status, 'active');

    assert.equal(getProductScope({}), 'all_products');
    assert.equal(isNoMinPurchase({ minOrder: 0 }), true);
    assert.equal(isNoBankRequired({ paymentRequirement: null }), true);
  });

  it('calculates discount and stacking on synthetic unit-test fixture objects', () => {
    const fixture: Coupon = {
      id: 'unit-fixture-1',
      platform: 'TestStore',
      domain: 'teststore.example',
      brandInitials: 'TS',
      brandColor: '#10B981',
      category: 'Shopping',
      title: 'Test unit fixture 10% off',
      description: 'Unit test fixture only',
      code: 'UNITTEST',
      discountType: 'percent',
      discountValue: 10,
      maxDiscount: 200,
      minOrder: 500,
      currency: 'INR',
      paymentRequirement: null,
      newUserOnly: false,
      offerKind: 'platform',
      stackable: false,
      workedCount: 0,
      expiredCount: 0,
      lastVerifiedAt: '2026-12-31T00:00:00Z',
      expiryDate: '2027-12-31',
      source: 'verified',
      tags: [],
    };
    assert.equal(calculateCouponDiscount(fixture, 300), 0);
    assert.equal(calculateCouponDiscount(fixture, 1000), 100);
    assert.equal(calculateCouponDiscount(fixture, 5000), 200);

    const stack = computeBestStack([attachMeta(fixture)], 1000, [], true, 'teststore.example', 'TestStore');
    assert.equal(stack.totalSavings, 100);
    assert.equal(stack.finalPayable, 900);
  });

  it('infers paymentRequirement conservatively for Match My Wallet', () => {
    assert.equal(
      inferPaymentRequirement('ICICI Exclusive: 20% Off Sitewide', 'ICICI Bank Credit/Debit/NetBanking users.'),
      'ICICI Credit',
    );
    assert.equal(
      inferPaymentRequirement('20% Off Sitewide (HDFC Offer)', '20% off on fnp.com, min ₹999, max ₹700.'),
      'HDFC Credit',
    );
    assert.equal(
      inferPaymentRequirement('Flat 20% Off with SBI Cards (Min ₹1,199)', 'For SBI Card users.'),
      'SBI Credit',
    );
    assert.equal(
      inferPaymentRequirement('Kotak Exclusive: 18% Off Sitewide', 'Kotak Bank Credit/Debit/NetBanking users.'),
      'Kotak Debit',
    );
    assert.equal(
      inferPaymentRequirement('10% Off up to ₹100 on Movies (Axis Bank Neo & IndianOil Credit Cards)', ''),
      'Axis Credit',
    );
    assert.equal(
      inferPaymentRequirement('Flat 10% Off with HDFC PayZapp Wallet', 'Using HDFC PayZapp wallet.'),
      null,
    );
    assert.equal(
      inferPaymentRequirement('25% Off up to ₹100–₹250 on Movies (Select ICICI Bank Debit Cards)', ''),
      null,
    );
    assert.equal(
      inferPaymentRequirement('Flat 15% Off Sitewide', 'Valid on fnp.com for all users.'),
      null,
    );
    assert.equal(
      inferPaymentRequirement(
        'SBICARD Credit Card EMI: Flat 12% Instant Discount (Up to ₹10,000)',
        'Not valid on Corporate, Paytm, Cashback card and Rupay Credit Card UPI transactions.',
      ),
      'SBI Credit',
    );
    assert.equal(
      inferPaymentRequirement(
        'ICICI Bank Credit Card EMI: Flat 10% Instant Discount (Up to ₹8,000)',
        'Valid on ICICI Bank Credit Card EMI (6M+ tenure, including Amazon Pay ICICI Credit Card).',
      ),
      'ICICI Credit',
    );
    assert.equal(
      inferPaymentRequirement(
        'Paytm UPI Cashback Offer',
        'Valid on Paytm UPI transactions.',
      ),
      'Paytm UPI',
    );
  });
});
