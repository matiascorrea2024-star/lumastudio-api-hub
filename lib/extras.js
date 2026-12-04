import { safeFetch, normalizePublicUrl } from './tools.js';

const JUNK_EMAIL_RE = /(noreply|no-reply|donotreply|example\.com|sentry\.io|wixpress\.com|schema\.org|w3\.org|\.(png|jpg|jpeg|gif|svg|webp|css|js)$)/i;

function decodeEntities(str) {
  return String(str || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&#x2F;/gi, '/');
}

function extractContactsFromHtml(html) {
  const rawEmails = html.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,12}/g) || [];
  const emails = [...new Set(rawEmails.map((e) => e.toLowerCase()).filter((e) => !JUNK_EMAIL_RE.test(e) && e.length <= 80))].slice(0, 20);

  const mailtos = [...html.matchAll(/mailto:([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,12})/gi)].map((m) => m[1].toLowerCase());
  for (const e of mailtos) {
    if (!JUNK_EMAIL_RE.test(e) && !emails.includes(e)) emails.unshift(e);
  }

  const telMatches = [...html.matchAll(/tel:([+\d\s().-]{7,24})/gi)].map((m) => m[1].trim());
  const phones = [...new Set(telMatches)].slice(0, 10);

  const socials = {};
  const patterns = {
    linkedin: /https?:\/\/(?:www\.)?linkedin\.com\/(?:company|in)\/[A-Za-z0-9._%-]+/i,
    x: /https?:\/\/(?:www\.)?(?:twitter\.com|x\.com)\/[A-Za-z0-9_]{2,30}/i,
    instagram: /https?:\/\/(?:www\.)?instagram\.com\/[A-Za-z0-9._]{2,30}/i,
    github: /https?:\/\/(?:www\.)?github\.com\/[A-Za-z0-9_.-]{2,40}/i,
    youtube: /https?:\/\/(?:www\.)?youtube\.com\/(?:@|channel\/|c\/)[A-Za-z0-9._-]+/i,
    facebook: /https?:\/\/(?:www\.)?facebook\.com\/[A-Za-z0-9._-]{2,50}/i,
  };
  for (const [k, re] of Object.entries(patterns)) {
    const m = html.match(re);
    if (m) socials[k] = m[0];
  }
  return { emails: emails.slice(0, 20), phones, socials };
}

export async function extractContacts({ url }) {
  const { resp, finalUrl, text } = await safeFetch(url, { timeoutMs: 12000 });
  const main = extractContactsFromHtml(text || '');
  let contactPageChecked = null;

  if (main.emails.length === 0) {
    const base = new URL(finalUrl).origin;
    const contactLinkMatch = (text || '').match(/href=["']([^"']*contact[^"']*)["']/i);
    const candidate = contactLinkMatch ? normalizePublicUrl(contactLinkMatch[1], finalUrl) : `${base}/contact`;
    if (candidate && candidate !== finalUrl) {
      try {
        const sub = await safeFetch(candidate, { timeoutMs: 7000 });
        if (sub.resp.status < 400 && sub.text) {
          contactPageChecked = sub.finalUrl;
          const extra = extractContactsFromHtml(sub.text);
          main.emails = [...new Set([...main.emails, ...extra.emails])].slice(0, 20);
          main.phones = [...new Set([...main.phones, ...extra.phones])].slice(0, 10);
          main.socials = { ...extra.socials, ...main.socials };
        }
      } catch (_e) {}
    }
  }

  return {
    ok: true,
    httpStatus: resp.status,
    finalUrl,
    contactPageChecked,
    emailCount: main.emails.length,
    emails: main.emails,
    phones: main.phones,
    socials: main.socials,
  };
}

export async function urlToMarkdown({ url, maxChars = 15000 }) {
  const { resp, finalUrl, text } = await safeFetch(url, { timeoutMs: 12000 });
  const html = text || '';
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)
    || html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);

  const title = decodeEntities((titleMatch ? titleMatch[1] : '').replace(/\s+/g, ' ').trim());
  const description = decodeEntities((descMatch ? descMatch[1] : '').replace(/\s+/g, ' ').trim());

  let body = (html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)
    || html.match(/<article[^>]*>([\s\S]*?)<\/article>/i)
    || html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)
    || [null, html])[1];

  body = body
    .replace(/<(script|style|noscript|svg|iframe|nav|footer|header|aside|form)[^>]*>[\s\S]*?<\/\1>/gi, '\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '\n# $1\n')
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n## $1\n')
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n### $1\n')
    .replace(/<h[4-6][^>]*>([\s\S]*?)<\/h[4-6]>/gi, '\n#### $1\n')
    .replace(/<a[^>]+href=["'](https?:\/\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)')
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '\n- $1')
    .replace(/<(p|div|section|br|tr)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');

  let md = decodeEntities(body)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const limit = Math.max(500, Math.min(Number(maxChars) || 15000, 50000));
  const truncated = md.length > limit;
  if (truncated) md = md.slice(0, limit) + '\n\n...[truncated]';

  const words = md ? md.split(/\s+/).filter(Boolean).length : 0;
  return {
    ok: true,
    httpStatus: resp.status,
    finalUrl,
    title,
    description,
    wordCount: words,
    estimatedTokens: Math.ceil(md.length / 4),
    truncated,
    markdown: md,
  };
}

export async function auditSecurityHeaders({ url }) {
  const { resp, finalUrl } = await safeFetch(url, { method: 'GET', timeoutMs: 12000, maxBytes: 16384 });
  const h = (name) => resp.headers.get(name) || null;
  const isHttps = finalUrl.startsWith('https://');

  const checks = [
    { header: 'strict-transport-security', weight: 20, value: h('strict-transport-security'), fix: 'Add Strict-Transport-Security: max-age=31536000; includeSubDomains; preload' },
    { header: 'content-security-policy', weight: 25, value: h('content-security-policy'), fix: "Add Content-Security-Policy with default-src 'self' and explicit script/connect allowlists" },
    { header: 'x-frame-options', weight: 15, value: h('x-frame-options'), fix: 'Add X-Frame-Options: DENY or SAMEORIGIN (or frame-ancestors in CSP)' },
    { header: 'x-content-type-options', weight: 15, value: h('x-content-type-options'), fix: 'Add X-Content-Type-Options: nosniff' },
    { header: 'referrer-policy', weight: 10, value: h('referrer-policy'), fix: 'Add Referrer-Policy: strict-origin-when-cross-origin' },
    { header: 'permissions-policy', weight: 10, value: h('permissions-policy'), fix: 'Add Permissions-Policy restricting camera, microphone, geolocation' },
    { header: 'cross-origin-opener-policy', weight: 5, value: h('cross-origin-opener-policy'), fix: 'Add Cross-Origin-Opener-Policy: same-origin' },
  ];

  let score = isHttps ? 0 : -20;
  const missing = [];
  const present = {};
  for (const c of checks) {
    if (c.value) {
      score += c.weight;
      present[c.header] = c.value;
    } else {
      missing.push({ header: c.header, weight: c.weight, recommendation: c.fix });
    }
  }
  score = Math.max(0, Math.min(100, score));
  const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 55 ? 'C' : score >= 35 ? 'D' : 'F';

  return {
    ok: true,
    httpStatus: resp.status,
    finalUrl,
    https: isHttps,
    securityScore: score,
    grade,
    server: h('server'),
    poweredBy: h('x-powered-by'),
    presentHeaders: present,
    missingHeaders: missing,
  };
}

export async function extractProducts({ url, limit = 20 }) {
  const maxItems = Math.max(1, Math.min(Number(limit) || 20, 50));
  const normalized = normalizePublicUrl(url);
  if (!normalized) throw new Error('Invalid or blocked URL');
  const origin = new URL(normalized).origin;

  // 1) Try Shopify /products.json first (fast, structured)
  try {
    const sh = await safeFetch(`${origin}/products.json?limit=${maxItems}`, { timeoutMs: 8000 });
    if (sh.resp.status === 200 && sh.text && sh.text.trim().startsWith('{')) {
      const parsed = JSON.parse(sh.text);
      if (Array.isArray(parsed.products) && parsed.products.length > 0) {
        const products = parsed.products.slice(0, maxItems).map((p) => {
          const v0 = (p.variants && p.variants[0]) || {};
          return {
            id: p.id,
            title: p.title,
            handle: p.handle,
            url: `${origin}/products/${p.handle}`,
            vendor: p.vendor,
            productType: p.product_type,
            price: v0.price ? Number(v0.price) : null,
            compareAtPrice: v0.compare_at_price ? Number(v0.compare_at_price) : null,
            available: Boolean(v0.available),
            sku: v0.sku || null,
            variantCount: (p.variants || []).length,
            image: (p.images && p.images[0] && p.images[0].src) || null,
          };
        });
        return { ok: true, source: 'shopify_products_json', origin, count: products.length, products };
      }
    }
  } catch (_e) {}

  // 2) Fallback: parse JSON-LD Product / ItemList from target URL
  const { resp, finalUrl, text } = await safeFetch(normalized, { timeoutMs: 12000 });
  const products = [];
  const ldMatches = [...(text || '').matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const m of ldMatches) {
    try {
      const obj = JSON.parse(m[1].trim());
      const nodes = Array.isArray(obj) ? obj : (Array.isArray(obj['@graph']) ? obj['@graph'] : [obj]);
      for (const n of nodes) {
        if (!n || typeof n !== 'object') continue;
        const t = String(n['@type'] || '').toLowerCase();
        if (t.includes('product')) {
          const offer = Array.isArray(n.offers) ? n.offers[0] : (n.offers || {});
          products.push({
            title: n.name || null,
            url: n.url || finalUrl,
            sku: n.sku || null,
            brand: (typeof n.brand === 'object' ? n.brand?.name : n.brand) || null,
            price: offer.price !== undefined ? Number(offer.price) : null,
            currency: offer.priceCurrency || null,
            availability: offer.availability || null,
            image: Array.isArray(n.image) ? n.image[0] : (n.image || null),
          });
        }
      }
    } catch (_e) {}
  }

  return {
    ok: true,
    httpStatus: resp.status,
    source: 'json_ld',
    finalUrl,
    count: products.slice(0, maxItems).length,
    products: products.slice(0, maxItems),
  };
}
