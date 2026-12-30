import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SEED_COUPONS } from '../src/data/coupons';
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
      getProductScope({ productScope: 'specific_product', applicableProduct: 'TWS Earbuds' }),
      'specific_product',
    );
    assert.equal(getProductScope({ applicableProduct: 'Branded Sneakers' }), 'specific_product');

    assert.equal(isNoMinPurchase({ minOrder: 0 }), true);
    assert.equal(isNoMinPurchase({ minOrder: 499 }), false);
    assert.equal(isNoBankRequired({ paymentRequirement: null }), true);
    assert.equal(isNoBankRequired({ paymentRequirement: 'HDFC Credit' }), false);

    const noMinCount = SEED_COUPONS.filter((c) => isNoMinPurchase(c)).length;
    const noMinNoBankCount = SEED_COUPONS.filter(
      (c) => isNoMinPurchase(c) && isNoBankRequired(c),
    ).length;
    const specificCount = SEED_COUPONS.filter(
      (c) => getProductScope(c) === 'specific_product' && Boolean(c.applicableProduct?.trim()),
    ).length;
    const allProdCount = SEED_COUPONS.filter(
      (c) => getProductScope(c) === 'all_products',
    ).length;

    assert.ok(noMinCount >= 25, `Expected >= 25 no-min coupons, got ${noMinCount}`);
    assert.ok(noMinNoBankCount >= 25, `Expected >= 25 no-min+no-bank coupons, got ${noMinNoBankCount}`);
    assert.ok(specificCount >= 15, `Expected >= 15 specific-product coupons, got ${specificCount}`);
    assert.ok(allProdCount >= 15, `Expected >= 15 all-products coupons, got ${allProdCount}`);
  });

  it('calculates flat, percent, capped, and ineligible discounts', () => {
    const myntraPlatform = SEED_COUPONS.find((c) => c.id === 'my-style-400')!;
    const myntraBank = SEED_COUPONS.find((c) => c.id === 'my-hdfc-10')!;
    const amazonBank = SEED_COUPONS.find((c) => c.id === 'az-hdfc-10')!;

    assert.equal(calculateCouponDiscount(myntraPlatform, 1000), 0);
    assert.equal(calculateCouponDiscount(myntraPlatform, 3499), 400);
    assert.equal(calculateCouponDiscount(myntraBank, 3099), 310);
    assert.equal(calculateCouponDiscount(amazonBank, 50000), 1500);
  });
});

describe('computeBestStack Stacking Engine', () => {
  it('stacks Myntra platform code + HDFC Credit offer accurately on ₹3,499', () => {
    const myntra = SEED_COUPONS.filter(
      (c) => c.domain === 'myntra.com' && c.id !== 'my-mega-80' && c.id !== 'my-prod-sneakers',
    ).map(attachMeta);
    const result = computeBestStack(
      myntra,
      3499,
      ['HDFC Credit', 'PhonePe', 'Google Pay'],
      true,
      'myntra.com',
      'Myntra',
    );

    assert.equal(result.appliedOffers.length, 2);
    assert.equal(result.totalSavings, 710);
    assert.equal(result.finalPayable, 2789);
    assert.deepEqual(
      result.appliedOffers.map((o) => o.coupon.code),
      ['MYNTRA400', 'HDFCSTYLE10'],
    );
  });

  it('picks 80% OFF mega offer when it beats a stacked pair on ₹3,499', () => {
    const myntra = SEED_COUPONS.filter((c) => c.domain === 'myntra.com').map(attachMeta);
    const result = computeBestStack(
      myntra,
      3499,
      ['HDFC Credit', 'PhonePe', 'Google Pay'],
      true,
      'myntra.com',
      'Myntra',
    );

    assert.equal(result.appliedOffers.length, 1);
    assert.equal(result.appliedOffers[0].coupon.code, 'MYNMEGA80');
    assert.equal(result.totalSavings, 2500);
    assert.equal(result.finalPayable, 999);
  });

  it('filters out bank offers not present in the user wallet', () => {
    const myntra = SEED_COUPONS.filter(
      (c) => c.domain === 'myntra.com' && c.id !== 'my-mega-80' && c.id !== 'my-prod-sneakers',
    ).map(attachMeta);
    const result = computeBestStack(myntra, 3499, ['PhonePe'], true, 'myntra.com', 'Myntra');

    assert.equal(result.appliedOffers.length, 1);
    assert.equal(result.appliedOffers[0].coupon.code, 'MYNTRA400');
    assert.equal(result.finalPayable, 3099);
  });

  it('applies no-min-purchase offers even on small ₹120 Swiggy carts', () => {
    const swiggy = SEED_COUPONS.filter((c) => c.domain === 'swiggy.com').map(attachMeta);
    const result = computeBestStack(swiggy, 120, [], true, 'swiggy.com', 'Swiggy');

    assert.ok(result.appliedOffers.length >= 1);
    assert.ok(result.totalSavings >= 60);
    assert.ok(result.finalPayable <= 60);
  });

  it('handles zero cart value cleanly', () => {
    const swiggy = SEED_COUPONS.filter((c) => c.domain === 'swiggy.com').map(attachMeta);
    const result = computeBestStack(swiggy, 0, ['HDFC Credit'], true, 'swiggy.com', 'Swiggy');

    assert.equal(result.totalSavings, 0);
    assert.equal(result.appliedOffers.length, 0);
  });
});
