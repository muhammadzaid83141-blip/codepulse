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
  const legacyFake = coupons.filter(
    (c) => !c.id.startsWith('real-') && !c.id.startsWith('comm-') && !c.id.startsWith('ing-'),
  );
  const missingSource = coupons.filter(
    (c) => c.id.startsWith('real-') && (!c.sourceUrl || !c.sourceUrl.startsWith('https://')),
  );
  const specificProductOffers = coupons.filter((c) => c.productScope === 'specific_product');
  const allProductsOffers = coupons.filter((c) => c.productScope !== 'specific_product');
  const noMinOffers = coupons.filter((c) => (Number(c.minOrder) || 0) <= 0);
  const noBankOffers = coupons.filter((c) => !c.paymentRequirement);
  const autoAppliedOffers = coupons.filter((c) => c.noCodeRequired);

  console.log(`\nCatalog: ${coupons.length} real offers across ${new Set(coupons.map((c) => c.domain)).size} platforms`);
  console.log(`Legacy fake seed docs remaining: ${legacyFake.length}`);
  console.log(`Real offers missing sourceUrl: ${missingSource.length}`);
  console.log(`All-Products offers: ${allProductsOffers.length}`);
  console.log(`Specific-Product offers: ${specificProductOffers.length}`);
  console.log(`No-Min-Purchase offers: ${noMinOffers.length}`);
  console.log(`No-Card/Bank-Needed offers: ${noBankOffers.length}`);
  console.log(`Auto-applied / official no-code offers: ${autoAppliedOffers.length}`);

  if (legacyFake.length > 0) {
    console.error(`FAIL Found ${legacyFake.length} legacy placeholder seed docs:`, legacyFake.slice(0, 5).map((c) => c.id));
    failures += 1;
  }
  if (missingSource.length > 0) {
    console.error(`FAIL Found ${missingSource.length} real offers missing https:// sourceUrl`);
    failures += 1;
  }
  if (coupons.length < 120) {
    console.error(`FAIL Expected >= 120 real offers, got ${coupons.length}`);
    failures += 1;
  }
  const uniqueDomains = new Set(coupons.map((c) => c.domain));
  if (uniqueDomains.size < 40) {
    console.error(`FAIL Expected >= 40 platforms covered, got ${uniqueDomains.size}`);
    failures += 1;
  }

  // Verify core active merchants return real offers
  const coreMerchants = [
    'swiggy.com', 'zomato.com', 'myntra.com', 'redbus.in', 'nykaa.com',
    'firstcry.com', '1mg.com', 'pharmeasy.in', 'zeptonow.com', 'blinkit.com',
    'bigbasket.com', 'makemytrip.com', 'cleartrip.com', 'ixigo.com', 'ajio.com',
    'lenskart.com', 'district.in', 'urbancompany.com', 'rapido.bike', 'sonyliv.com',
    'zee5.com', 'online.kfc.co.in', 'cult.fit', 'meesho.com', 'steampowered.com',
    'amazon.in', 'flipkart.com', 'croma.com', 'tatacliq.com', 'uber.com',
  ];
  let emptyCore = 0;
  for (const domain of coreMerchants) {
    const res = await fetch(`${BASE_URL}/api/coupons?domain=${encodeURIComponent(domain)}`);
    if (!res.ok) {
      console.error(`FAIL ${res.status} /api/coupons?domain=${domain}`);
      failures += 1;
      continue;
    }
    const data = await res.json();
    if (!Array.isArray(data.coupons) || data.coupons.length === 0) {
      console.error(`FAIL 0 offers returned for core merchant ${domain}`);
      emptyCore += 1;
      failures += 1;
    }
  }
  console.log(`Core merchant coverage: ${coreMerchants.length - emptyCore}/${coreMerchants.length} core stores have >= 1 real offer`);

  // Verify admin & write endpoints reject unauthenticated requests
  const guards = [
    { method: 'POST', path: '/api/coupons', expected: 401 },
    { method: 'POST', path: '/api/coupons/vote', expected: 401 },
    { method: 'POST', path: '/api/coupons/ingest', expected: 403 },
    { method: 'GET', path: '/api/coupons/export', expected: 403 },
    { method: 'PATCH', path: '/api/coupons/real-sw-amex150', expected: 403 },
    { method: 'DELETE', path: '/api/coupons/real-sw-amex150', expected: 403 },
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
