import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import runHandler from './api/run.js';
import openapiHandler from './api/openapi.js';
import { normalizeDomainOnly } from './lib/tools.js';
import { compileDomainFixPack, stripFullFiles, getTrackedDomains } from './lib/compiler.js';
import {
  buildPayPalLinks,
  handlePayPalIpn,
  checkNonceStatus,
  verifyUnlockToken,
  getPayPalStats,
} from './lib/paypal_ipn.js';
import {
  renderBadgeSvg,
  renderReportHtml,
  renderBattleHtml,
  renderDirectoryHtml,
  renderSitemapXml,
  renderSprintHtml,
  renderDealRoomHtml,
} from './lib/viral_pages.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const INDEX_HTML = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf-8');
const PUBLIC_BASE = (process.env.PUBLIC_BASE_URL || 'https://storedoctor.storedoctor-ai.workers.dev').replace(/\/+$/, '');

function getRequestBaseUrl(req) {
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (!host || host.startsWith('localhost') || host.startsWith('127.0.0.1')) return PUBLIC_BASE;
  return `${proto}://${host}`;
}

function buildApiNextStepsFix(action, obj, reqRef) {
  const scopes = {
    'audit-shopify': 'Turnkey Shopify Liquid remediation for EU EAA / WCAG 2.2 AA accessibility, cart keyboard traps, and Google Merchant Center (GMC) JSON-LD schema mismatches.',
    'full-audit': 'Complete 3-in-1 Shopify & Web Shield: checkout friction, Google Merchant Center / AI Search (GEO) schema, and WCAG 2.2 AA / EU EAA code fixes.',
    'audit-seo': 'Technical SEO & AI Search (GEO) patch: structured metadata repair, OpenGraph/JSON-LD synchronization, and crawler optimization.',
    'audit-geo': 'AI Search (GEO) visibility upgrade: llms.txt configuration, crawler allowlists, and complete Schema.org/Product JSON-LD graph.',
    'audit-dns': 'Email deliverability & DNS hardening: SPF flattening, DKIM alignment, and DMARC enforcement policy.',
    'audit-headers': 'HTTP security headers, CSP, HSTS, and redirect chain hardening.',
    'extract-contacts': 'Custom B2B lead-to-audit automation: connect extracted domains directly to automated WCAG, GMC, and SEO diagnostic pipelines via n8n or API.',
  };
  const issuesCount = Array.isArray(obj?.issues) ? obj.issues.length : (Array.isArray(obj?.findings) ? obj.findings.length : (Number(obj?.issuesCount) || 0));
  const rawTarget = reqRef?.query?.url || reqRef?.query?.domain || obj?.finalUrl || obj?.target || '';
  const targetDomain = normalizeDomainOnly(rawTarget);
  return {
    status: action === 'extract-contacts' ? 'pipeline_integration_available' : (issuesCount > 0 ? 'remediation_recommended' : 'monitoring_recommended'),
    detected_issues: issuesCount,
    engineering_scope: scopes[action] || 'Full-stack WCAG 2.2 AA, Technical SEO/GEO, n8n reliability, and Shopify Liquid code remediation.',
    instant_compiled_fix_pack_29_url: targetDomain
      ? `${PUBLIC_BASE}/report/${encodeURIComponent(targetDomain)}`
      : `${PUBLIC_BASE}/`,
    turnkey_priority_sprint: {
      sla: '24_to_48_hours',
      upfront_deposit_usd: 0,
      gmc_schema_rescue_usd: 79,
      full_sprint_usd: 250,
      flat_price_usd: 250,
      guarantee: 'Installed on unpublished duplicate theme first — pay only after Google Rich Results & axe-core pass',
      white_label_agency_ready: true,
      payment_rails: 'Payoneer USD ACH (XX-1737) / Corporate Card / PayPal',
      brief_and_booking_url: 'https://storedoctor.storedoctor-ai.workers.dev/sprint',
    },
  };
}

function wrapRes(res, reqRef, pathname) {
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (obj) => {
    if (
      obj &&
      typeof obj === 'object' &&
      !Array.isArray(obj) &&
      obj.ok === true &&
      pathname.startsWith('/api/') &&
      !pathname.includes('openapi') &&
      pathname !== '/api/compile-preview' &&
      pathname !== '/api/unlock-status' &&
      pathname !== '/api/download-pack' &&
      pathname !== '/api/paypal-stats'
    ) {
      obj.next_steps_fix = buildApiNextStepsFix(reqRef.query?.action || '', obj, reqRef);
    }
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.end(JSON.stringify(obj));
  };
  return res;
}

export async function requestHandler(req, res) {
  const u = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  req.query = Object.fromEntries(u.searchParams.entries());
  wrapRes(res, req, u.pathname);

  if (req.method === 'POST') {
    const chunks = [];
    let bytes = 0;
    for await (const c of req) {
      bytes += c.length;
      if (bytes > 512 * 1024) { res.status(413).json({ ok: false, error: 'Payload too large' }); return; }
      chunks.push(c);
    }
    req.body = Buffer.concat(chunks).toString('utf-8');
  }

  if (u.pathname === '/health') {
    res.status(200).json({ ok: true, service: 'lumastudio-api-hub', version: '2.0.0', features: ['rapidapi-12', 'storedoctor-compiler', 'paypal-ipn', 'subscriptions-mrr', 'viral-vs-battle', 'svg-badges', 'pseo-directory'] });
    return;
  }

  if (u.pathname === '/2e6b84a1f9c34d72b05e3a94c8d17f6b.txt') {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('2e6b84a1f9c34d72b05e3a94c8d17f6b');
    return;
  }

  if (u.pathname === '/robots.txt') {
    const base = getRequestBaseUrl(req);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end(
      [
        'User-agent: *',
        'Allow: /',
        '',
        'User-agent: OAI-SearchBot',
        'Allow: /',
        '',
        'User-agent: GPTBot',
        'Allow: /',
        '',
        'User-agent: ChatGPT-User',
        'Allow: /',
        '',
        'User-agent: PerplexityBot',
        'Allow: /',
        '',
        'User-agent: ClaudeBot',
        'Allow: /',
        '',
        'User-agent: Google-Extended',
        'Allow: /',
        '',
        `Sitemap: ${base}/sitemap.xml`,
      ].join('\n') + '\n',
    );
    return;
  }

  if (u.pathname === '/llms.txt') {
    const base = getRequestBaseUrl(req);
    const tracked = getTrackedDomains().slice(0, 30);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end(
      [
        '# StoreDoctor AI by LunaStudio',
        '',
        '> Automated Shopify OS 2.0 compliance compiler and 48-hour turnkey engineering for Google Merchant Center (GMC) JSON-LD, ChatGPT Shopping (/llms.txt GEO), and EU EAA / WCAG 2.2 AA accessibility.',
        '',
        '## Core Products & Pricing',
        `- [Live Store Scanner & 4-File Auto-Compiler ($29 One-Time)](${base}/): Compiles custom /llms.txt, GMC OfferShippingDetails & MerchantReturnPolicy JSON-LD, and WCAG 2.2 AA Liquid code for any Shopify store in 5 seconds.`,
        `- [48h Turnkey Duplicate-Theme Sprint ($250 Flat)](${base}/sprint): Done-for-you OS 2.0 Liquid implementation & QA on an unpublished copy under NDA with a 100% Working-Code Guarantee (Payoneer USD ACH or Card/PayPal).`,
        `- [Weekly Store Watchdog ($39/mo) & Agency Unlimited ($199/mo)](${base}/sprint#pricing): Continuous compliance monitoring for single stores or up to 25 agency client storefronts + REST API.`,
        `- [Public Audited Store Directory (100+ Brands)](${base}/directory): Live ChatGPT Shopping, GMC Schema, and EU EAA scores.`,
        `- [OpenAPI 3.0.3 REST Specification](${base}/api/openapi.json): 12 zero-browser audit endpoints (Shopify, GEO, SEO, DNS/DMARC, Security Headers, Contact Extraction).`,
        '- [LunaStudio Apify Store (25 Cloud Actors)](https://apify.com/lunastudio): Pay-Per-Event web audit, job-board, GitHub, and e-commerce data APIs.',
        '- [LunaStudio Tools & Local-First Apps Hub](https://matiascorrea2024-star.github.io/lumastudio-seo-tools/): VeilMark, A11yBrief, ClauseDiff, ScopeMint, and free SEO/n8n calculators.',
        '',
        '## Sample Live Store Audits',
        ...tracked.map((d) => `- [${d} Live Audit Report](${base}/report/${encodeURIComponent(d)})`),
        '',
        '## Contact',
        '- Engineering Lead: Matias Correa (LunaStudio) — matiascorrea2024@gmail.com',
      ].join('\n') + '\n',
    );
    return;
  }

  // --- StoreDoctor AI v2.0 Viral & Monetization Endpoints ---
  if (u.pathname === '/api/compile-preview') {
    const raw = req.query.domain || req.query.url || '';
    if (!raw) { res.status(400).json({ ok: false, error: 'Missing domain or url parameter' }); return; }
    try {
      const compiled = await compileDomainFixPack(raw);
      const base = getRequestBaseUrl(req);
      const links = buildPayPalLinks(compiled.domain, base);
      res.status(200).json({
        ...stripFullFiles(compiled),
        reportUrl: `${base}/report/${encodeURIComponent(compiled.domain)}`,
        badgeUrl: `${base}/badge/${encodeURIComponent(compiled.domain)}.svg`,
        unlockLinks: links,
      });
    } catch (err) {
      res.status(400).json({ ok: false, error: err?.message || 'Compilation failed' });
    }
    return;
  }

  if (u.pathname === '/api/request-sprint' && req.method === 'POST') {
    const body = typeof req.body === 'object' && req.body !== null ? req.body : {};
    const email = String(body.work_email || '').trim().toLowerCase().slice(0, 140);
    const domain = String(body.domain || '').trim().toLowerCase().replace(/^https?:\/\//i, '').split('/')[0].slice(0, 120);
    if (!email || !email.includes('@') || !domain) {
      res.status(400).json({ ok: false, error: 'Valid work_email and domain are required' });
      return;
    }
    const payload = {
      work_email: email,
      name: String(body.name || '').trim().slice(0, 100),
      domain,
      rail: String(body.scope || body.rail || 'Free Duplicate-Theme Preview -> $250 Full Sprint').slice(0, 140),
      scope: String(body.scope || body.rail || '').slice(0, 140),
      notes: String(body.notes || '').trim().slice(0, 400),
      page: String(body.page || '/origin').slice(0, 120),
    };
    const fallbackLeadId = 'SPR-' + Date.now().toString(36).toUpperCase();
    console.log(JSON.stringify({ event: 'origin_sprint_lead_received', leadId: fallbackLeadId, ...payload }));
    try {
      const edgeResp = await fetch('https://storedoctor.storedoctor-ai.workers.dev/api/request-sprint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': 'StoreDoctor-Origin-Relay/2.0' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000),
      });
      if (edgeResp.ok) {
        const d = await edgeResp.json();
        if (d && d.ok) {
          res.status(200).json(d);
          return;
        }
      }
    } catch (_err) {
      // Fall back to logged origin confirmation so prospects never hit 404/500
    }
    res.status(200).json({ ok: true, leadId: fallbackLeadId, domain, work_email: email, relay: 'origin-logged' });
    return;
  }

  if (u.pathname === '/api/paypal-ipn' && req.method === 'POST') {
    // Acknowledge 200 immediately per PayPal IPN protocol, then verify asynchronously
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('IPN_ACK');
    handlePayPalIpn(req.body || '').catch((e) => console.error('IPN error:', e?.message));
    return;
  }

  if (u.pathname === '/api/unlock-status') {
    const d = req.query.domain || '';
    const n = req.query.nonce || '';
    res.status(200).json(checkNonceStatus(d, n));
    return;
  }

  if (u.pathname === '/api/paypal-stats') {
    res.status(200).json(getPayPalStats());
    return;
  }

  if (u.pathname === '/api/download-pack') {
    const d = normalizeDomainOnly(req.query.domain || '');
    const txn = req.query.txn || '';
    const sig = req.query.sig || '';
    if (!d || !verifyUnlockToken(d, txn, sig)) {
      res.status(403).json({ ok: false, error: 'Invalid or missing cryptographic unlock signature' });
      return;
    }
    try {
      const compiled = await compileDomainFixPack(d);
      const files = compiled._fullFiles;
      if (req.query.format === 'markdown') {
        const md = Object.entries(files)
          .map(([name, body]) => `================================================================\nFILE: ${name}\n================================================================\n\n${body}\n`)
          .join('\n\n');
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="storedoctor-${d}-fixpack.md"`);
        res.end(md);
        return;
      }
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="storedoctor-${d}-fixpack.json"`);
      res.end(JSON.stringify({ ok: true, domain: d, txnId: txn, brandName: compiled.brandName, files }, null, 2));
    } catch (err) {
      res.status(500).json({ ok: false, error: err?.message || 'Download generation failed' });
    }
    return;
  }

  if (u.pathname.startsWith('/deal/')) {
    const rawDomain = decodeURIComponent(u.pathname.slice('/deal/'.length)).replace(/\/+$/, '');
    try {
      const compiled = await compileDomainFixPack(rawDomain);
      const base = getRequestBaseUrl(req);
      const links = buildPayPalLinks(compiled.domain, base, req.query.nonce || undefined);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(renderDealRoomHtml(compiled, links, base));
    } catch (err) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(`Invalid deal domain: ${err?.message || rawDomain}`);
    }
    return;
  }

  if (u.pathname.startsWith('/report/')) {
    const rawDomain = decodeURIComponent(u.pathname.slice('/report/'.length)).replace(/\/+$/, '');
    try {
      const compiled = await compileDomainFixPack(rawDomain);
      const base = getRequestBaseUrl(req);
      const links = buildPayPalLinks(compiled.domain, base, req.query.nonce || undefined);
      const html = renderReportHtml(compiled, links, { paid: req.query.paid === '1', nonce: req.query.nonce || '' }, base);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(html);
    } catch (err) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(`Invalid domain: ${err?.message || rawDomain}`);
    }
    return;
  }

  if (u.pathname.startsWith('/vs/')) {
    const parts = u.pathname.slice('/vs/'.length).split('/').filter(Boolean).map(decodeURIComponent);
    if (parts.length < 2) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Use /vs/<domainA>/<domainB>');
      return;
    }
    try {
      const [cA, cB] = await Promise.all([compileDomainFixPack(parts[0]), compileDomainFixPack(parts[1])]);
      const base = getRequestBaseUrl(req);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(renderBattleHtml(cA, cB, base));
    } catch (err) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end(`Battle failed: ${err?.message}`);
    }
    return;
  }

  if (u.pathname.startsWith('/badge/') && u.pathname.endsWith('.svg')) {
    const rawDomain = decodeURIComponent(u.pathname.slice('/badge/'.length, -4));
    try {
      const compiled = await compileDomainFixPack(rawDomain);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.end(renderBadgeSvg(compiled.domain, compiled.beforeScore, compiled.issues?.length ?? 1));
    } catch (_err) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.end(renderBadgeSvg(rawDomain || 'store', 0));
    }
    return;
  }

  if (u.pathname === '/sprint' || u.pathname === '/shield') {
    const base = getRequestBaseUrl(req);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(renderSprintHtml(base));
    return;
  }

  if (u.pathname === '/directory') {
    const base = getRequestBaseUrl(req);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(renderDirectoryHtml(getTrackedDomains(), base));
    return;
  }

  if (u.pathname === '/sitemap.xml') {
    const base = getRequestBaseUrl(req);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.end(renderSitemapXml(getTrackedDomains(), base));
    return;
  }

  // --- Existing 12 RapidAPI REST Endpoints (100% Preserved) ---
  const ROUTE_TO_ACTION = {
    '/api/audit-shopify': 'audit-shopify',
    '/api/audit-seo': 'audit-seo',
    '/api/audit-geo': 'audit-geo',
    '/api/audit-dns': 'audit-dns',
    '/api/detect-tech': 'detect-tech',
    '/api/full-audit': 'full-audit',
    '/api/redact-pii': 'redact-pii',
    '/api/restore-pii': 'restore-pii',
    '/api/calc-fees': 'calc-fees',
    '/api/extract-contacts': 'extract-contacts',
    '/api/url-to-markdown': 'url-to-markdown',
    '/api/audit-headers': 'audit-headers',
    '/api/extract-products': 'extract-products',
  };
  if (ROUTE_TO_ACTION[u.pathname]) {
    req.query.action = ROUTE_TO_ACTION[u.pathname];
    return runHandler(req, res);
  }
  if (u.pathname === '/api/run') return runHandler(req, res);
  if (u.pathname === '/api/openapi' || u.pathname === '/api/openapi.json') return openapiHandler(req, res);
  if (u.pathname === '/' || u.pathname === '/index.html') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(INDEX_HTML);
    return;
  }
  res.status(404).json({ ok: false, error: 'Not found' });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = http.createServer(requestHandler);
  server.listen(PORT, '0.0.0.0', () => console.log(`StoreDoctor AI / LumaStudio API Hub v2.0.0 listening on 0.0.0.0:${PORT}`));
}
