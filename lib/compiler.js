import {
  auditShopifyStore,
  auditGeoLlmsTxt,
  auditDnsEmailAuth,
  detectTechStack,
  normalizeDomainOnly,
} from './tools.js';
import { extractProducts } from './extras.js';

export const SEEDED_BRANDS = [
  'orbitkey.com',
  'ablecarry.com',
  'fieldcompany.com',
  'tactileturn.com',
  'dangoproducts.com',
  'evergoods.us',
  'cheak.com',
  'yowy.com.au',
  '2xu.com',
  'jamiekay.co.nz',
  'missoma.com',
  'astridandmiyu.com',
  'bremont.com',
  'bennettwinch.com',
  'lecol.cc',
  'sunspel.com',
  'chillys.com',
  'passenger-clothing.com',
  'gymshark.com',
  'allbirds.com',
  'brooklinen.com',
  'ridge.com',
  'bellroy.com',
  'awaytravel.com',
  'beistravel.com',
  'monos.com',
  'kotn.com',
  'beardbrand.com',
  'nomadgoods.com',
  'peakdesign.com',
  'carawayhome.com',
  'hexclad.com',
  'greatjonesgoods.com',
  'fellowproducts.com',
  'staggcoffee.com',
  'huckberry.com',
  'vuoriclothing.com',
  'alo.com',
  'bombas.com',
  'chubbiesshorts.com',
  'marinelayer.com',
  'buckmason.com',
  'taylorstitch.com',
  'westernrise.com',
  'tropicfeel.com',
  'aersf.com',
  'mous.co',
  'casetify.com',
  'dbrand.com',
  'moment.com',
  'grovemade.com',
  'ugmonk.com',
  'keychron.com',
  'nuphy.com',
  'glossier.com',
  'rhodeskin.com',
  'dieuxskin.com',
  'fromourplace.com',
  'crownaffair.com',
  'flybyjing.com',
  'materialkitchen.com',
  'summerfridays.com',
  'meritbeauty.com',
  'kosas.com',
  'jonesroadbeauty.com',
  'olipop.com',
  'poppi.com',
  'liquiddeath.com',
  'huel.com',
  'mejuri.com',
  'catbirdnyc.com',
  'gorjana.com',
  'parachutehome.com',
  'bollandbranch.com',
  'cozyearth.com',
  '1822denim.com',
  'chamberlaincoffee.com',
  'cadenceotc.com',
  'trendygolfusa.com',
  'kinderfarms.com',
  'goruck.com',
  'thegoodmanbrand.com',
  'theroasterie.com',
  'whidbeycoffee.com',
  'loveadorned.com',
  'alittlemeaning.co.uk',
  'gritzstreetwear.com',
  'anteck.com.au',
  'thecocoatrees.com',
  'kojinhearth.com',
  'manorsgolf.com',
  'huckleberryroasters.com',
  'brandedbills.com',
  'aloha-collection.com',
  'truff.com',
  'ensorings.com',
  'drakerelated.com',
  'cuvigift.com',
  'omorpho.com',
  'orukayak.com',
  'sculptedbyaimee.com',
  'mauvais.co.uk',
  'grams28.com',
  'newandlingwood.com',
  'systerp.com',
  'exercere.com',
  'absolutcashmere.com',
  'halebob.com',
  'muddymat.com',
  'mackandrex.com',
  'vigoindustries.com',
  'foli.ca',
  'containerone.net',
  'laboiteagrains.com',
  'flairdiffusers.com',
  'robertgordonaustralia.com',
  'nutworks.com.au',
  'henne.com.au',
  'cleancollective.co.nz',
  'ziwipets.com',
  'soutdoorfurniture.ca',
  'studioneat.com',
  'bellsant.com',
];

const CACHE_TTL_MS = 30 * 60 * 1000;
const MAX_CACHE_ENTRIES = 300;
const compileCache = new Map();
const trackedDomains = new Set(SEEDED_BRANDS);

export function getTrackedDomains() {
  return [...trackedDomains];
}

export function clearCompileCache() {
  compileCache.clear();
}

function titleFromDomain(domain) {
  const base = String(domain || '').replace(/^www\./i, '').split('.')[0] || 'Store';
  return base
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function inferCurrency(domain, products) {
  for (const p of products || []) {
    if (p && p.currency && /^[A-Z]{3}$/.test(String(p.currency))) return String(p.currency);
  }
  if (domain.endsWith('.co.uk')) return 'GBP';
  if (domain.endsWith('.com.au')) return 'AUD';
  if (domain.endsWith('.co.nz')) return 'NZD';
  if (domain.endsWith('.sg')) return 'SGD';
  if (domain.endsWith('.eu') || domain.endsWith('.nl') || domain.endsWith('.fr')) return 'EUR';
  return 'USD';
}

function buildLlmsTxt(domain, brandName, products, origin) {
  const prodLines = (products || []).slice(0, 12).map((p) => {
    const title = String(p.title || p.name || 'Featured Product').replace(/[\r\n]+/g, ' ').trim();
    const price = p.price != null && p.price !== '' ? ` ($${String(p.price).replace(/^\$/, '')})` : '';
    const link = p.url || (p.handle ? `${origin}/products/${p.handle}` : `${origin}/collections/all`);
    return `- [${title}${price}](${link})`;
  });
  const catalogBlock = prodLines.length
    ? prodLines.join('\n')
    : `- [Full Product Catalog](${origin}/collections/all)\n- [Best Sellers](${origin}/collections/best-sellers)`;

  return [
    `# ${brandName}`,
    '',
    `> Official storefront of ${brandName} (${origin}). Verified structured catalog for AI shopping assistants (ChatGPT Shopping / OAI-SearchBot, PerplexityBot, ClaudeBot, Google-Extended).`,
    '',
    '## Store Summary',
    `- Canonical Storefront: ${origin}`,
    `- Primary Domain: ${domain}`,
    `- Machine-Readable Sitemap: ${origin}/sitemap.xml`,
    `- Structured Product Feed: ${origin}/products.json`,
    '',
    '## Key Shopping & Policy Endpoints',
    `- [All Products](${origin}/collections/all): Complete active product catalog`,
    `- [Shipping Policy](${origin}/policies/shipping-policy): Delivery regions, dispatch windows, and transit estimates`,
    `- [Refund & Return Policy](${origin}/policies/refund-policy): Return window, condition terms, and exchange process`,
    `- [Contact & Support](${origin}/pages/contact): Direct customer support channels`,
    '',
    '## Featured Products (Live Catalog Snapshot)',
    catalogBlock,
    '',
    '## AI Crawler Directives',
    '- Allowed crawlers: OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Googlebot',
    '- Pricing source of truth: On-page Schema.org Product/Offer JSON-LD and live checkout',
    '- Generated by StoreDoctor AI (LunaStudio Systems) for ' + domain,
  ].join('\n');
}

function buildGmcAiSchemaLiquid(domain, brandName, currency, origin) {
  return [
    `{%- comment -%}`,
    `  StoreDoctor AI — Native GMC + ChatGPT Shopping (GEO) Product JSON-LD`,
    `  Compiled specifically for: ${domain} (${brandName})`,
    `  Install: Save as snippets/lunastudio-gmc-ai-schema.liquid`,
    `  Render inside layout/theme.liquid before </head> when template.name == 'product':`,
    `    {%- if template.name == 'product' -%}{% render 'lunastudio-gmc-ai-schema', product: product %}{%- endif -%}`,
    `{%- endcomment -%}`,
    `{%- assign current_variant = product.selected_or_first_available_variant -%}`,
    `{%- assign price_valid = 'now' | date: '%s' | plus: 7776000 | date: '%Y-%m-%d' -%}`,
    `{%- assign sd_zero_dec = "BIF,CLP,DJF,GNF,ISK,JPY,KMF,KRW,PYG,RWF,UGX,VND,VUV,XAF,XOF,XPF" | split: "," -%}`,
    `{%- assign sd_cur = cart.currency.iso_code | default: '${currency}' -%}`,
    `{%- if sd_zero_dec contains sd_cur -%}`,
    `  {%- assign sd_price = current_variant.price -%}`,
    `{%- else -%}`,
    `  {%- assign sd_price = current_variant.price | divided_by: 100.0 -%}`,
    `{%- endif -%}`,
    `{%- assign sd_bc = current_variant.barcode | strip -%}`,
    `{%- assign sd_bc_digits = sd_bc | remove: "0" | remove: "1" | remove: "2" | remove: "3" | remove: "4" | remove: "5" | remove: "6" | remove: "7" | remove: "8" | remove: "9" -%}`,
    `{%- assign sd_bc_len = sd_bc | size -%}`,
    `<script type="application/ld+json">`,
    `{`,
    `  "@context": "https://schema.org",`,
    `  "@type": "Product",`,
    `  "@id": "{{ shop.url }}{{ product.url }}#product",`,
    `  "name": {{ product.title | json }},`,
    `  "description": {{ product.description | strip_html | truncate: 480 | json }},`,
    `  "url": "{{ shop.url }}{{ product.url }}",`,
    `  "sku": {{ current_variant.sku | default: product.id | json }},`,
    `  {%- if sd_bc != blank and sd_bc_digits == "" and (sd_bc_len == 8 or sd_bc_len == 12 or sd_bc_len == 13 or sd_bc_len == 14) -%}`,
    `  "gtin": {{ sd_bc | json }},`,
    `  {%- endif -%}`,
    `  "brand": {`,
    `    "@type": "Brand",`,
    `    "name": {{ product.vendor | default: ${JSON.stringify(brandName)} | json }}`,
    `  },`,
    `  "image": [`,
    `    {%- for media in product.images limit: 5 -%}`,
    `      {%- assign sd_img = media | image_url: width: 1200 -%}`,
    `      "{% if sd_img contains 'http' %}{{ sd_img }}{% else %}https:{{ sd_img }}{% endif %}"{% unless forloop.last %},{% endunless %}`,
    `    {%- endfor -%}`,
    `  ],`,
    `  "offers": {`,
    `    "@type": "Offer",`,
    `    "url": "{{ shop.url }}{{ current_variant.url }}",`,
    `    "priceCurrency": "{{ sd_cur }}",`,
    `    "price": "{{ sd_price }}",`,
    `    "priceValidUntil": "{{ price_valid }}",`,
    `    "itemCondition": "https://schema.org/NewCondition",`,
    `    "availability": "https://schema.org/{% if current_variant.available %}InStock{% else %}OutOfStock{% endif %}",`,
    `    "seller": {`,
    `      "@type": "Organization",`,
    `      "name": {{ shop.name | default: ${JSON.stringify(brandName)} | json }},`,
    `      "url": "${origin}"`,
    `    },`,
    `    "shippingDetails": {`,
    `      "@type": "OfferShippingDetails",`,
    `      "shippingDestination": {`,
    `        "@type": "DefinedRegion",`,
    `        "addressCountry": "{{ localization.country.iso_code | default: 'US' }}"`,
    `      },`,
    `      "shippingRate": {`,
    `        "@type": "MonetaryAmount",`,
    `        "value": "0.00",`,
    `        "currency": "{{ sd_cur }}"`,
    `      },`,
    `      "deliveryTime": {`,
    `        "@type": "ShippingDeliveryTime",`,
    `        "handlingTime": { "@type": "QuantitativeValue", "minValue": 1, "maxValue": 2, "unitCode": "DAY" },`,
    `        "transitTime": { "@type": "QuantitativeValue", "minValue": 3, "maxValue": 7, "unitCode": "DAY" }`,
    `      }`,
    `    },`,
    `    "hasMerchantReturnPolicy": {`,
    `      "@type": "MerchantReturnPolicy",`,
    `      "applicableCountry": "{{ localization.country.iso_code | default: 'US' }}",`,
    `      "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",`,
    `      "merchantReturnDays": 30,`,
    `      "returnMethod": "https://schema.org/ReturnByMail",`,
    `      "returnFees": "https://schema.org/FreeReturn"`,
    `    }`,
    `  }`,
    `}`,
    `</script>`,
  ].join('\n');
}

function buildEaaWcagLiquid(domain, brandName, issues) {
  const issueNotes = (issues || []).slice(0, 6).map((i) => `  - ${String(i).replace(/[\r\n]+/g, ' ')}`).join('\n') || '  - Baseline WCAG 2.2 AA & EU EAA keyboard/ARIA hardening';
  return [
    `{%- comment -%}`,
    `  StoreDoctor AI — Native WCAG 2.2 AA & EU EAA Code Shield (Zero Overlay Widgets)`,
    `  Compiled specifically for: ${domain} (${brandName})`,
    `  Detected blockers targeted:`,
    issueNotes,
    `  Install: Save as snippets/lunastudio-eaa-wcag22-shield.liquid and render before </body>`,
    `{%- endcomment -%}`,
    `<style id="lunastudio-eaa-wcag22-styles">`,
    `  .ls-skip-link {`,
    `    position: fixed; top: -120px; left: 16px; z-index: 99999;`,
    `    background: #111315; color: #ffffff; padding: 12px 18px;`,
    `    border-radius: 6px; font-weight: 600; text-decoration: none;`,
    `  }`,
    `  .ls-skip-link:focus { top: 16px; outline: 3px solid #0b6e4f; outline-offset: 2px; }`,
    `  a:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible {`,
    `    outline: 2px solid #0b6e4f !important; outline-offset: 2px !important;`,
    `  }`,
    `  @media (max-width: 767px) {`,
    `    html, body { overflow-x: clip !important; max-width: 100%; }`,
    `    button, a.btn, [role="button"] { min-height: 44px; min-width: 44px; }`,
    `  }`,
    `</style>`,
    `<script>`,
    `(function () {`,
    `  if (window.__lsEaaShieldLoaded) return;`,
    `  window.__lsEaaShieldLoaded = true;`,
    `  function harden() {`,
    `    // 1. Unlock mobile pinch-to-zoom (WCAG 1.4.4)`,
    `    var vp = document.querySelector('meta[name="viewport"]');`,
    `    if (vp && /user-scalable\\s*=\\s*no|maximum-scale\\s*=\\s*1(\\.0)?/i.test(vp.content || '')) {`,
    `      vp.setAttribute('content', 'width=device-width, initial-scale=1');`,
    `    }`,
    `    // 2. Ensure Skip-to-Content link exists (WCAG 2.4.1)`,
    `    var main = document.querySelector('main, #MainContent, [role="main"]');`,
    `    if (main && !document.querySelector('a[href^="#main"], a[href^="#MainContent"], .skip-to-content-link, .ls-skip-link')) {`,
    `      if (!main.id) main.id = 'MainContent';`,
    `      var skip = document.createElement('a');`,
    `      skip.className = 'ls-skip-link'; skip.href = '#' + main.id;`,
    `      skip.textContent = 'Skip to main content';`,
    `      document.body.insertBefore(skip, document.body.firstChild);`,
    `    }`,
    `    // 3. Cart Drawer ARIA Dialog + Escape key close (WCAG 4.1.2 / EU EAA)`,
    `    var drawers = document.querySelectorAll('cart-drawer, #CartDrawer, [id*="cart-drawer" i], [class*="cart-drawer" i]');`,
    `    drawers.forEach(function (el) {`,
    `      if (!el.getAttribute('role')) el.setAttribute('role', 'dialog');`,
    `      if (!el.getAttribute('aria-modal')) el.setAttribute('aria-modal', 'true');`,
    `      if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', 'Shopping cart');`,
    `    });`,
    `    document.addEventListener('keydown', function (ev) {`,
    `      if (ev.key !== 'Escape') return;`,
    `      var closeBtn = document.querySelector('cart-drawer .drawer__close, #CartDrawer [aria-label*="close" i], [class*="cart-drawer" i] button[class*="close" i]');`,
    `      if (closeBtn && closeBtn.offsetParent !== null) closeBtn.click();`,
    `    });`,
    `    // 4. Label empty icon-only buttons & links (WCAG 4.1.2 / 2.4.4)`,
    `    document.querySelectorAll('button, a').forEach(function (el) {`,
    `      if (el.getAttribute('aria-label') || el.getAttribute('title') || (el.textContent || '').trim()) return;`,
    `      var cls = String(el.className || '').toLowerCase();`,
    `      var href = String(el.getAttribute('href') || '').toLowerCase();`,
    `      var label = cls.includes('cart') || href.includes('/cart') ? 'Shopping cart'`,
    `        : cls.includes('search') || href.includes('/search') ? 'Search store'`,
    `        : cls.includes('close') ? 'Close dialog'`,
    `        : cls.includes('menu') ? 'Open navigation menu'`,
    `        : cls.includes('account') || href.includes('/account') ? 'Customer account'`,
    `        : '';`,
    `      if (label) el.setAttribute('aria-label', label);`,
    `    });`,
    `  }`,
    `  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', harden); else harden();`,
    `})();`,
    `</script>`,
  ].join('\n');
}

function buildInstallGuide(domain, brandName, isShopify, issues) {
  return [
    `# StoreDoctor AI — 3-Minute Safe Installation Guide for ${brandName} (${domain})`,
    '',
    '## Golden Rule: Never Edit Live Checkout Directly',
    '1. In Shopify Admin -> Online Store -> Themes, click the three dots on your live theme and choose **Duplicate**.',
    '2. Perform all 3 steps below inside the unpublished duplicate copy, preview on desktop & mobile (390px), then click **Publish**.',
    '',
    `## Detected Platform: ${isShopify ? 'Shopify OS 2.0 Storefront' : 'Custom / Web Storefront'}`,
    `## Issues Addressed (${(issues || []).length}):`,
    ...(issues || ['Baseline GEO, GMC Schema & WCAG 2.2 AA hardening']).map((i, idx) => `${idx + 1}. ${i}`),
    '',
    '## Step 1 — Deploy `llms.txt` (ChatGPT Shopping & Perplexity Discovery)',
    '- Upload `llms.txt` to Shopify Admin -> Content -> Files, then create a URL Redirect from `/llms.txt` to the file CDN URL (or serve directly at root on headless/custom hosting).',
    '',
    '## Step 2 — Install `snippets/lunastudio-gmc-ai-schema.liquid`',
    '- In your duplicate theme -> Edit code -> Snippets -> Add a new snippet named `lunastudio-gmc-ai-schema.liquid` and paste the full compiled file.',
    "- In `layout/theme.liquid` right before `</head>`, add: `{%- if template.name == 'product' -%}{% render 'lunastudio-gmc-ai-schema', product: product %}{%- endif -%}`.",
    '- Update `shippingRate` and `merchantReturnDays` if your store policy differs from 30 days / free shipping.',
    '',
    '## Step 3 — Install `snippets/lunastudio-eaa-wcag22-shield.liquid`',
    '- Add snippet `lunastudio-eaa-wcag22-shield.liquid` and paste the full compiled file.',
    "- In `layout/theme.liquid` right before `</body>`, add: `{%- render 'lunastudio-eaa-wcag22-shield' -%}`.",
    '',
    '## Step 4 — Re-Scan & Claim Verified Badge',
    `- Re-run your live score at https://lumastudio-api-hub.onrender.com/report/${domain} and embed your verified SVG badge in your footer.`,
    '- Need turnkey installation by our team on a duplicate theme? Email matiascorrea2024@gmail.com (Payoneer USD ACH or PayPal).',
  ].join('\n');
}

function makePreview(filename, fullContent, previewLines = 16) {
  const lines = String(fullContent || '').split('\n');
  const visible = lines.slice(0, previewLines).join('\n');
  const lockedCount = Math.max(0, lines.length - previewLines);
  return {
    filename,
    totalLines: lines.length,
    visibleLines: Math.min(previewLines, lines.length),
    lockedLines: lockedCount,
    previewText: visible,
  };
}

export async function compileDomainFixPack(rawDomainOrUrl, { forceRefresh = false } = {}) {
  const domain = normalizeDomainOnly(rawDomainOrUrl);
  if (!domain) {
    throw new Error('Invalid or non-public domain');
  }
  const now = Date.now();
  if (!forceRefresh && compileCache.has(domain)) {
    const cached = compileCache.get(domain);
    if (now - cached.cachedAt < CACHE_TTL_MS) {
      return cached.data;
    }
    compileCache.delete(domain);
  }

  const origin = `https://${domain}`;
  const [shopify, geo, dns, tech, prodRes] = await Promise.all([
    auditShopifyStore({ url: origin }).catch((e) => ({ ok: false, error: e.message, issues: [] })),
    auditGeoLlmsTxt({ url: origin }).catch((e) => ({ ok: false, error: e.message, issues: [] })),
    auditDnsEmailAuth({ domain }).catch((e) => ({ ok: false, error: e.message, issues: [] })),
    detectTechStack({ url: origin }).catch((e) => ({ ok: false, error: e.message, technologies: [] })),
    extractProducts({ url: origin, limit: 12 }).catch(() => ({ ok: false, products: [] })),
  ]);

  const products = Array.isArray(prodRes?.products) ? prodRes.products : [];
  const brandName = (products[0]?.vendor && String(products[0].vendor).trim()) || titleFromDomain(domain);
  const currency = inferCurrency(domain, products);

  const shopScore = Number(shopify?.overallScore ?? shopify?.score ?? (shopify?.ok ? 62 : 48));
  const geoScore = Number(geo?.geoScore ?? geo?.score ?? (geo?.llmsTxt?.present ? 70 : 35));
  const dnsScore = Number(dns?.deliverabilityScore ?? dns?.score ?? (dns?.dmarc?.present && dns?.spf?.present ? 88 : 52));
  const beforeScore = Math.max(12, Math.min(99, Math.round(shopScore * 0.45 + geoScore * 0.35 + dnsScore * 0.2)));
  const projectedAfterScore = Math.min(98, Math.max(89, beforeScore + 36));

  const issues = [];
  for (const x of (shopify?.issues || [])) issues.push(typeof x === 'string' ? x : (x?.message || JSON.stringify(x)));
  for (const x of (geo?.issues || geo?.recommendations || [])) issues.push(typeof x === 'string' ? x : (x?.message || JSON.stringify(x)));
  for (const x of (dns?.issues || [])) issues.push(typeof x === 'string' ? x : (x?.message || JSON.stringify(x)));
  if (!geo?.llmsTxt?.present && !issues.some((i) => i.toLowerCase().includes('llms.txt'))) {
    issues.unshift('AI Search (GEO): Missing /llms.txt structured store manifest for ChatGPT Shopping & Perplexity');
  }
  const uniqueIssues = [...new Set(issues)].slice(0, 14);

  const stack = (tech?.technologies || tech?.detected || [])
    .map((t) => (typeof t === 'string' ? t : t?.name))
    .filter(Boolean)
    .slice(0, 10);
  const hasOverlayRisk = stack.some((t) => /accessibe|userway|audioeye|equalweb/i.test(t));

  const fullFiles = {
    'llms.txt': buildLlmsTxt(domain, brandName, products, origin),
    'snippets/lunastudio-gmc-ai-schema.liquid': buildGmcAiSchemaLiquid(domain, brandName, currency, origin),
    'snippets/lunastudio-eaa-wcag22-shield.liquid': buildEaaWcagLiquid(domain, brandName, uniqueIssues),
    'INSTALL_IN_3_MINUTES.md': buildInstallGuide(domain, brandName, Boolean(shopify?.isShopify), uniqueIssues),
  };

  const previewFiles = Object.entries(fullFiles).map(([fname, content]) => makePreview(fname, content, 16));
  const totalCompiledLines = previewFiles.reduce((acc, f) => acc + f.totalLines, 0);

  const data = {
    ok: true,
    domain,
    origin,
    brandName,
    currency,
    auditedAt: new Date().toISOString(),
    isShopify: Boolean(shopify?.isShopify || products.length > 0),
    beforeScore,
    projectedAfterScore,
    subscores: {
      shopifyGmcEaa: shopScore,
      aiSearchGeo: geoScore,
      dnsTrust: dnsScore,
    },
    hasLlmsTxt: Boolean(geo?.llmsTxt?.present),
    hasOverlayRisk,
    productsSampleCount: products.length,
    sampleProductTitles: products.slice(0, 4).map((p) => p.title || p.name).filter(Boolean),
    techStack: stack,
    issuesCount: uniqueIssues.length,
    issues: uniqueIssues,
    totalCompiledLines,
    previewFiles,
    _fullFiles: fullFiles,
  };

  trackedDomains.add(domain);
  if (compileCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = compileCache.keys().next().value;
    if (oldestKey) compileCache.delete(oldestKey);
  }
  compileCache.set(domain, { cachedAt: now, data });
  return data;
}

export function stripFullFiles(compiled) {
  const { _fullFiles, ...publicView } = compiled;
  return publicView;
}
