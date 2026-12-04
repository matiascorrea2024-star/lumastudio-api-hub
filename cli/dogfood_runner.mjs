#!/usr/bin/env node
/**
 * LunaStudio Internal Dogfood Runner (Zero-Cost Local Bridge)
 * Exposes our own production auditors & extractors (lumastudio-api-hub/lib/)
 * directly to OMEGA Motors 1, 2 & 3 with $0 cloud/Apify overhead.
 *
 * Usage:
 *   node dogfood_runner.mjs enrich <domain>
 *   node dogfood_runner.mjs full-audit <domain>
 */
import {
  auditSeoMetaRobots,
  auditShopifyStore,
  auditGeoLlmsTxt,
  auditDnsEmailAuth,
  detectTechStack,
  calcPaymentFees,
} from '../lib/tools.js';
import {
  extractContacts,
  auditSecurityHeaders,
} from '../lib/extras.js';

const cmd = String(process.argv[2] || '').toLowerCase();
const rawTarget = String(process.argv[3] || '').trim();

if (!cmd || !rawTarget) {
  console.error(JSON.stringify({ ok: false, error: 'Usage: node dogfood_runner.mjs <enrich|full-audit> <domain>' }));
  process.exit(1);
}

const cleanDomain = rawTarget.replace(/^https?:\/\//i, '').split('/')[0].toLowerCase();
const targetUrl = `https://${cleanDomain}`;

async function runEnrich() {
  const [contacts, dns, tech] = await Promise.all([
    extractContacts({ url: targetUrl }).catch((e) => ({ ok: false, error: e.message })),
    auditDnsEmailAuth({ domain: cleanDomain }).catch((e) => ({ ok: false, error: e.message })),
    detectTechStack({ url: targetUrl }).catch((e) => ({ ok: false, error: e.message })),
  ]);

  const emails = Array.isArray(contacts.emails) ? contacts.emails : [];
  const socials = contacts.socials || {};
  const mxRecords = dns.mxRecords || dns.mx || [];
  const hasMx = Boolean(dns.hasMx || (Array.isArray(mxRecords) && mxRecords.length > 0) || dns.ok);

  return {
    ok: true,
    domain: cleanDomain,
    emails,
    socials,
    tech_stack: Array.isArray(tech.technologies)
      ? tech.technologies.map((t) => (typeof t === 'string' ? t : t.name)).filter(Boolean)
      : (Array.isArray(contacts.techStack) ? contacts.techStack : []),
    has_mx: hasMx,
    spf_present: Boolean(dns.spf?.present ?? dns.hasSpf ?? dns.spfRecord),
    dmarc_policy: dns.dmarc?.policy || dns.dmarcPolicy || (dns.dmarc?.present ? 'present' : 'missing'),
    dns_score: dns.score ?? null,
  };
}

async function runFullAudit() {
  const [shopify, geo, seo, dns, headers] = await Promise.all([
    auditShopifyStore({ url: targetUrl }).catch((e) => ({ ok: false, error: e.message })),
    auditGeoLlmsTxt({ url: targetUrl }).catch((e) => ({ ok: false, error: e.message })),
    auditSeoMetaRobots({ url: targetUrl, checkRobots: true }).catch((e) => ({ ok: false, error: e.message })),
    auditDnsEmailAuth({ domain: cleanDomain }).catch((e) => ({ ok: false, error: e.message })),
    auditSecurityHeaders({ url: targetUrl }).catch((e) => ({ ok: false, error: e.message })),
  ]);

  const evidence = [];

  // 1) AI Search GEO (/llms.txt & AI bots)
  const hasLlms = Boolean(geo.llmsTxt?.exists ?? geo.hasLlmsTxt);
  if (!hasLlms) {
    evidence.push(`/llms.txt returns 404 (ChatGPT Shopping & Perplexity cannot index a structured catalog manifest)`);
  }
  const blockedBots = geo.robotsTxt?.blockedAiBots || geo.blockedAiBots || [];
  if (Array.isArray(blockedBots) && blockedBots.length > 0) {
    evidence.push(`robots.txt blocks AI shopping crawlers (${blockedBots.slice(0, 3).join(', ')})`);
  }

  // 2) Shopify GMC / EAA findings
  const shopIssues = Array.isArray(shopify.issues) ? shopify.issues : (Array.isArray(shopify.findings) ? shopify.findings : []);
  for (const iss of shopIssues.slice(0, 2)) {
    const txt = typeof iss === 'string' ? iss : (iss.message || iss.title || '');
    if (txt && !evidence.some((e) => e.toLowerCase().includes(txt.slice(0, 20).toLowerCase()))) {
      evidence.push(txt);
    }
  }

  // 3) DNS Email Deliverability (SPF/DMARC)
  const dmarcPol = dns.dmarc?.policy || dns.dmarcPolicy || '';
  if (!dns.dmarc?.present && !dmarcPol) {
    evidence.push(`No DMARC TXT record at _dmarc.${cleanDomain} (spoofing/deliverability risk)`);
  } else if (String(dmarcPol).toLowerCase() === 'none') {
    evidence.push(`DMARC policy is p=none (monitoring only — not enforcing against domain spoofing)`);
  }

  // 4) Security Headers
  const rawMissingHdrs = Array.isArray(headers.missing) ? headers.missing : (Array.isArray(headers.missingHeaders) ? headers.missingHeaders : []);
  const missingHdrs = rawMissingHdrs.map((h) => (typeof h === 'string' ? h : (h?.header || h?.name || ''))).filter(Boolean);
  if (missingHdrs.length >= 2) {
    evidence.push(`Missing HTTP security headers (${missingHdrs.slice(0, 3).join(', ')})`);
  }

  // 5) Penny-exact payment fee math via our own calcPaymentFees tool
  const fee29Paypal = calcPaymentFees({ platform: 'paypal_intl', amount: 29, mode: 'forward', cogs: 0 });
  const fee250Paypal = calcPaymentFees({ platform: 'paypal_intl', amount: 250, mode: 'forward', cogs: 0 });

  return {
    ok: true,
    domain: cleanDomain,
    audited_at_utc: new Date().toISOString(),
    scores: {
      shopify_gmc_eaa: shopify.score ?? null,
      geo_ai_readiness: geo.score ?? null,
      seo_meta_robots: seo.score ?? null,
      dns_deliverability: dns.score ?? null,
      security_headers: headers.score ?? null,
    },
    has_llms_txt: hasLlms,
    has_robots_txt: Boolean(seo.robotsTxt?.exists ?? geo.robotsTxt?.exists ?? true),
    dmarc_policy: dmarcPol || (dns.dmarc?.present ? 'present' : 'missing'),
    spf_present: Boolean(dns.spf?.present ?? dns.hasSpf ?? dns.spfRecord),
    missing_security_headers: missingHdrs,
    evidence_bullets: evidence.slice(0, 4),
    fee_math: {
      pack_29_paypal: fee29Paypal,
      sprint_250_paypal: fee250Paypal,
    },
  };
}

try {
  const out = cmd === 'enrich' ? await runEnrich() : await runFullAudit();
  console.log(JSON.stringify(out, null, 2));
} catch (err) {
  console.error(JSON.stringify({ ok: false, error: err?.message || String(err) }));
  process.exit(1);
}
