import {
  auditSeoMetaRobots,
  auditShopifyStore,
  auditGeoLlmsTxt,
  auditDnsEmailAuth,
  detectTechStack,
  redactPii,
  restorePii,
  calcPaymentFees,
} from '../lib/tools.js';
import {
  extractContacts,
  urlToMarkdown,
  auditSecurityHeaders,
  extractProducts,
} from '../lib/extras.js';

function checkRapidSecret(req) {
  const expected = process.env.RAPIDAPI_PROXY_SECRET;
  if (!expected) return true;
  const got = req.headers['x-rapidapi-proxy-secret'] || '';
  return got === expected;
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body.trim()) {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return {};
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!checkRapidSecret(req)) return res.status(403).json({ ok: false, error: 'Unauthorized proxy secret' });

  const action = String((req.query && req.query.action) || 'health').toLowerCase();
  const body = await readBody(req);
  const url = body.url || (req.query && req.query.url) || '';
  const domain = body.domain || (req.query && req.query.domain) || '';

  try {
    if (action === 'health') {
      return res.status(200).json({
        ok: true,
        service: 'LumaStudio Unified Audit & Intelligence API',
        version: '1.0.0',
        endpoints: [
          '/api/run?action=audit-shopify&url=...',
          '/api/run?action=audit-seo&url=...',
          '/api/run?action=audit-geo&url=...',
          '/api/run?action=audit-dns&domain=...',
          '/api/run?action=detect-tech&url=...',
          '/api/run?action=full-audit&url=...',
          '/api/run?action=redact-pii (POST)',
          '/api/run?action=calc-fees&platform=stripe_us&amount=100',
          '/api/openapi',
        ],
      });
    }

    if (action === 'audit-seo') {
      if (!url) return res.status(400).json({ ok: false, error: 'Missing url parameter' });
      return res.status(200).json(await auditSeoMetaRobots({ url, checkRobots: true }));
    }

    if (action === 'audit-shopify') {
      if (!url) return res.status(400).json({ ok: false, error: 'Missing url parameter' });
      return res.status(200).json(await auditShopifyStore({ url }));
    }

    if (action === 'audit-geo') {
      if (!url) return res.status(400).json({ ok: false, error: 'Missing url parameter' });
      return res.status(200).json(await auditGeoLlmsTxt({ url }));
    }

    if (action === 'audit-dns') {
      const target = domain || url;
      if (!target) return res.status(400).json({ ok: false, error: 'Missing domain parameter' });
      return res.status(200).json(await auditDnsEmailAuth({ domain: target }));
    }

    if (action === 'detect-tech') {
      if (!url) return res.status(400).json({ ok: false, error: 'Missing url parameter' });
      return res.status(200).json(await detectTechStack({ url }));
    }

    if (action === 'full-audit') {
      if (!url) return res.status(400).json({ ok: false, error: 'Missing url parameter' });
      const cleanHost = url.replace(/^https?:\/\//i, '').split('/')[0];
      const [shopify, geo, dns, tech] = await Promise.all([
        auditShopifyStore({ url }).catch((e) => ({ ok: false, error: e.message })),
        auditGeoLlmsTxt({ url }).catch((e) => ({ ok: false, error: e.message })),
        auditDnsEmailAuth({ domain: cleanHost }).catch((e) => ({ ok: false, error: e.message })),
        detectTechStack({ url }).catch((e) => ({ ok: false, error: e.message })),
      ]);
      return res.status(200).json({
        ok: Boolean(shopify.ok || geo.ok || dns.ok),
        target: url,
        auditedAt: new Date().toISOString(),
        shopifyGmcEaa: shopify,
        geoAiReadiness: geo,
        dnsDeliverability: dns,
        techStack: tech,
      });
    }

    if (action === 'redact-pii') {
      const text = body.text || (req.query && req.query.text) || '';
      if (!text) return res.status(400).json({ ok: false, error: 'Missing text field' });
      return res.status(200).json(redactPii({ text, customTerms: body.customTerms || [] }));
    }

    if (action === 'restore-pii') {
      return res.status(200).json(restorePii({ text: body.text || '', vault: body.vault || {} }));
    }

    if (action === 'calc-fees') {
      const platform = body.platform || (req.query && req.query.platform) || 'stripe_us';
      const amount = Number(body.amount ?? (req.query && req.query.amount) ?? 100);
      const mode = body.mode || (req.query && req.query.mode) || 'forward';
      const cogs = Number(body.cogs ?? (req.query && req.query.cogs) ?? 0);
      return res.status(200).json(calcPaymentFees({ platform, amount, mode, cogs }));
    }

    if (action === 'extract-contacts') {
      if (!url) return res.status(400).json({ ok: false, error: 'Missing url parameter' });
      return res.status(200).json(await extractContacts({ url }));
    }

    if (action === 'url-to-markdown') {
      if (!url) return res.status(400).json({ ok: false, error: 'Missing url parameter' });
      const maxChars = Number(body.maxChars ?? (req.query && req.query.maxChars) ?? 15000);
      return res.status(200).json(await urlToMarkdown({ url, maxChars }));
    }

    if (action === 'audit-headers') {
      if (!url) return res.status(400).json({ ok: false, error: 'Missing url parameter' });
      return res.status(200).json(await auditSecurityHeaders({ url }));
    }

    if (action === 'extract-products') {
      if (!url) return res.status(400).json({ ok: false, error: 'Missing url parameter' });
      const limit = Number(body.limit ?? (req.query && req.query.limit) ?? 20);
      return res.status(200).json(await extractProducts({ url, limit }));
    }

    return res.status(404).json({ ok: false, error: `Unknown action: ${action}` });
  } catch (err) {
    const msg = err && err.message ? err.message : 'Internal error';
    const status = /invalid parameter|invalid or blocked|missing /i.test(msg) ? 400 : 500;
    return res.status(status).json({ ok: false, error: msg });
  }
}
