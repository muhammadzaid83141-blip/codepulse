const BASE_URL = process.env.SMOKE_BASE_URL || 'https://codepulse-deals.cloud.run';

const CORE_ROUTES = [
  '/',
  '/stores',
  '/analyze',
  '/wallet',
  '/profile',
  '/saved',
  '/submit',
  '/admin',
  '/category/shopping',
  '/category/food',
  '/category/travel',
  '/store/amazon.in',
  '/affiliate-disclosure',
  '/cashback-terms',
  '/privacy',
  '/terms',
  '/contact',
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

  // Verify zero fake/legacy/competitor-copied codes remain in live catalog
  const catalogRes = await fetch(`${BASE_URL}/api/coupons`);
  if (!catalogRes.ok) {
    console.error(`FAIL ${catalogRes.status} /api/coupons`);
    process.exit(1);
  }
  const catalog = await catalogRes.json();
  const coupons = catalog.coupons || [];
  const legacyOrCopied = coupons.filter(
    (c) =>
      !c.id.startsWith('cuelinks_') &&
      !c.id.startsWith('admitad_') &&
      !c.id.startsWith('manual_'),
  );
  console.log(`\nLive verified offers: ${coupons.length}`);
  console.log(`Legacy/copied/fake docs remaining: ${legacyOrCopied.length}`);
  if (legacyOrCopied.length > 0) {
    console.error('FAIL Found legacy/copied docs:', legacyOrCopied.slice(0, 5).map((c) => c.id));
    failures += 1;
  }

  // Verify auth guards + postback secret enforcement
  const guards = [
    { method: 'POST', path: '/api/coupons', expected: [401] },
    { method: 'POST', path: '/api/coupons/vote', expected: [401] },
    { method: 'POST', path: '/api/clicks', expected: [401] },
    { method: 'GET', path: '/api/wallet', expected: [401] },
    { method: 'POST', path: '/api/claims', expected: [401] },
    { method: 'POST', path: '/api/coupons/ingest', expected: [403] },
    { method: 'GET', path: '/api/coupons/export', expected: [403] },
    { method: 'GET', path: '/api/admin/sync', expected: [403] },
    { method: 'POST', path: '/api/admin/sync', expected: [403] },
    { method: 'GET', path: '/api/admin/overview', expected: [403] },
    { method: 'POST', path: '/api/admin/stores', expected: [403] },
    { method: 'POST', path: '/api/admin/offers', expected: [403] },
    { method: 'PATCH', path: '/api/admin/claims/test', expected: [403] },
    { method: 'PATCH', path: '/api/admin/transactions/test', expected: [403] },
    // Postback must reject missing/wrong secret (401) or unconfigured secret (503)
    { method: 'POST', path: '/api/postback/cuelinks', expected: [401, 503], headers: { 'x-postback-secret': 'wrong-secret' } },
  ];

  for (const g of guards) {
    const res = await fetch(`${BASE_URL}${g.path}`, {
      method: g.method,
      headers: {
        ...(g.method !== 'GET' ? { 'Content-Type': 'application/json' } : {}),
        ...(g.headers || {}),
      },
      body: g.method !== 'GET' && g.method !== 'DELETE' ? '{}' : undefined,
    });
    const ok = g.expected.includes(res.status);
    if (!ok) failures += 1;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${g.method} ${g.path} -> ${res.status} (expected ${g.expected.join('/')})`);
  }

  // Verify grounded Deal Assistant chatbot endpoint
  const chatRes = await fetch(`${BASE_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'ixigo flight or cab codes' }),
  });
  const chatJson = chatRes.ok ? await chatRes.json() : null;
  const chatOk = chatRes.status === 200 && chatJson?.ok === true && Array.isArray(chatJson?.offers);
  if (!chatOk) failures += 1;
  console.log(
    `${chatOk ? 'OK  ' : 'FAIL'} POST /api/chat -> ${chatRes.status} (offers returned: ${chatJson?.offers?.length ?? 0})`,
  );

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
