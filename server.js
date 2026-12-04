import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import runHandler from './api/run.js';
import openapiHandler from './api/openapi.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const INDEX_HTML = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf-8');

function buildApiNextStepsFix(action, obj) {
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
  return {
    status: action === 'extract-contacts' ? 'pipeline_integration_available' : (issuesCount > 0 ? 'remediation_recommended' : 'monitoring_recommended'),
    detected_issues: issuesCount,
    engineering_scope: scopes[action] || 'Full-stack WCAG 2.2 AA, Technical SEO/GEO, n8n reliability, and Shopify Liquid code remediation.',
    turnkey_priority_sprint: {
      sla: '24_to_48_hours',
      white_label_agency_ready: true,
      payment_rails: 'USD ACH / Corporate Card (Payoneer Invoice)',
      brief_and_booking_url: 'https://matiascorrea2024-star.github.io/lumastudio-seo-tools/shopify-shield.html',
    },
    marketplace_escrow_option: {
      platform: 'Fiverr',
      tiers_usd: [45, 125, 295],
      checkout_url: 'https://www.fiverr.com/matiascorreaxls/fix-shopify-wcag-and-eu-eaa-accessibility-bugs',
    },
  };
}

function wrapRes(res, reqRef, pathname) {
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (obj) => {
    if (obj && typeof obj === 'object' && !Array.isArray(obj) && obj.ok === true && pathname.startsWith('/api/') && !pathname.includes('openapi')) {
      obj.next_steps_fix = buildApiNextStepsFix(reqRef.query?.action || '', obj);
    }
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.end(JSON.stringify(obj));
  };
  return res;
}

const server = http.createServer(async (req, res) => {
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
    res.status(200).json({ ok: true, service: 'lumastudio-api-hub', version: '1.2.1' });
    return;
  }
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
});

server.listen(PORT, '0.0.0.0', () => console.log(`LumaStudio API Hub listening on 0.0.0.0:${PORT}`));
