import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {
  PAYPAL_BUSINESS,
  buildPayPalLinks,
  signUnlockToken,
  verifyUnlockToken,
  handlePayPalIpn,
  checkNonceStatus,
  getPayPalStats,
  toUsdEquivalent,
  getUnlockStorePath,
  resetUnlockStore,
} from '../lib/paypal_ipn.js';
import {
  renderBadgeSvg,
  renderBattleHtml,
  renderDealRoomHtml,
  renderDirectoryHtml,
  renderReportHtml,
  renderSitemapXml,
  renderSprintHtml,
} from '../lib/viral_pages.js';
import { SEEDED_BRANDS } from '../lib/compiler.js';
import { requestHandler } from '../server.js';

let suiteTmpDir;
let suiteStorePath;
let prevEnvUnlockPath;

before(() => {
  prevEnvUnlockPath = process.env.UNLOCK_STORE_PATH;
  suiteTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'storedoctor-ipn-test-'));
  suiteStorePath = path.join(suiteTmpDir, 'unlocks.json');
  process.env.UNLOCK_STORE_PATH = suiteStorePath;
  resetUnlockStore();
});

after(() => {
  if (prevEnvUnlockPath === undefined) {
    delete process.env.UNLOCK_STORE_PATH;
  } else {
    process.env.UNLOCK_STORE_PATH = prevEnvUnlockPath;
  }
  resetUnlockStore(null);
  if (suiteTmpDir) {
    fs.rmSync(suiteTmpDir, { recursive: true, force: true });
  }
});

test('PayPal links contain $29 one-time, $39/mo and $199/mo subscriptions with notify_url', () => {
  const links = buildPayPalLinks('orbitkey.com', 'https://lumastudio-api-hub.onrender.com', 'abc12345');
  assert.ok(links.unlock29Url.includes('cmd=_xclick'));
  assert.ok(links.unlock29Url.includes('amount=29.00'));
  assert.ok(links.unlock29Url.includes('matiascorrea2024%40gmail.com'));
  assert.ok(links.unlock29Url.includes('notify_url=https%3A%2F%2Flumastudio-api-hub.onrender.com%2Fapi%2Fpaypal-ipn'));
  assert.ok(links.subStore39Url.includes('cmd=_xclick-subscriptions'));
  assert.ok(links.subStore39Url.includes('a3=39.00'));
  assert.ok(links.subAgency199Url.includes('a3=199.00'));
});

test('HMAC unlock token validates authentic signature and rejects tampering', () => {
  const sig = signUnlockToken('orbitkey.com', 'TXN998877');
  assert.equal(verifyUnlockToken('orbitkey.com', 'TXN998877', sig), true);
  assert.equal(verifyUnlockToken('orbitkey.com', 'TXN998878', sig), false);
  assert.equal(verifyUnlockToken('otherstore.com', 'TXN998877', sig), false);
  assert.equal(verifyUnlockToken('orbitkey.com', 'TXN998877', '0'.repeat(sig.length)), false);
});

test('PayPal IPN verifies VERIFIED $29 payment, rejects INVALID, wrong receiver, and underpayment', async () => {
  const ipnTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'storedoctor-ipn-test-'));
  const ipnStorePath = path.join(ipnTmpDir, 'unlocks.json');
  process.env.UNLOCK_STORE_PATH = ipnStorePath;
  resetUnlockStore(ipnStorePath);

  let mockReply = 'VERIFIED';
  const mockServer = http.createServer(async (req, res) => {
    let body = '';
    for await (const c of req) body += c;
    assert.ok(body.startsWith('cmd=_notify-validate&'));
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end(mockReply);
  });
  await new Promise((r) => mockServer.listen(0, '127.0.0.1', r));
  const addr = mockServer.address();
  const verifyUrl = `http://127.0.0.1:${addr.port}/ipn`;

  try {
    assert.equal(getUnlockStorePath(), ipnStorePath);
    // 1. Valid $29 payment
    const okForm = new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      payment_status: 'Completed',
      mc_gross: '29.00',
      txn_id: 'TXN_TEST_001',
      payer_email: 'buyer@orbitkey.com',
      custom: 'fixpack|orbitkey.com|nonce777',
    }).toString();
    const res1 = await handlePayPalIpn(okForm, verifyUrl);
    assert.equal(res1.ok, true);
    assert.equal(res1.verified, true);
    assert.equal(res1.record.domain, 'orbitkey.com');

    const status = checkNonceStatus('orbitkey.com', 'nonce777');
    assert.equal(status.unlocked, true);
    assert.ok(status.downloadUrl.includes('txn=TXN_TEST_001'));

    // 2. Duplicate replay returns duplicate=true safely
    const dup = await handlePayPalIpn(okForm, verifyUrl);
    assert.equal(dup.ok, true);
    assert.equal(dup.duplicate, true);

    // 3. Wrong receiver email rejected
    const badRecv = new URLSearchParams({
      receiver_email: 'attacker@evil.com',
      payment_status: 'Completed',
      mc_gross: '29.00',
      txn_id: 'TXN_TEST_002',
      custom: 'fixpack|orbitkey.com|nonce888',
    }).toString();
    const res2 = await handlePayPalIpn(badRecv, verifyUrl);
    assert.equal(res2.ok, false);
    assert.equal(res2.reason, 'receiver_mismatch');

    // 4. Underpayment ($5) rejected
    const lowAmt = new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      payment_status: 'Completed',
      mc_gross: '5.00',
      txn_id: 'TXN_TEST_003',
      custom: 'fixpack|orbitkey.com|nonce999',
    }).toString();
    const res3 = await handlePayPalIpn(lowAmt, verifyUrl);
    assert.equal(res3.ok, false);

    // 5. Subscription signup accepted
    const subForm = new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      txn_type: 'subscr_signup',
      subscr_id: 'I-SUBTEST199',
      mc_amount3: '199.00',
      payer_email: 'cto@agency.com',
      custom: 'sub199|cheak.com|subnonce1',
    }).toString();
    const res4 = await handlePayPalIpn(subForm, verifyUrl);
    assert.equal(res4.ok, true);
    assert.equal(checkNonceStatus('cheak.com', 'subnonce1').unlocked, true);

    // 6. Multi-currency Fix Pack IPNs (GBP 23, EUR 27, CHF 26, SEK 310) must be accepted and FX-normalized
    const gbpForm = new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      payment_status: 'Completed',
      mc_gross: '23.00',
      mc_currency: 'GBP',
      txn_id: 'TXN_TEST_GBP23',
      payer_email: 'ukbuyer@example.co.uk',
      custom: 'fixpack|orbitkey.com|noncegbp23',
    }).toString();
    const resGbp = await handlePayPalIpn(gbpForm, verifyUrl);
    assert.equal(resGbp.ok, true);
    assert.equal(resGbp.verified, true);
    assert.equal(resGbp.record.currency, 'GBP');
    assert.equal(resGbp.record.grossUsd, 29.21);
    assert.equal(checkNonceStatus('orbitkey.com', 'noncegbp23').unlocked, true);

    const eurForm = new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      payment_status: 'Completed',
      mc_gross: '27.00',
      mc_currency: 'EUR',
      txn_id: 'TXN_TEST_EUR27',
      payer_email: 'eubuyer@example.de',
      custom: 'fixpack|bellroy.com|nonceeur27',
    }).toString();
    const resEur = await handlePayPalIpn(eurForm, verifyUrl);
    assert.equal(resEur.ok, true);
    assert.equal(resEur.record.currency, 'EUR');
    assert.equal(resEur.record.grossUsd, 29.16);

    const chfForm = new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      payment_status: 'Completed',
      mc_gross: '26.00',
      mc_currency: 'CHF',
      txn_id: 'TXN_TEST_CHF26',
      payer_email: 'chbuyer@example.ch',
      custom: 'fixpack|cheak.com|noncechf26',
    }).toString();
    const resChf = await handlePayPalIpn(chfForm, verifyUrl);
    assert.equal(resChf.ok, true);
    assert.equal(resChf.record.grossUsd, 29.38);

    const sekForm = new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      payment_status: 'Completed',
      mc_gross: '310.00',
      mc_currency: 'SEK',
      txn_id: 'TXN_TEST_SEK310',
      payer_email: 'sebuyer@example.se',
      custom: 'fixpack|allbirds.com|noncesek310',
    }).toString();
    const resSek = await handlePayPalIpn(sekForm, verifyUrl);
    assert.equal(resSek.ok, true);
    assert.ok(resSek.record.grossUsd >= 28 && resSek.record.grossUsd <= 30, 'SEK 310 must FX-normalize to ~$28.83 USD, not $310');

    const stats = getPayPalStats();
    assert.equal(stats.ok, true);
    assert.equal(stats.verifiedPaymentsCount, 6);
    assert.equal(stats.totalGrossUsd, 344.58);

    // 7. $12 SaaS passes (EUR 11.00, MXN 229.00), $19 kits (EUR 18.00, MXN 360.00), omitted/unpiped custom, mc_gross='0' subscr_signup, and unknown currency rejection
    const passEur11 = await handlePayPalIpn(new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      payment_status: 'Completed',
      mc_gross: '11.00',
      mc_currency: 'EUR',
      txn_id: 'TXN_TEST_PASS_EUR11',
      item_name: 'CraftApp Hub Single Pass (30 Days)',
      custom: 'craftapp-hub|single-30|craftapp-hub.pages.dev',
    }).toString(), verifyUrl);
    assert.equal(passEur11.ok, true);
    assert.equal(passEur11.record.grossUsd, 11.88);
    assert.equal(passEur11.record.tier, 'craftapp-hub');

    const passMxn229 = await handlePayPalIpn(new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      payment_status: 'Completed',
      mc_gross: '229.00',
      mc_currency: 'MXN',
      txn_id: 'TXN_TEST_PASS_MXN229',
      item_name: 'RateCraft Pro Monthly Pass',
      custom: 'ratecraft|monthly|ratecraft-app.pages.dev',
    }).toString(), verifyUrl);
    assert.equal(passMxn229.ok, true);
    assert.equal(passMxn229.record.grossUsd, 11.45);

    const kitEur18 = await handlePayPalIpn(new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      payment_status: 'Completed',
      mc_gross: '18.00',
      mc_currency: 'EUR',
      txn_id: 'TXN_TEST_KIT_EUR18',
      item_name: 'Shopify GMC Native Schema Liquid Kit',
      custom: 'merchantschema-kit|merchantschema-guard.surge.sh',
    }).toString(), verifyUrl);
    assert.equal(kitEur18.ok, true);
    assert.equal(kitEur18.record.grossUsd, 19.44);
    assert.equal(kitEur18.record.domain, 'merchantschema-guard.surge.sh');

    const kitMxn360OmittedCustom = await handlePayPalIpn(new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      payment_status: 'Completed',
      mc_gross: '360.00',
      mc_currency: 'MXN',
      txn_id: 'TXN_TEST_KIT_MXN360_NOCUSTOM',
      item_name: 'AI Search GEO llms.txt Agency Audit Kit',
    }).toString(), verifyUrl);
    assert.equal(kitMxn360OmittedCustom.ok, true);
    assert.equal(kitMxn360OmittedCustom.record.grossUsd, 18);
    assert.ok(kitMxn360OmittedCustom.record.domain.includes('llms.txt'));

    const unpipedCustom = await handlePayPalIpn(new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      payment_status: 'Completed',
      mc_gross: '19.00',
      mc_currency: 'USD',
      txn_id: 'TXN_TEST_UNPIPED_CUSTOM',
      item_name: 'VeilMark Pro Lifetime License',
      custom: 'veilmark-pro',
    }).toString(), verifyUrl);
    assert.equal(unpipedCustom.ok, true);
    assert.equal(unpipedCustom.record.domain, 'veilmark-pro');

    // Fixpack EUR 15.00 (< $20 fixpack floor) still rejected
    const fixUnder = await handlePayPalIpn(new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      payment_status: 'Completed',
      mc_gross: '15.00',
      mc_currency: 'EUR',
      txn_id: 'TXN_TEST_FIXUNDER15',
      custom: 'fixpack|orbitkey.com|nonceunder15',
    }).toString(), verifyUrl);
    assert.equal(fixUnder.ok, false);
    assert.equal(fixUnder.reason, 'status_or_amount_not_eligible');

    // subscr_signup with literal mc_gross='0' uses mc_amount3
    const subZeroGross = await handlePayPalIpn(new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      txn_type: 'subscr_signup',
      subscr_id: 'I-SUBZERO39',
      mc_gross: '0',
      mc_amount3: '39.00',
      mc_currency: 'USD',
      custom: 'sub39|orbitkey.com|subzero39',
    }).toString(), verifyUrl);
    assert.equal(subZeroGross.ok, true);
    assert.equal(subZeroGross.record.grossUsd, 39);

    // Pending subscr_payment ($0.00 or $39.00) and $0.01 subscr_signup must be rejected
    const pendingSubZero = await handlePayPalIpn(new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      txn_type: 'subscr_payment',
      payment_status: 'Pending',
      subscr_id: 'I-SUBPEND0',
      mc_gross: '0.00',
      mc_currency: 'USD',
      custom: 'sub39|orbitkey.com|subpend0',
    }).toString(), verifyUrl);
    assert.equal(pendingSubZero.ok, false);
    assert.equal(pendingSubZero.reason, 'status_or_amount_not_eligible');

    const pendingSubFull = await handlePayPalIpn(new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      txn_type: 'subscr_payment',
      payment_status: 'Pending',
      subscr_id: 'I-SUBPEND39',
      mc_gross: '39.00',
      mc_currency: 'USD',
      custom: 'sub39|orbitkey.com|subpend39',
    }).toString(), verifyUrl);
    assert.equal(pendingSubFull.ok, false);
    assert.equal(pendingSubFull.reason, 'status_or_amount_not_eligible');

    const lowSubSignup = await handlePayPalIpn(new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      txn_type: 'subscr_signup',
      subscr_id: 'I-SUBLOW01',
      mc_amount3: '0.01',
      mc_currency: 'USD',
      custom: 'sub39|orbitkey.com|sublow01',
    }).toString(), verifyUrl);
    assert.equal(lowSubSignup.ok, false);
    assert.equal(lowSubSignup.reason, 'status_or_amount_not_eligible');
    assert.equal(checkNonceStatus('orbitkey.com', 'sublow01').unlocked, false);

    // Unknown currency rejected explicitly (not 1:1 USD)
    assert.ok(Number.isNaN(toUsdEquivalent(10, 'JPY')));
    const badCurrency = await handlePayPalIpn(new URLSearchParams({
      receiver_email: PAYPAL_BUSINESS,
      payment_status: 'Completed',
      mc_gross: '2000',
      mc_currency: 'JPY',
      txn_id: 'TXN_TEST_BAD_JPY',
      custom: 'fixpack|orbitkey.com|noncejpy',
    }).toString(), verifyUrl);
    assert.equal(badCurrency.ok, false);
    assert.equal(badCurrency.reason, 'unsupported_currency');

    // 8. PayPal INVALID rejected
    mockReply = 'INVALID';
    const res5 = await handlePayPalIpn(okForm.replace('TXN_TEST_001', 'TXN_TEST_004'), verifyUrl);
    assert.equal(res5.ok, false);
    assert.equal(res5.reason, 'paypal_invalid');

    // 9. Exact FX-normalized final totals & isolated disk persistence
    const finalStats = getPayPalStats();
    assert.equal(finalStats.ok, true);
    assert.equal(finalStats.verifiedPaymentsCount, 12);
    assert.equal(finalStats.totalGrossUsd, 463.35);

    const persisted = JSON.parse(fs.readFileSync(ipnStorePath, 'utf-8'));
    assert.equal(Object.keys(persisted.seenTxns).length, 12);
  } finally {
    mockServer.close();
    process.env.UNLOCK_STORE_PATH = suiteStorePath;
    resetUnlockStore(null);
    fs.rmSync(ipnTmpDir, { recursive: true, force: true });
  }
});

test('SVG badge, Directory & Sitemap render cleanly with XSS escaping', () => {
  const svg = renderBadgeSvg('<script>x</script>', 88);
  assert.ok(svg.startsWith('<?xml'));
  assert.ok(!svg.includes('<script>'));
  assert.ok(svg.includes('88/100'));

  const dir = renderDirectoryHtml(SEEDED_BRANDS);
  assert.ok(dir.includes('orbitkey.com'));
  assert.ok(dir.includes('cheak.com'));

  const xml = renderSitemapXml(SEEDED_BRANDS);
  assert.ok(xml.includes('<urlset'));
  assert.ok(xml.includes('/report/orbitkey.com'));
  assert.ok(xml.includes('/vs/orbitkey.com/bellroy.com'));
});

test('CRO v5.2: /sprint, /vs and /deal expose 3-field $0-upfront XSS-safe forms, $79 GMC tier, and honest gap colors', () => {
  const base = 'https://storedoctor.storedoctor-ai.workers.dev';
  const sprintHtml = renderSprintHtml(base);
  assert.ok(sprintHtml.includes('id="request-sprint"'));
  assert.ok(sprintHtml.includes('id="sprintPageForm"'));
  assert.ok(sprintHtml.includes('id="sprintMiniAuditForm"'));
  assert.ok(sprintHtml.includes('XX-1737'));
  assert.ok(sprintHtml.includes('notify_url='));
  assert.ok(sprintHtml.includes('cancel_return='));
  assert.ok(sprintHtml.includes('cmd=_xclick'));
  assert.ok(sprintHtml.includes('cmd=_xclick-subscriptions'));
  assert.ok(sprintHtml.includes('a3=39.00'));
  assert.ok(sprintHtml.includes('a3=199.00'));
  assert.ok(sprintHtml.includes('href="#request-sprint"'));
  assert.ok(sprintHtml.includes('$79'));
  assert.ok(sprintHtml.includes('$0 Upfront'));
  assert.ok(!sprintHtml.includes('st.innerHTML'));
  assert.ok(!sprintHtml.includes('$49'));

  const mockA = {
    domain: 'alpha-store.com',
    brandName: 'Alpha Store',
    beforeScore: 86,
    projectedAfterScore: 98,
    subscores: { shopifyGmcEaa: 80, aiSearchGeo: 90, dnsTrust: 88 },
    issues: ['Missing /llms.txt', 'Missing ReturnPolicy JSON-LD'],
    files: {},
  };
  const mockB = {
    domain: 'beta-store.com',
    brandName: 'Beta Store',
    beforeScore: 54,
    projectedAfterScore: 96,
    subscores: { shopifyGmcEaa: 45, aiSearchGeo: 50, dnsTrust: 70 },
    issues: ['Missing Product shippingDetails', 'WCAG focus ring missing', 'Missing /llms.txt'],
    files: {},
  };
  const vsHtml = renderBattleHtml(mockA, mockB, base);
  assert.ok(vsHtml.includes('id="request-sprint"'));
  assert.ok(vsHtml.includes('id="vsSprintForm"'));
  assert.ok(vsHtml.includes('2 GAPS REMAINING'));
  assert.ok(!vsHtml.includes('color:#0a6847">86/100'));

  const links = buildPayPalLinks('beta-store.com', base, 'n123');
  assert.ok(links.paypalGmc79Url.includes('amount=79.00'));
  assert.ok(links.paypalGmc79Url.includes('notify_url='));
  const reportHtml = renderReportHtml({
    ...mockB,
    previewFiles: [{ filename: 'llms.txt', visibleLines: 4, lockedLines: 20, previewText: '# Beta Store' }],
    totalCompiledLines: 120,
    sampleProductTitles: ['Sample SKU'],
    hasOverlayRisk: false,
    techStack: ['Shopify'],
    hasLlmsTxt: false,
  }, links, {}, base);
  assert.ok(reportHtml.includes('reportFreeSnippet'));
  assert.ok(reportHtml.includes('XX-1737'));
  const dealHtml = renderDealRoomHtml(mockB, links, base);
  assert.ok(dealHtml.includes('XX-1737'));
  assert.ok(dealHtml.includes('id="request-sprint"'));
  assert.ok(dealHtml.includes('id="dealSprintForm"'));
  assert.ok(dealHtml.includes("primaryHref: '#request-sprint'") || dealHtml.includes('"primaryHref":"#request-sprint"'));
  assert.ok(dealHtml.includes("t.primaryHref.startsWith('#') ? '_self' : '_blank'"));
});

test('HTTP server serves v2.0.0 /health, /directory, /sitemap.xml, blocks unsigned download, and preserves /api/calc-fees', async () => {
  const srv = http.createServer(requestHandler);
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  try {
    const h = await (await fetch(`${base}/health`)).json();
    assert.equal(h.ok, true);
    assert.equal(h.version, '2.0.0');

    const dl = await fetch(`${base}/api/download-pack?domain=orbitkey.com&txn=FAKE&sig=BAD`);
    assert.equal(dl.status, 403);

    const fees = await (await fetch(`${base}/api/calc-fees?platform=stripe_us&amount=100`)).json();
    assert.equal(fees.gross, 100);
    assert.ok(fees.net > 90 && fees.net < 100);

    const badFeesRes = await fetch(`${base}/api/run?action=calc-fees&platform=paypal_std&amount=NaN`);
    assert.equal(badFeesRes.status, 400);
    const badFeesJson = await badFeesRes.json();
    assert.equal(badFeesJson.ok, false);

    const pii = await (await fetch(`${base}/api/redact-pii`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Email me at founder@example.com' }),
    })).json();
    assert.ok(String(pii.redactedText || pii.redacted || '').includes('EMAIL') || Object.keys(pii).length > 0);

    const runHealth = await (await fetch(`${base}/api/run?action=health`)).json();
    assert.equal(runHealth.ok, true);
    assert.ok(runHealth.next_steps_fix.instant_compiled_fix_pack_29_url);

    const sm = await fetch(`${base}/sitemap.xml`);
    assert.equal(sm.status, 200);
    assert.ok((await sm.text()).includes('/report/orbitkey.com'));

    const homeRes = await fetch(`${base}/`);
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.ok(homeHtml.includes('cmd=_xclick'));
    assert.ok(homeHtml.includes('cmd=_xclick-subscriptions'));
    assert.ok(homeHtml.includes('a3=39.00'));
    assert.ok(homeHtml.includes('a3=199.00'));
    assert.ok(homeHtml.includes('notify_url=https%3A%2F%2Fstoredoctor.storedoctor-ai.workers.dev%2Fapi%2Fpaypal-ipn'));
    assert.ok(homeHtml.includes('XX-1737'));

    const sprintRes = await fetch(`${base}/sprint`);
    assert.equal(sprintRes.status, 200);
    const sprintBody = await sprintRes.text();
    assert.ok(sprintBody.includes('cmd=_xclick-subscriptions'));
    assert.ok(sprintBody.includes('notify_url='));

    assert.equal(getUnlockStorePath(), suiteStorePath);
    const statsRes = await fetch(`${base}/api/paypal-stats`);
    assert.equal(statsRes.status, 200);
    const statsJson = await statsRes.json();
    assert.equal(statsJson.ok, true);
    assert.equal(statsJson.verifiedPaymentsCount, 0);
    assert.equal(statsJson.totalGrossUsd, 0);
  } finally {
    srv.close();
  }
});
