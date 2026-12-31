import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { OFFICIAL_VERIFIED_OFFERS } from '../src/data/official-merchant-offers';
import { generateChatReply } from '../src/lib/chat-engine';
import { attachMeta } from '../src/lib/coupon-utils';
import type { CouponWithMeta } from '../src/types/coupon';

const SAMPLE_LIVE_OFFERS: CouponWithMeta[] = OFFICIAL_VERIFIED_OFFERS.map((o) =>
  attachMeta({
    id: o.id,
    platform: o.store_name,
    domain: o.store_domain,
    brandInitials: o.store_name.slice(0, 2).toUpperCase(),
    brandColor: '#10B981',
    category: o.category,
    title: o.title,
    description: o.description,
    code: o.code ?? 'NO-CODE',
    discountType: o.discount_type ?? 'flat',
    discountValue: o.discount_value ?? 0,
    maxDiscount: o.max_discount,
    minOrder: o.min_order ?? 0,
    currency: 'INR',
    paymentRequirement: null,
    newUserOnly: false,
    offerKind: 'platform',
    productScope: 'all_products',
    stackable: false,
    workedCount: 0,
    expiredCount: 0,
    lastVerifiedAt: o.last_verified_at,
    expiryDate: o.end_date,
    source: 'community',
    sourceLabel: 'Manually Verified',
    sourceUrl: o.landing_url,
    noCodeRequired: !o.code,
    tags: ['Manually Verified'],
    terms: o.terms,
    verificationStatus: o.verification_status,
    cashbackEligible: false,
    cashbackRate: null,
    status: 'active',
  }),
);

describe('generateChatReply grounded assistant', () => {
  it('returns live verified ixigo offers with real promo codes and exact store count', () => {
    const res = generateChatReply('Any ixigo flight or cab codes?', SAMPLE_LIVE_OFFERS, [], Date.parse('2026-12-31T12:00:00Z'));
    assert.ok(res.offers.length > 0);
    assert.ok(res.offers.every((o) => o.domain === 'ixigo.com'));
    assert.match(res.reply, /Found \*\*9 verified offer\(s\)\*\* for \*\*ixigo\*\*/);
    assert.ok(res.offers.some((o) => o.code === 'INSTANT' || o.code === 'RELAX'));
    assert.ok(res.links.some((l) => l.href === '/store/ixigo.com'));
  });

  it('honestly reports when a store has zero live verified offers', () => {
    const res = generateChatReply('swiggy promo code please', SAMPLE_LIVE_OFFERS, [], Date.parse('2026-12-31T12:00:00Z'));
    assert.equal(res.offers.length, 0);
    assert.match(res.reply, /don't have any/i);
    assert.ok(res.links.some((l) => l.href === '/store/swiggy.com'));
  });

  it('filters no-code-needed offers cleanly', () => {
    const res = generateChatReply('offers with no code needed', SAMPLE_LIVE_OFFERS, [], Date.parse('2026-12-31T12:00:00Z'));
    assert.ok(res.offers.length >= 6);
    assert.ok(res.offers.every((o) => o.noCodeRequired));
  });

  it('detects offers expiring within 7 days', () => {
    const res = generateChatReply('offers expiring soon', SAMPLE_LIVE_OFFERS, [], Date.parse('2026-12-31T12:00:00Z'));
    assert.ok(res.offers.some((o) => o.code === 'NEWYEAR' || o.code === 'WINTERFLY'));
  });

  it('explains cashback lifecycle and 6-hour verified sync policy', () => {
    const cb = generateChatReply('how does cashback work?', SAMPLE_LIVE_OFFERS);
    assert.match(cb.reply, /pending/i);
    assert.match(cb.reply, /confirmed/i);

    const tg = generateChatReply('do you scrape telegram channels?', SAMPLE_LIVE_OFFERS);
    assert.match(tg.reply, /6 hours/i);
    assert.match(tg.reply, /do \*\*not\*\* scrape/i);
  });

  it('retrieves Ferns N Petals and IGP verified promo codes accurately', () => {
    const fnp = generateChatReply('fnp cake coupon code', SAMPLE_LIVE_OFFERS, [], Date.parse('2026-12-31T12:00:00Z'));
    assert.ok(fnp.offers.length > 0);
    assert.ok(fnp.offers.every((o) => o.domain === 'fnp.com'));
    assert.match(fnp.reply, /Ferns N Petals/);

    const igp = generateChatReply('igp flowers discount code', SAMPLE_LIVE_OFFERS, [], Date.parse('2026-12-31T12:00:00Z'));
    assert.ok(igp.offers.length > 0);
    assert.ok(igp.offers.every((o) => o.domain === 'igp.com'));
    assert.match(igp.reply, /Found \*\*8 verified offer\(s\)\*\* for \*\*IGP\*\*/);
  });

  it('retrieves AbhiBus, Cleartrip, and Yatra verified promo codes with exact counts', () => {
    const now = Date.parse('2026-12-31T12:00:00Z');
    const abhi = generateChatReply('best abhibus bus ticket codes', SAMPLE_LIVE_OFFERS, [], now);
    assert.ok(abhi.offers.length === 6);
    assert.ok(abhi.offers.every((o) => o.domain === 'abhibus.com'));
    assert.match(abhi.reply, /Found \*\*6 verified offer\(s\)\*\* for \*\*AbhiBus\*\*/);

    const ct = generateChatReply('cleartrip flight or train promo', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(ct.offers.length, 3);
    assert.ok(ct.offers.every((o) => o.domain === 'cleartrip.com'));
    assert.match(ct.reply, /Found \*\*3 verified offer\(s\)\*\* for \*\*Cleartrip\*\*/);

    const yt = generateChatReply('yatra winter flight offer', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(yt.offers.length, 3);
    assert.ok(yt.offers.every((o) => o.domain === 'yatra.com'));
    assert.match(yt.reply, /Found \*\*3 verified offer\(s\)\*\* for \*\*Yatra\*\*/);

    const wn = generateChatReply('winni cake coupon code', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(wn.offers.length, 6);
    assert.ok(wn.offers.every((o) => o.domain === 'winni.in'));
    assert.match(wn.reply, /Found \*\*9 verified offer\(s\)\*\* for \*\*Winni\*\*/);
  });

  it('retrieves Air India and Treebo verified offers with exact counts', () => {
    const now = Date.parse('2026-12-31T12:00:00Z');
    const ai = generateChatReply('air india flight promo codes', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(ai.offers.length, 6);
    assert.ok(ai.offers.every((o) => o.domain === 'airindia.com'));
    assert.match(ai.reply, /Found \*\*8 verified offer\(s\)\*\* for \*\*Air India\*\*/);

    const tb = generateChatReply('treebo hotel coupon code', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(tb.offers.length, 2);
    assert.ok(tb.offers.every((o) => o.domain === 'treebo.com'));
    assert.match(tb.reply, /Found \*\*2 verified offer\(s\)\*\* for \*\*Treebo\*\*/);
  });

  it('retrieves PharmEasy, redBus, and Lenskart verified promo codes with exact counts', () => {
    const now = Date.parse('2026-12-31T12:00:00Z');
    const pe = generateChatReply('pharmeasy medicine coupon', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(pe.offers.length, 6);
    assert.ok(pe.offers.every((o) => o.domain === 'pharmeasy.in'));
    assert.match(pe.reply, /Found \*\*12 verified offer\(s\)\*\* for \*\*PharmEasy\*\*/);

    const rb = generateChatReply('redbus train ticket promo code', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(rb.offers.length, 6);
    assert.ok(rb.offers.every((o) => o.domain === 'redbus.in'));
    assert.match(rb.reply, /Found \*\*12 verified offer\(s\)\*\* for \*\*redBus\*\*/);

    const lk = generateChatReply('lenskart eyeglasses code', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(lk.offers.length, 1);
    assert.equal(lk.offers[0].code, 'NEWYEAR');
    assert.match(lk.reply, /Found \*\*1 verified offer\(s\)\*\* for \*\*Lenskart\*\*/);
  });

  it('retrieves Nykaa, Ajio, and Plum Goodness verified offers with exact counts', () => {
    const now = Date.parse('2026-12-31T12:00:00Z');
    const ny = generateChatReply('nykaa beauty coupon code', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(ny.offers.length, 4);
    assert.ok(ny.offers.every((o) => o.domain === 'nykaa.com'));
    assert.match(ny.reply, /Found \*\*4 verified offer\(s\)\*\* for \*\*Nykaa\*\*/);

    const aj = generateChatReply('ajio first order code', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(aj.offers.length, 4);
    assert.ok(aj.offers.every((o) => o.domain === 'ajio.com'));
    assert.match(aj.reply, /Found \*\*4 verified offer\(s\)\*\* for \*\*Ajio\*\*/);

    const pg = generateChatReply('plum goodness skincare offer', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(pg.offers.length, 5);
    assert.ok(pg.offers.every((o) => o.domain === 'plumgoodness.com'));
    assert.match(pg.reply, /Found \*\*5 verified offer\(s\)\*\* for \*\*Plum Goodness\*\*/);
  });

  it('retrieves Food, Gaming, and Tech & SaaS verified offers across all 8 categories', () => {
    const now = Date.parse('2026-12-31T12:00:00Z');
    const ec = generateChatReply('eatclub food delivery coupon', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(ec.offers.length, 4);
    assert.match(ec.reply, /Found \*\*4 verified offer\(s\)\*\* for \*\*EatClub\*\*/);

    const fa = generateChatReply('faasos student offer', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(fa.offers.length, 1);
    assert.match(fa.reply, /Found \*\*1 verified offer\(s\)\*\* for \*\*Faasos\*\*/);

    const st = generateChatReply('steam winter sale games', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(st.offers.length, 3);
    assert.match(st.reply, /Found \*\*3 verified offer\(s\)\*\* for \*\*Steam\*\*/);

    const hi = generateChatReply('hostinger web hosting deal', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(hi.offers.length, 1);
    assert.match(hi.reply, /Found \*\*1 verified offer\(s\)\*\* for \*\*Hostinger India\*\*/);

    const ad = generateChatReply('adobe creative cloud discount', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(ad.offers.length, 3);
    assert.match(ad.reply, /Found \*\*3 verified offer\(s\)\*\* for \*\*Adobe\*\*/);
  });

  it('retrieves Goibibo verified offers with exact count', () => {
    const now = Date.parse('2026-12-31T12:00:00Z');
    const gi = generateChatReply('goibibo hotel and bus offers', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(gi.offers.length, 6);
    assert.ok(gi.offers.every((o) => o.domain === 'goibibo.com'));
    assert.match(gi.reply, /Found \*\*12 verified offer\(s\)\*\* for \*\*Goibibo\*\*/);
  });

  it('retrieves Epic Games Store, BOX8, MOJO Pizza, Surfshark, and BigRock with exact counts', () => {
    const now = Date.parse('2026-12-31T12:00:00Z');
    const eg = generateChatReply('epic games holiday sale', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(eg.offers.length, 4);
    assert.ok(eg.offers.every((o) => o.domain === 'store.epicgames.com'));
    assert.match(eg.reply, /Found \*\*4 verified offer\(s\)\*\* for \*\*Epic Games Store\*\*/);

    const b8 = generateChatReply('box8 coupon code', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(b8.offers.length, 1);
    assert.equal(b8.offers[0].domain, 'box8.in');
    assert.equal(b8.offers[0].code, 'FREETREAT');
    assert.match(b8.reply, /Found \*\*1 verified offer\(s\)\*\* for \*\*BOX8\*\*/);

    const mp = generateChatReply('mojo pizza offers', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(mp.offers.length, 2);
    assert.ok(mp.offers.every((o) => o.domain === 'mojopizza.in'));
    assert.match(mp.reply, /Found \*\*2 verified offer\(s\)\*\* for \*\*MOJO Pizza\*\*/);

    const ss = generateChatReply('surfshark vpn deal', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(ss.offers.length, 1);
    assert.equal(ss.offers[0].domain, 'surfshark.com');
    assert.match(ss.reply, /Found \*\*1 verified offer\(s\)\*\* for \*\*Surfshark\*\*/);

    const br = generateChatReply('bigrock domain offers', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(br.offers.length, 5);
    assert.ok(br.offers.every((o) => o.domain === 'bigrock.in'));
    assert.match(br.reply, /Found \*\*5 verified offer\(s\)\*\* for \*\*BigRock\*\*/);
  });

  it('retrieves Apollo Pharmacy, GOG.com, Audible India, and Pizza Hut India with exact counts', () => {
    const now = Date.parse('2026-12-31T12:00:00Z');
    const ap = generateChatReply('apollo pharmacy circle code', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(ap.offers.length, 4);
    assert.ok(ap.offers.every((o) => o.domain === 'apollopharmacy.in'));
    assert.ok(ap.offers.some((o) => o.code === 'CIRCLETEST'));
    assert.match(ap.reply, /Found \*\*4 verified offer\(s\)\*\* for \*\*Apollo Pharmacy\*\*/);

    const gg = generateChatReply('gog winter sale games', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(gg.offers.length, 4);
    assert.ok(gg.offers.every((o) => o.domain === 'gog.com'));
    assert.match(gg.reply, /Found \*\*4 verified offer\(s\)\*\* for \*\*GOG\.com\*\*/);

    const au = generateChatReply('audible india holiday offer', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(au.offers.length, 2);
    assert.ok(au.offers.every((o) => o.domain === 'audible.in'));
    assert.match(au.reply, /Found \*\*2 verified offer\(s\)\*\* for \*\*Audible India\*\*/);

    const ph = generateChatReply('pizza hut deals', SAMPLE_LIVE_OFFERS, [], now);
    assert.equal(ph.offers.length, 1);
    assert.equal(ph.offers[0].domain, 'pizzahut.co.in');
    assert.match(ph.reply, /Found \*\*1 verified offer\(s\)\*\* for \*\*Pizza Hut India\*\*/);
  });
});
