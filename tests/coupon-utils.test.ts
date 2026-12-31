import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { OFFICIAL_OFFER_URLS, PLATFORM_DIRECTORY, SEED_COUPONS } from '../src/data/coupons';
import {
  attachMeta,
  calculateCouponDiscount,
  computeBestStack,
  getExpiryStatus,
  getProductScope,
  getSuccessRate,
  isNoBankRequired,
  isNoMinPurchase,
  isProbablyUrl,
  maskCode,
  normalizeDomain,
} from '../src/lib/coupon-utils';

describe('real seed data integrity', () => {
  it('contains only real sourced offers with zero fabricated vote counts', () => {
    assert.ok(SEED_COUPONS.length >= 120, `Expected >= 120 real offers, got ${SEED_COUPONS.length}`);
    const seenIds = new Set<string>();
    const coveredDomains = new Set<string>();

    for (const c of SEED_COUPONS) {
      assert.ok(c.id.startsWith('real-'), `Unexpected non-real seed id: ${c.id}`);
      assert.ok(!seenIds.has(c.id), `Duplicate coupon id: ${c.id}`);
      seenIds.add(c.id);
      coveredDomains.add(c.domain);
      assert.equal(c.workedCount, 0, `${c.id} must not have pre-seeded workedCount`);
      assert.equal(c.expiredCount, 0, `${c.id} must not have pre-seeded expiredCount`);
      assert.ok(c.sourceUrl && c.sourceUrl.startsWith('https://'), `${c.id} missing https:// sourceUrl`);
      assert.ok(c.sourceLabel && c.sourceLabel.length > 0, `${c.id} missing sourceLabel`);
    }

    assert.equal(seenIds.has('real-bb-hsbc'), false, 'Removed stale real-bb-hsbc must stay deleted');
    assert.equal(seenIds.has('real-bm-kotak-auto'), false, 'Replaced real-bm-kotak-auto must stay deleted');

    for (const p of PLATFORM_DIRECTORY) {
      assert.ok(
        OFFICIAL_OFFER_URLS[p.domain]?.startsWith('https://'),
        `Missing OFFICIAL_OFFER_URLS entry for ${p.domain}`,
      );
      assert.ok(
        coveredDomains.has(p.domain),
        `Platform ${p.domain} has 0 real offers in SEED_COUPONS`,
      );
    }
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
    assert.equal(maskCode('SWIGGYIT'), 'SW••••IT');
    assert.equal(maskCode('MYNTRA400'), 'MY•••••00');
  });

  it('detects URLs and normalizes merchant domains', () => {
    assert.equal(isProbablyUrl('https://www.myntra.com/shoes/nike'), true);
    assert.equal(isProbablyUrl('swiggy.com/checkout'), true);
    assert.equal(isProbablyUrl('swiggy food offer'), false);
    assert.equal(normalizeDomain('https://www.myntra.com/sports-shoes/nike/123'), 'myntra.com');
    assert.equal(normalizeDomain('https://store.steampowered.com/app/570'), 'steampowered.com');
    assert.equal(normalizeDomain('https://m.uber.com/looking'), 'uber.com');
    assert.equal(normalizeDomain('https://www.bigbasket.com/basket/'), 'bigbasket.com');
    assert.equal(normalizeDomain('https://www.district.in/dining/bengaluru'), 'district.in');
    assert.equal(normalizeDomain('https://online.kfc.co.in/menu'), 'online.kfc.co.in');
    assert.equal(normalizeDomain('https://www.firstcry.com/toys'), 'firstcry.com');
    assert.equal(normalizeDomain('https://pharmeasy.in/diagnostics'), 'pharmeasy.in');
    assert.equal(normalizeDomain('https://www.redbus.in/bus-tickets'), 'redbus.in');
    assert.equal(normalizeDomain('https://www.ixigo.com/flights'), 'ixigo.com');
  });

  it('classifies expiry statuses accurately', () => {
    const now = new Date('2026-12-30T12:00:00Z').getTime();
    assert.equal(getExpiryStatus('2026-12-20', now).status, 'expired');
    assert.equal(getExpiryStatus('2026-12-30', now).label, 'Expires today');
    assert.equal(getExpiryStatus('2027-01-05', now).status, 'expiring-soon');
    assert.equal(getExpiryStatus('2027-02-28', now).status, 'active');
  });

  it('classifies product scope, no-min-purchase, and no-bank-required flags', () => {
    assert.equal(getProductScope({}), 'all_products');
    assert.equal(getProductScope({ productScope: 'all_products' }), 'all_products');
    assert.equal(
      getProductScope({ productScope: 'specific_product', applicableProduct: 'Bus Tickets' }),
      'specific_product',
    );
    assert.equal(getProductScope({ applicableProduct: 'Core Pizzas' }), 'specific_product');

    assert.equal(isNoMinPurchase({ minOrder: 0 }), true);
    assert.equal(isNoMinPurchase({ minOrder: 499 }), false);
    assert.equal(isNoBankRequired({ paymentRequirement: null }), true);
    assert.equal(isNoBankRequired({ paymentRequirement: 'HDFC Credit' }), false);

    assert.ok(SEED_COUPONS.filter((c) => isNoMinPurchase(c)).length >= 20);
    assert.ok(SEED_COUPONS.filter((c) => isNoBankRequired(c)).length >= 40);
    assert.ok(
      SEED_COUPONS.filter((c) => getProductScope(c) === 'specific_product').length >= 15,
    );
    assert.ok(
      SEED_COUPONS.filter((c) => getProductScope(c) === 'all_products').length >= 15,
    );
  });

  it('calculates flat, percent, capped, and ineligible discounts on real coupons', () => {
    const myntra400 = SEED_COUPONS.find((c) => c.id === 'real-my-myntra400')!;
    const swiggyAmex = SEED_COUPONS.find((c) => c.id === 'real-sw-amex150')!;
    const swiggyIt = SEED_COUPONS.find((c) => c.id === 'real-sw-swiggyit')!;

    assert.equal(calculateCouponDiscount(myntra400, 1000), 0);
    assert.equal(calculateCouponDiscount(myntra400, 2499), 400);
    assert.equal(calculateCouponDiscount(swiggyAmex, 600), 150);
    assert.equal(calculateCouponDiscount(swiggyIt, 500), 100);
  });
});

describe('computeBestStack Stacking Engine', () => {
  it('picks best eligible real Myntra coupon on ₹3,499', () => {
    const myntra = SEED_COUPONS.filter((c) => c.domain === 'myntra.com').map(attachMeta);
    const result = computeBestStack(
      myntra,
      3499,
      ['HDFC Credit', 'PhonePe', 'Google Pay'],
      true,
      'myntra.com',
      'Myntra',
    );

    assert.ok(result.appliedOffers.length >= 1);
    assert.ok(result.totalSavings >= 500);
    assert.equal(result.finalPayable, 3499 - result.totalSavings);
  });

  it('filters out Axis bank offers when Axis Credit is not in wallet', () => {
    const swiggy = SEED_COUPONS.filter((c) => c.id === 'real-sw-amex150').map(attachMeta);
    const result = computeBestStack(swiggy, 800, ['PhonePe'], true, 'swiggy.com', 'Swiggy');

    assert.equal(result.appliedOffers.length, 0);
    assert.equal(result.totalSavings, 0);
    assert.equal(result.finalPayable, 800);
  });

  it('applies no-min-purchase real Zomato offer on small ₹120 cart', () => {
    const zomato = SEED_COUPONS.filter((c) => c.domain === 'zomato.com').map(attachMeta);
    const result = computeBestStack(zomato, 120, [], true, 'zomato.com', 'Zomato');

    assert.ok(result.appliedOffers.length >= 1);
    assert.ok(result.totalSavings > 0);
    assert.ok(result.finalPayable < 120);
  });

  it('handles zero cart value cleanly', () => {
    const swiggy = SEED_COUPONS.filter((c) => c.domain === 'swiggy.com').map(attachMeta);
    const result = computeBestStack(swiggy, 0, ['HDFC Credit'], true, 'swiggy.com', 'Swiggy');

    assert.equal(result.totalSavings, 0);
    assert.equal(result.appliedOffers.length, 0);
  });
});
