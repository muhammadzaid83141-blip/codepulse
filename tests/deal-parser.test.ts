import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseRawDealLines } from '../src/lib/deal-parser';

describe('parseRawDealLines deal snippet parser', () => {
  it('parses flat, percent+cap, UPI cashback, and unparsed lines', () => {
    const input = [
      '# header comment should be ignored',
      'Swiggy: Flat ₹200 OFF above ₹699 with code FEST200 (HDFC Credit)',
      'Flipkart: 15% off up to ₹1000 above ₹4000 code FKFEST15 (SBI Credit)',
      'Zepto: Flat ₹75 Cashback above ₹399 with code PHONEPEZEP75 (PhonePe)',
      'Random line without merchant or coupon',
    ].join('\n');

    const { parsed, unparsed } = parseRawDealLines(input);
    assert.equal(parsed.length, 3);
    assert.equal(unparsed.length, 1);

    assert.equal(parsed[0].platform, 'Swiggy');
    assert.equal(parsed[0].code, 'FEST200');
    assert.equal(parsed[0].minOrder, 699);
    assert.equal(parsed[0].discountType, 'flat');
    assert.equal(parsed[0].discountValue, 200);
    assert.equal(parsed[0].paymentRequirement, 'HDFC Credit');

    assert.equal(parsed[1].platform, 'Flipkart');
    assert.equal(parsed[1].code, 'FKFEST15');
    assert.equal(parsed[1].discountType, 'percent');
    assert.equal(parsed[1].discountValue, 15);
    assert.equal(parsed[1].maxDiscount, 1000);
    assert.equal(parsed[1].paymentRequirement, 'SBI Credit');

    assert.equal(parsed[2].platform, 'Zepto');
    assert.equal(parsed[2].offerKind, 'cashback');
    assert.equal(parsed[2].paymentRequirement, 'PhonePe');
  });
});
