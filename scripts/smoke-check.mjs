const BASE_URL = process.env.SMOKE_BASE_URL || 'https://codepulse-deals.cloud.run';

const CORE_ROUTES = [
  '/',
  '/stores',
  '/analyze',
  '/wallet',
  '/saved',
  '/submit',
  '/admin',
  '/manifest.webmanifest',
  '/robots.txt',
  '/sitemap.xml',
  '/sw.js',
  '/og-image.png',
  '/icons/icon-192.png',
];

const ALL_DOMAINS = [
  'amazon.in', 'flipkart.com', 'swiggy.com', 'zomato.com', 'myntra.com',
  'zeptonow.com', 'blinkit.com', 'makemytrip.com', 'bookmyshow.com', 'ajio.com',
  'nykaa.com', 'uber.com', 'steampowered.com', 'notion.so', 'adobe.com',
  'spotify.com', 'bigbasket.com', 'district.in', 'meesho.com', 'croma.com',
  'tatacliq.com', 'cleartrip.com', 'goibibo.com', 'rapido.bike', 'dominos.co.in',
  'online.kfc.co.in', 'lenskart.com', 'jiomart.com', 'canva.com', 'hotstar.com',
  'phonepe.com', 'cred.club', 'cult.fit', 'urbancompany.com', 'firstcry.com',
  'purplle.com', 'pharmeasy.in', '1mg.com', 'sonyliv.com', 'zee5.com',
  'redbus.in', 'ixigo.com',
];

async function main() {
  let failures = 0;

  console.log(`Running smoke check against ${BASE_URL}...`);
  for (const route of CORE_ROUTES) {
    const res = await fetch(`${BASE_URL}${route}`);
    const ok = res.status === 200;
    if (!ok) failures += 1;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${res.status} ${route}`);
  }

  const catalogRes = await fetch(`${BASE_URL}/api/coupons`);
  if (!catalogRes.ok) {
    console.error(`FAIL ${catalogRes.status} /api/coupons`);
    process.exit(1);
  }
  const catalog = await catalogRes.json();
  const coupons = catalog.coupons || [];
  const megaOffers = coupons.filter((c) => c.discountType === 'percent' && c.discountValue >= 75);
  const cashbackOffers = coupons.filter((c) => c.offerKind === 'cashback');
  const specificProductOffers = coupons.filter((c) => c.productScope === 'specific_product');
  const allProductsOffers = coupons.filter((c) => c.productScope !== 'specific_product');
  const noMinOffers = coupons.filter((c) => (Number(c.minOrder) || 0) <= 0);
  const noBankOffers = coupons.filter((c) => !c.paymentRequirement);

  console.log(`\nCatalog: ${coupons.length} offers across ${new Set(coupons.map((c) => c.domain)).size} platforms`);
  console.log(`All-Products offers: ${allProductsOffers.length}`);
  console.log(`Specific-Product offers: ${specificProductOffers.length}`);
  console.log(`No-Min-Purchase offers: ${noMinOffers.length}`);
  console.log(`No-Card/Bank-Needed offers: ${noBankOffers.length}`);
  console.log(`75%+ OFF mega offers: ${megaOffers.length}`);
  console.log(`Cashback offers: ${cashbackOffers.length}`);

  if (megaOffers.length === 0) {
    console.error('FAIL Expected at least one 75%+ OFF offer');
    failures += 1;
  }
  if (cashbackOffers.length === 0) {
    console.error('FAIL Expected at least one cashback offer');
    failures += 1;
  }
  if (specificProductOffers.length === 0) {
    console.error('FAIL Expected at least one specific_product offer');
    failures += 1;
  }
  if (noMinOffers.length < 20) {
    console.error(`FAIL Expected >= 20 no-min-purchase offers, got ${noMinOffers.length}`);
    failures += 1;
  }
  if (noBankOffers.length < 50) {
    console.error(`FAIL Expected >= 50 no-card/bank offers, got ${noBankOffers.length}`);
    failures += 1;
  }

  let emptyDomains = 0;
  for (const domain of ALL_DOMAINS) {
    const res = await fetch(`${BASE_URL}/api/coupons?domain=${encodeURIComponent(domain)}`);
    if (!res.ok) {
      console.error(`FAIL ${res.status} /api/coupons?domain=${domain}`);
      failures += 1;
      continue;
    }
    const data = await res.json();
    if (!Array.isArray(data.coupons) || data.coupons.length === 0) {
      console.error(`FAIL 0 offers returned for ${domain}`);
      emptyDomains += 1;
      failures += 1;
    }
  }
  console.log(`Domain coverage: ${ALL_DOMAINS.length - emptyDomains}/${ALL_DOMAINS.length} domains have >= 1 active offer`);

  // Verify admin & write endpoints reject unauthenticated requests
  const guards = [
    { method: 'POST', path: '/api/coupons', expected: 401 },
    { method: 'POST', path: '/api/coupons/vote', expected: 401 },
    { method: 'POST', path: '/api/coupons/ingest', expected: 403 },
    { method: 'GET', path: '/api/coupons/export', expected: 403 },
    { method: 'PATCH', path: '/api/coupons/sw-flat-150', expected: 403 },
    { method: 'DELETE', path: '/api/coupons/sw-flat-150', expected: 403 },
  ];

  for (const g of guards) {
    const res = await fetch(`${BASE_URL}${g.path}`, {
      method: g.method,
      headers: g.method !== 'GET' ? { 'Content-Type': 'application/json' } : undefined,
      body: g.method !== 'GET' && g.method !== 'DELETE' ? '{}' : undefined,
    });
    const ok = res.status === g.expected;
    if (!ok) failures += 1;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${g.method} ${g.path} -> ${res.status} (expected ${g.expected})`);
  }

  if (failures > 0) {
    console.error(`\nSmoke check failed with ${failures} issue(s).`);
    process.exit(1);
  }
  console.log('\nALL SMOKE CHECKS PASSED!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
