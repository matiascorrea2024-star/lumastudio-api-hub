function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function scoreColor(n) {
  if (n >= 80) return '#0a6847';
  if (n >= 55) return '#b45309';
  return '#b42318';
}

function scoreLabel(n) {
  if (n >= 80) return 'AI-READY';
  if (n >= 55) return 'AT RISK';
  return 'CRITICAL';
}

const SHARED_CSS = `
:root {
  --bg: #f6f5f1;
  --surface: #ffffff;
  --surface-subtle: #efece4;
  --ink: #0e1116;
  --muted: #4b5563;
  --border: #e2dfd7;
  --accent: #0a6847;
  --accent-hover: #085439;
  --accent-soft: #e7f5ef;
  --warn: #b42318;
  --warn-soft: #fef2f2;
  --amber: #b45309;
  --code-bg: #0c1017;
  --shadow-sm: 0 1px 2px rgba(14, 17, 22, 0.04);
  --shadow-md: 0 14px 36px rgba(14, 17, 22, 0.08);
}
* { box-sizing: border-box; }
html, body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
  font-size: 15.5px;
  line-height: 1.6;
  overflow-x: clip;
  max-width: 100%;
  -webkit-font-smoothing: antialiased;
}
.wrap { max-width: 1140px; margin: 0 auto; padding: 0 24px; }
header.site-header {
  border-bottom: 1px solid var(--border);
  background: rgba(246, 245, 241, 0.92);
  backdrop-filter: blur(10px);
  position: sticky;
  top: 0;
  z-index: 30;
}
.nav {
  min-height: 64px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  padding: 10px 0;
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  color: var(--ink);
  font-weight: 700;
  font-size: 15.5px;
  letter-spacing: -0.02em;
}
.brand-mark {
  width: 10px;
  height: 10px;
  border-radius: 2px;
  background: var(--accent);
  display: inline-block;
}
.brand-sep { color: #b8b3a6; font-weight: 400; }
.brand-sub { color: var(--muted); font-weight: 500; font-size: 14px; }
.nav-links {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}
.nav-links a {
  color: var(--muted);
  text-decoration: none;
  font-size: 13.5px;
  font-weight: 500;
  transition: color 0.15s ease;
}
.nav-links a:hover, .nav-links a.active { color: var(--ink); }
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 10px 18px;
  border-radius: 8px;
  font-weight: 600;
  font-size: 14px;
  text-decoration: none;
  border: 1px solid var(--ink);
  background: var(--ink);
  color: #ffffff;
  cursor: pointer;
  transition: transform 0.16s ease, background 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
}
.btn:hover { transform: translateY(-1px); box-shadow: var(--shadow-sm); }
.btn.primary { background: var(--accent); border-color: var(--accent); color: #ffffff; }
.btn.primary:hover { background: var(--accent-hover); border-color: var(--accent-hover); }
.btn.alt { background: var(--surface); color: var(--ink); border-color: #cbc6b8; }
.btn.alt:hover { border-color: var(--ink); }
.btn.full { width: 100%; }
.btn:focus-visible, a:focus-visible, input:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.cta-row { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }

.eyebrow {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--accent);
  font-weight: 600;
  display: inline-block;
}
.eyebrow.warn { color: var(--warn); }
h1 {
  font-family: 'Instrument Serif', Georgia, serif;
  font-weight: 400;
  font-size: clamp(38px, 4.9vw, 58px);
  line-height: 1.04;
  letter-spacing: -0.02em;
  margin: 12px 0 16px;
}
h2 {
  font-family: 'Instrument Serif', Georgia, serif;
  font-weight: 400;
  font-size: clamp(28px, 3.4vw, 38px);
  line-height: 1.08;
  letter-spacing: -0.015em;
  margin: 0 0 12px;
}
h3 {
  font-family: 'Instrument Serif', Georgia, serif;
  font-weight: 400;
  font-size: 26px;
  line-height: 1.12;
  margin: 0 0 8px;
}
.sub { font-size: 16px; color: var(--muted); margin: 0 0 24px; max-width: 640px; }
.section { padding: 48px 0; border-top: 1px solid var(--border); }
.hero-split {
  padding: 52px 0 48px;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: 36px;
  align-items: center;
}
.grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin: 20px 0 28px; }
.grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; margin: 24px 0 12px; }
.grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; margin: 22px 0 12px; }

.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 24px;
  box-shadow: var(--shadow-sm);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}
.card.lift:hover { transform: translateY(-2px); box-shadow: var(--shadow-md); }
.card.featured { border: 2px solid var(--ink); box-shadow: var(--shadow-md); }
.card-col { display: flex; flex-direction: column; justify-content: space-between; gap: 20px; }

.k {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.pill {
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.pill.warn { background: var(--warn-soft); color: var(--warn); }
.pill.neutral { background: var(--surface-subtle); color: var(--ink); }

.score-big {
  font-family: 'Instrument Serif', Georgia, serif;
  font-size: 46px;
  line-height: 1;
  margin: 6px 0 6px;
  font-variant-numeric: tabular-nums;
}
.price-big {
  font-family: 'Instrument Serif', Georgia, serif;
  font-size: 48px;
  line-height: 1;
  margin: 6px 0 10px;
  font-variant-numeric: tabular-nums;
}
.price-big small {
  font-family: 'Plus Jakarta Sans', sans-serif;
  font-size: 13px;
  color: var(--muted);
  font-weight: 500;
}
.meter-track {
  position: relative;
  height: 8px;
  border-radius: 999px;
  background: var(--surface-subtle);
  overflow: hidden;
  margin: 14px 0 18px;
}
.meter-after {
  position: absolute;
  inset: 0 auto 0 0;
  background: rgba(10, 104, 71, 0.28);
  border-radius: 999px;
}
.meter-before {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: 999px;
}
.metric-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  border-top: 1px solid var(--border);
  font-size: 13.5px;
}
.metric-row strong { font-family: 'JetBrains Mono', monospace; font-size: 13px; font-variant-numeric: tabular-nums; }

.code-wrap {
  position: relative;
  background: var(--code-bg);
  color: #e6edf3;
  border-radius: 10px;
  padding: 18px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  line-height: 1.55;
  overflow: hidden;
  margin-top: 12px;
}
.code-wrap pre { margin: 0; white-space: pre-wrap; word-break: break-word; }
.blur-gate {
  margin-top: 12px;
  padding: 20px;
  border-radius: 10px;
  background: linear-gradient(180deg, rgba(12, 16, 23, 0.6), rgba(12, 16, 23, 0.98));
  border: 1px solid rgba(110, 231, 183, 0.35);
  text-align: center;
}
.blur-lines {
  filter: blur(4px);
  user-select: none;
  opacity: 0.5;
  font-size: 11px;
  color: #94a3b8;
  margin-bottom: 14px;
  pointer-events: none;
}
.panel-dark {
  background: var(--ink);
  color: #f6f5f1;
  border-radius: 16px;
  padding: 32px;
  margin: 24px 0;
}
.panel-dark h2, .panel-dark h3 { color: #ffffff; }
.panel-dark p, .panel-dark li { color: #cbd5e1; font-size: 14.5px; }
.box-dark {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 12px;
  padding: 22px;
}
.input-bar { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
.input-bar input {
  flex: 1;
  min-width: 200px;
  min-height: 44px;
  padding: 10px 14px;
  border-radius: 8px;
  border: 1px solid var(--border);
  font-size: 14.5px;
  background: #ffffff;
  color: var(--ink);
}
.issue-list { margin: 12px 0 0; padding-left: 18px; display: grid; gap: 8px; font-size: 14px; color: #1f2937; }
.trust-line { margin: 14px 0 0; font-size: 13px; color: var(--muted); }

footer.site-footer {
  border-top: 1px solid var(--border);
  padding: 28px 0 48px;
  margin-top: 40px;
  font-size: 13px;
  color: var(--muted);
}
.footer-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
}
.footer-links { display: flex; gap: 18px; flex-wrap: wrap; }
.footer-links a { color: var(--ink); text-decoration: none; font-weight: 500; }
.footer-links a:hover { text-decoration: underline; }

@media (max-width: 920px) {
  .hero-split, .grid-4, .grid-3, .grid-2 { grid-template-columns: 1fr; }
  .hero-split { padding: 34px 0 32px; gap: 24px; }
  .nav-links { gap: 14px; }
}
`;

function pageShell({ title, description, canonical, ogTitle, ogDescription, activeNav = '', bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <link rel="canonical" href="${esc(canonical)}" />
  <meta property="og:title" content="${esc(ogTitle || title)}" />
  <meta property="og:description" content="${esc(ogDescription || description)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>${SHARED_CSS}</style>
</head>
<body>
  <header class="site-header">
    <div class="wrap nav">
      <a class="brand" href="/">
        <span class="brand-mark" aria-hidden="true"></span>
        <span>LunaStudio</span>
        <span class="brand-sep">/</span>
        <span class="brand-sub">StoreDoctor AI</span>
      </a>
      <nav class="nav-links" aria-label="Primary">
        <a href="/" class="${activeNav === 'home' ? 'active' : ''}">Scanner</a>
        <a href="/directory" class="${activeNav === 'directory' ? 'active' : ''}">86+ Audited Brands</a>
        <a href="/vs/orbitkey.com/bellroy.com" class="${activeNav === 'battle' ? 'active' : ''}">Brand Battle</a>
        <a href="https://matiascorrea2024-star.github.io/lumastudio-seo-tools/index.html" target="_blank" rel="noopener">Tools &amp; APIs</a>
      </nav>
      <a class="btn primary" href="/sprint">48h Turnkey ($250)</a>
    </div>
  </header>
  <main class="wrap">${bodyHtml}</main>
  <footer class="site-footer">
    <div class="wrap footer-row">
      <div><strong>LunaStudio</strong> &middot; StoreDoctor AI &middot; Matias Correa &middot; San Lorenzo, Santa Fe 2200, Argentina</div>
      <div class="footer-links">
        <a href="/directory">Directory</a>
        <a href="/sprint">48h Sprint ($250)</a>
        <a href="/api/openapi.json">OpenAPI 3.0</a>
        <a href="https://apify.com/lunastudio" target="_blank" rel="noopener">Apify (25 Actors)</a>
        <a href="mailto:matiascorrea2024@gmail.com">matiascorrea2024@gmail.com</a>
      </div>
    </div>
  </footer>
</body>
</html>`;
}

export function renderBadgeSvg(domain, score) {
  const cleanDomain = esc(domain);
  const s = Math.max(0, Math.min(100, Number(score) || 0));
  const color = scoreColor(s);
  const rightText = `${s}/100 · ${scoreLabel(s)}`;
  const leftText = `AI-Shopping & EAA · ${cleanDomain}`;
  const leftW = Math.max(175, leftText.length * 6.6 + 24);
  const rightW = Math.max(115, rightText.length * 6.8 + 24);
  const totalW = Math.round(leftW + rightW);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="28" role="img" aria-label="${leftText}: ${rightText}">
  <title>${leftText}: ${rightText}</title>
  <rect width="${totalW}" height="28" rx="6" fill="#0e1116"/>
  <rect x="${Math.round(leftW)}" width="${Math.round(rightW)}" height="28" rx="6" fill="${color}"/>
  <rect x="${Math.round(leftW)}" width="8" height="28" fill="${color}"/>
  <g fill="#ffffff" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11" font-weight="600">
    <text x="12" y="18">${leftText}</text>
    <text x="${Math.round(leftW) + 12}" y="18">${esc(rightText)}</text>
  </g>
</svg>`;
}

export function renderSprintHtml(baseUrl = 'https://storedoctor.storedoctor-ai.workers.dev') {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const payoneerMailto =
    'mailto:matiascorrea2024@gmail.com?subject=Shopify%20Shield%2048h%20Turnkey%20Sprint%20(%24250%20Flat)%20-%20Payoneer%20USD%20ACH&body=Store%20URL%3A%20%0ACollaborator%20Code%20(Themes%20only)%3A%20%0APreferred%20Rail%20(Payoneer%20USD%20ACH%20%2F%20Corporate%20Card%20%2F%20PayPal)%3A%20%0APrimary%20Focus%20(GMC%20%2F%20GEO%20%2F%20WCAG%202.2)%3A%20';
  const paypal250Url =
    'https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=matiascorrea2024%40gmail.com&item_name=LunaStudio+48h+Turnkey+Shopify+Sprint&amount=250.00&currency_code=USD&no_shipping=1';
  const agencyMailto =
    'mailto:matiascorrea2024@gmail.com?subject=LunaStudio%20Agency%20Partner%20(%24199%2Fmo)%20or%20n8n%20Rescue%20Sprint%20(%24350)&body=Company%20Name%20%26%20URL%3A%20%0AScope%20(%24199%2Fmo%20Agency%20Watchdog%20%2F%20%24350%20n8n%20Sprint)%3A%20%0APreferred%20Rail%20(Payoneer%20USD%20ACH%20%2F%20PayPal)%3A%20';

  const bodyHtml = `
    <section class="hero-split">
      <div>
        <span class="eyebrow">LUNASTUDIO · SHOPIFY OS 2.0 &amp; AI SEARCH ENGINEERING</span>
        <h1>Fix Shopify GMC Schema, ChatGPT Shopping &amp; EU EAA Code in 48 Hours.</h1>
        <p class="sub">Direct Liquid engineering inside an unpublished duplicate of your Shopify theme so live checkout is never touched. Delivered with before/after verification logs and a 100% Working-Code Guarantee.</p>
        <div class="cta-row">
          <a class="btn primary" href="${payoneerMailto}">Book $250 48h Sprint (Payoneer ACH)</a>
          <a class="btn alt" href="${paypal250Url}" target="_blank" rel="noopener">Pay $250 Instantly (Card / PayPal)</a>
        </div>
        <p class="trust-line"><strong>100% Working-Code Guarantee:</strong> Verified on an unpublished preview link first. Pay $0 balance (or full refund) if verification fails. Zero JS overlay bloat.</p>
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="k">LIVE EDGE COMPILER · 0 MS</span>
          <span class="pill">+33 PTS TYPICAL LIFT</span>
        </div>
        <div style="display:flex;align-items:baseline;justify-content:space-between;margin-top:16px;gap:12px;">
          <div>
            <div class="k">BEFORE</div>
            <div class="score-big" style="color:var(--warn);">61/100</div>
          </div>
          <div style="font-size:24px;color:var(--muted);">&rarr;</div>
          <div style="text-align:right;">
            <div class="k">AFTER 4-FILE PATCH</div>
            <div class="score-big" style="color:var(--accent);">94/100</div>
          </div>
        </div>
        <div class="meter-track">
          <div class="meter-after" style="width:94%;"></div>
          <div class="meter-before" style="width:61%;background:var(--warn);"></div>
        </div>
        <div class="metric-row"><span>GMC Shipping &amp; Return JSON-LD</span><strong style="color:var(--accent);">NATIVE LIQUID</strong></div>
        <div class="metric-row"><span>ChatGPT Shopping (/llms.txt + Bots)</span><strong style="color:var(--accent);">INDEXABLE</strong></div>
        <div class="metric-row"><span>EU EAA / WCAG 2.2 AA Semantics</span><strong style="color:var(--accent);">ZERO OVERLAYS</strong></div>
        <form class="input-bar" style="margin-top:16px;" onsubmit="event.preventDefault(); const d=this.dom.value.trim().replace(/^https?:\\/\\//i,'').split('/')[0]; if(d) location.href='/report/'+encodeURIComponent(d);">
          <input name="dom" type="text" placeholder="Test your store domain (e.g. orbitkey.com)" required />
          <button class="btn" type="submit">Preview Free &rarr;</button>
        </form>
      </div>
    </section>

    <section id="pricing" class="section">
      <span class="eyebrow">TRANSPARENT PRICING · ONE COHERENT LADDER</span>
      <h2>Choose Self-Serve Code or Hands-Off 48h Engineering.</h2>
      <div class="grid-3">
        <article class="card card-col lift">
          <div>
            <span class="pill">SELF-SERVE · INSTANT DOWNLOAD</span>
            <h3 style="margin-top:12px;">StoreDoctor 4-File Pack</h3>
            <div class="price-big">$29 <small>one-time · instant IPN unlock</small></div>
            <p style="font-size:14px;color:var(--muted);margin:0;">For in-house Shopify developers who want custom compiled files immediately.</p>
            <ul class="issue-list">
              <li>Custom <code>/llms.txt</code> from live <code>/products.json</code></li>
              <li>Native GMC <code>OfferShippingDetails</code> + <code>MerchantReturnPolicy</code> Liquid</li>
              <li>WCAG 2.2 AA semantic code shield + 3-min install guide</li>
            </ul>
          </div>
          <a class="btn alt full" href="/">Scan Store &amp; Unlock $29 Pack &rarr;</a>
        </article>

        <article class="card featured card-col lift">
          <div>
            <span class="pill neutral">RECOMMENDED · 24–48H TURNKEY</span>
            <h3 style="margin-top:12px;">48h Duplicate-Theme Sprint</h3>
            <div class="price-big">$250 <small>flat per store · under NDA</small></div>
            <p style="font-size:14px;color:var(--muted);margin:0;">Complete code-level install and QA on an unpublished duplicate theme.</p>
            <ul class="issue-list">
              <li>Full GMC JSON-LD, AI Search GEO &amp; WCAG 2.2 AA remediation</li>
              <li>Zero edits to live checkout until you verify our preview link</li>
              <li>Clean Git-style diff + Rich Results &amp; axe-core verification logs</li>
              <li>Payoneer USD ACH invoice (1–3 business days) or Card/PayPal</li>
            </ul>
          </div>
          <div style="display:grid;gap:8px;">
            <a class="btn primary full" href="${payoneerMailto}">Book $250 Sprint (Payoneer ACH)</a>
            <a class="btn alt full" href="${paypal250Url}" target="_blank" rel="noopener">Pay $250 Instantly (Card / PayPal)</a>
          </div>
        </article>

        <article class="card card-col lift">
          <div>
            <span class="pill neutral">AGENCIES &amp; AUTOMATION OPS</span>
            <h3 style="margin-top:12px;">Agency Partner &amp; n8n Rescue</h3>
            <div class="price-big">$199<small>/mo Agency · $350 n8n Sprint</small></div>
            <p style="font-size:14px;color:var(--muted);margin:0;">White-label scale for Shopify agencies and production workflow teams.</p>
            <ul class="issue-list">
              <li><strong>Agency Watchdog ($199/mo):</strong> 25 client stores + weekly regression monitoring + REST API</li>
              <li><strong>Store Watchdog ($39/mo):</strong> single-store weekly compliance checks</li>
              <li><strong>n8n Rescue Sprint ($350 flat):</strong> idempotent webhooks, retries &amp; Airtable/Postgres Upserts in 48h</li>
            </ul>
          </div>
          <a class="btn alt full" href="${agencyMailto}">Request Agency / n8n Scope</a>
        </article>
      </div>
    </section>

    <section class="section">
      <div class="panel-dark" style="margin:0;">
        <div class="grid-2" style="margin:0;align-items:center;">
          <div>
            <span class="eyebrow" style="color:#6ee7b7;">ZERO LIVE-THEME RISK · 3-STEP PROTOCOL</span>
            <h2>How the 48-Hour Duplicate-Theme Sprint Works</h2>
            <ul class="issue-list" style="color:#cbd5e1;">
              <li><strong style="color:#ffffff;">1. Scoped Themes-Only Access:</strong> You share your 4-digit Shopify Collaborator Code (Themes permission only) and we duplicate your live theme.</li>
              <li><strong style="color:#ffffff;">2. Native Liquid &amp; Schema Patching:</strong> We implement GMC Shipping/Return JSON-LD, <code>/llms.txt</code> GEO readiness, and WCAG 2.2 AA semantics on the unpublished copy.</li>
              <li><strong style="color:#ffffff;">3. Verified Handover:</strong> You review the live preview link + Rich Results &amp; axe-core logs before publishing in 1 click.</li>
            </ul>
          </div>
          <div class="box-dark">
            <div class="k" style="color:#6ee7b7;margin-bottom:8px;">DIRECT ENGINEERING CONTACT</div>
            <div style="font-size:16px;font-weight:600;color:#ffffff;margin-bottom:4px;">Matias Correa — LunaStudio</div>
            <p style="margin:0 0 16px;font-size:13.5px;">matiascorrea2024@gmail.com<br/>GMT-3 (full US East &amp; UK business hours overlap)<br/>San Lorenzo, Santa Fe 2200, Argentina</p>
            <a class="btn primary full" href="${payoneerMailto}">Send Store URL &amp; Book $250 Sprint</a>
          </div>
        </div>
      </div>
    </section>
  `;

  return pageShell({
    title: 'LunaStudio — 48h Turnkey Shopify GMC, GEO & EU EAA Sprint ($250 Flat)',
    description: 'Fixed-scope $250 48-hour Shopify OS 2.0 Liquid remediation on an unpublished duplicate theme: GMC Shipping/Return JSON-LD, ChatGPT Shopping /llms.txt, and WCAG 2.2 AA.',
    canonical: `${cleanBase}/sprint`,
    activeNav: 'sprint',
    bodyHtml,
  });
}

export function renderReportHtml(compiled, links, queryState = {}, baseUrl = 'https://storedoctor.storedoctor-ai.workers.dev') {
  const { domain, brandName, beforeScore, projectedAfterScore, subscores, issues, previewFiles, totalCompiledLines, sampleProductTitles, hasOverlayRisk, techStack } = compiled;
  const canonical = `${baseUrl}/report/${encodeURIComponent(domain)}`;
  const badgeUrl = `${baseUrl}/badge/${encodeURIComponent(domain)}.svg`;
  const embedSnippet = `<a href="${canonical}" target="_blank" rel="noopener"><img src="${badgeUrl}" alt="${brandName} AI-Shopping and WCAG Score" height="28" /></a>`;
  const shareText = encodeURIComponent(`${brandName} (${domain}) scored ${beforeScore}/100 on ChatGPT Shopping (GEO) & EU EAA readiness — live compiled fix preview:`);
  const xShare = `https://twitter.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(canonical)}`;
  const liShare = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonical)}`;
  const scoreLift = Math.max(0, Number(projectedAfterScore) - Number(beforeScore));

  const paidBanner = queryState.paid
    ? `<div id="ipnStatusBox" class="card" style="border:2px solid var(--accent);background:var(--accent-soft);margin-bottom:24px;">
        <strong>Payment Received — Verifying Instant Unlock</strong>
        <p style="margin:6px 0 0;font-size:14px;">Verifying live Cloudflare KV IPN confirmation for <code>${esc(domain)}</code> (Order Ref: <code>${esc(queryState.nonce || '')}</code>). Your custom 4-file code bundle unlocks automatically below within seconds. For PayPal eCheck holds, email <strong>matiascorrea2024@gmail.com</strong> with your receipt ID for immediate release.</p>
        <div id="downloadArea" style="margin-top:12px;"></div>
      </div>`
    : '';

  const overlayAlert = hasOverlayRisk
    ? `<div class="card" style="border-left:4px solid var(--warn);background:var(--warn-soft);margin-bottom:24px;">
        <strong style="color:var(--warn);">High-Risk Accessibility Overlay Detected</strong>
        <p style="margin:6px 0 0;font-size:14px;">Third-party accessibility overlay widgets do not modify underlying Shopify Liquid semantics and were targeted by the FTC $1M ruling. StoreDoctor compiles native Liquid &amp; ARIA code fixes with zero overlay bloat.</p>
      </div>`
    : '';

  const previewsHtml = (previewFiles || []).slice(0, 3).map((pf) => `
    <div class="card" style="margin-bottom:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <strong><code>${esc(pf.filename)}</code></strong>
        <span class="pill">${pf.visibleLines} lines previewed &middot; ${pf.lockedLines} tailored lines locked</span>
      </div>
      <div class="code-wrap">
        <pre>${esc(pf.previewText)}</pre>
        ${pf.lockedLines > 0 ? `
          <div class="blur-gate">
            <div class="blur-lines">  "shippingDetails": { "@type": "OfferShippingDetails", "deliveryTime": { ... } },\n  "hasMerchantReturnPolicy": { "@type": "MerchantReturnPolicy", "merchantReturnDays": 30 },\n  // + ${pf.lockedLines} more lines compiled specifically for ${esc(domain)}</div>
            <a class="btn primary" href="${esc(links.unlock29Url)}" target="_blank" rel="noopener">Unlock All 4 Custom Files for ${esc(domain)} &mdash; $29 Instant Card / PayPal</a>
          </div>
        ` : ''}
      </div>
    </div>
  `).join('');

  const bodyHtml = `
    <section class="hero-split">
      <div>
        <span class="eyebrow ${beforeScore < 70 ? 'warn' : ''}">LIVE PRE-COMPILED AUDIT &middot; ${esc(domain)}</span>
        <h1>${esc(brandName)}: ${beforeScore}/100 AI-Shopping &amp; EU EAA Score</h1>
        <p class="sub">StoreDoctor analyzed <strong>${esc(domain)}</strong> live${sampleProductTitles.length ? ` (including <em>${esc(sampleProductTitles.slice(0, 2).join(', '))}</em>)` : ''} and compiled <strong>${totalCompiledLines} tailored lines across 4 files</strong> projected to reach <strong>${projectedAfterScore}/100</strong>.</p>
        <div class="cta-row">
          <a class="btn primary" href="${esc(links.unlock29Url)}" target="_blank" rel="noopener">Unlock 4 Custom Files ($29 Card / PayPal)</a>
          <a class="btn alt" href="${esc(links.payoneerTurnkeyMailto)}">Book 48h Turnkey Install ($250)</a>
        </div>
        <p class="trust-line">No PayPal account required &mdash; pay by card or PayPal for instant Edge unlock, or book our $250 duplicate-theme sprint via Payoneer USD ACH.</p>
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="k">READINESS DIFF &middot; ${esc(domain)}</span>
          <span class="pill ${scoreLift > 0 ? '' : 'neutral'}">+${scoreLift} PTS PROJECTED</span>
        </div>
        <div style="display:flex;align-items:baseline;justify-content:space-between;margin-top:14px;gap:12px;">
          <div>
            <div class="k">CURRENT</div>
            <div class="score-big" style="color:${scoreColor(beforeScore)};">${beforeScore}/100</div>
          </div>
          <div style="font-size:24px;color:var(--muted);">&rarr;</div>
          <div style="text-align:right;">
            <div class="k">PROJECTED</div>
            <div class="score-big" style="color:var(--accent);">${projectedAfterScore}/100</div>
          </div>
        </div>
        <div class="meter-track">
          <div class="meter-after" style="width:${Math.min(100, projectedAfterScore)}%;"></div>
          <div class="meter-before" style="width:${Math.min(100, beforeScore)}%;background:${scoreColor(beforeScore)};"></div>
        </div>
        <div class="metric-row"><span>GMC &amp; EAA Code (${compiled.isShopify ? 'Shopify' : 'Web'})</span><strong style="color:${scoreColor(subscores.shopifyGmcEaa)};">${subscores.shopifyGmcEaa}/100</strong></div>
        <div class="metric-row"><span>ChatGPT Shopping (${compiled.hasLlmsTxt ? '/llms.txt ok' : 'missing /llms.txt'})</span><strong style="color:${scoreColor(subscores.aiSearchGeo)};">${subscores.aiSearchGeo}/100</strong></div>
        <div class="metric-row"><span>DNS &amp; Email Trust (${esc(techStack.slice(0, 1).join('') || 'HTTPS')})</span><strong style="color:${scoreColor(subscores.dnsTrust)};">${subscores.dnsTrust}/100</strong></div>
      </div>
    </section>

    ${paidBanner}
    ${overlayAlert}

    <section class="section" style="padding-top:32px;">
      <div class="card" style="margin-bottom:28px;">
        <div class="k">DETECTED TECHNICAL BLOCKERS ON ${esc(domain)} (${issues.length})</div>
        <ul class="issue-list">${(issues.length ? issues : ['No critical static issues detected; ready for verified badge & continuous monitoring.']).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      </div>

      <span class="eyebrow">DOMAIN-SPECIFIC CODE PREVIEW</span>
      <h2>4 Drop-In Files Already Compiled for ${esc(brandName)}</h2>
      <p class="sub">Generated directly from <strong>${esc(domain)}</strong>'s storefront markup, catalog, and missing compliance schema.</p>
      ${previewsHtml}
    </section>

    <section class="section">
      <span class="eyebrow">DEPLOYMENT OPTIONS</span>
      <h2>Install Yourself ($29) or Let LunaStudio Deploy in 48h ($250).</h2>
      <div class="grid-3">
        <article class="card featured card-col lift">
          <div>
            <span class="pill">INSTANT SELF-SERVE</span>
            <h3 style="margin-top:12px;">Custom 4-File Pack</h3>
            <div class="price-big">$29 <small>one-time &middot; instant download</small></div>
            <ul class="issue-list">
              <li>Custom <code>/llms.txt</code> from ${esc(domain)}'s catalog</li>
              <li>Native GMC + GEO <code>Product</code> JSON-LD Liquid</li>
              <li>EU EAA / WCAG 2.2 AA code shield + 3-min guide</li>
            </ul>
          </div>
          <a class="btn primary full" href="${esc(links.unlock29Url)}" target="_blank" rel="noopener">Unlock Now ($29 Card / PayPal)</a>
        </article>

        <article class="card card-col lift">
          <div>
            <span class="pill neutral">48H TURNKEY &middot; DUPLICATE THEME</span>
            <h3 style="margin-top:12px;">Done-For-You Sprint</h3>
            <div class="price-big">$250 <small>flat &middot; 100% guarantee</small></div>
            <ul class="issue-list">
              <li>Implemented &amp; QA'd in an unpublished copy under NDA</li>
              <li>Before/after Rich Results &amp; axe-core verification logs</li>
              <li>Payoneer USD ACH invoice (1–3d) or instant Card/PayPal</li>
            </ul>
          </div>
          <div style="display:grid;gap:8px;">
            <a class="btn full" href="${esc(links.payoneerTurnkeyMailto)}">Book $250 Sprint (Payoneer ACH)</a>
            <a class="btn alt full" href="${esc(links.paypalTurnkey250Url || '/sprint')}" target="_blank" rel="noopener">Or Pay $250 via Card / PayPal</a>
          </div>
        </article>

        <article class="card card-col lift">
          <div>
            <span class="pill neutral">CONTINUOUS MONITORING (MRR)</span>
            <h3 style="margin-top:12px;">Watchdog &amp; Agency Plan</h3>
            <div class="price-big">$39<small>/mo Store &middot; $199/mo Agency</small></div>
            <ul class="issue-list">
              <li>Weekly automated regression scans after app/theme edits</li>
              <li><strong>Agency Unlimited ($199/mo):</strong> 25 client stores + white-label previews + REST API</li>
            </ul>
          </div>
          <div style="display:grid;gap:8px;">
            <a class="btn alt full" href="${esc(links.subStore39Url)}" target="_blank" rel="noopener">Store Watchdog ($39/mo)</a>
            <a class="btn alt full" href="${esc(links.subAgency199Url)}" target="_blank" rel="noopener">Agency Unlimited ($199/mo)</a>
          </div>
        </article>
      </div>
    </section>

    <section class="panel-dark">
      <div class="grid-2" style="margin:0;align-items:center;">
        <div>
          <span class="eyebrow" style="color:#6ee7b7;">COMPETITOR BATTLE &amp; VERIFIED BADGE</span>
          <h2>Compare ${esc(brandName)} vs. Any Competitor</h2>
          <p>See head-to-head which store ChatGPT Shopping &amp; Google Merchant Center prefer right now, or test another client store:</p>
          <form class="input-bar" onsubmit="event.preventDefault(); const c=this.comp.value.trim().replace(/^https?:\\/\\//i,'').split('/')[0]; if(c) location.href='/vs/${encodeURIComponent(domain)}/'+encodeURIComponent(c);">
            <input name="comp" type="text" placeholder="competitor.com (e.g. bellroy.com)" required />
            <button class="btn primary" type="submit">Run Battle</button>
          </form>
          <div class="cta-row" style="margin-top:14px;">
            <a class="btn alt" href="${xShare}" target="_blank" rel="noopener">Share on X</a>
            <a class="btn alt" href="${liShare}" target="_blank" rel="noopener">Share on LinkedIn</a>
          </div>
        </div>
        <div class="box-dark">
          <div style="margin-bottom:12px;"><img src="${esc(badgeUrl)}" alt="Live verification badge" height="28" /></div>
          <div class="k" style="color:#94a3b8;margin-bottom:6px;">EMBED LIVE SCORE BADGE:</div>
          <div class="code-wrap" style="margin-top:0;"><pre>${esc(embedSnippet)}</pre></div>
        </div>
      </div>
    </section>

    <script>
      (function () {
        const params = new URLSearchParams(window.location.search);
        if (params.get('paid') === '1' && params.get('nonce')) {
          const domain = ${JSON.stringify(domain)};
          const nonce = params.get('nonce');
          let tries = 0;
          async function poll() {
            tries++;
            try {
              const r = await fetch('/api/unlock-status?domain=' + encodeURIComponent(domain) + '&nonce=' + encodeURIComponent(nonce));
              const d = await r.json();
              if (d && d.unlocked && d.downloadUrl) {
                const box = document.getElementById('downloadArea');
                if (box) {
                  box.innerHTML = '<a class="btn primary" href="' + d.markdownUrl + '">Download Complete 4-File Pack (.md)</a> <a class="btn alt" href="' + d.downloadUrl + '">Download Raw JSON Bundle</a>';
                }
                return;
              }
            } catch (_e) {}
            if (tries < 20) setTimeout(poll, 2500);
          }
          poll();
        }
      })();
    </script>
  `;

  return pageShell({
    title: `${brandName} (${domain}) — ${beforeScore}/100 ChatGPT Shopping & EU EAA Score | StoreDoctor AI`,
    description: `Live technical audit and auto-compiled Liquid/GEO/EAA remediation for ${domain}. Score: ${beforeScore}/100 -> ${projectedAfterScore}/100.`,
    canonical,
    bodyHtml,
  });
}

export function renderBattleHtml(compA, compB, baseUrl = 'https://storedoctor.storedoctor-ai.workers.dev') {
  const winner = compA.beforeScore >= compB.beforeScore ? compA : compB;
  const loser = winner.domain === compA.domain ? compB : compA;
  const diff = Math.abs(compA.beforeScore - compB.beforeScore);
  const canonical = `${baseUrl}/vs/${encodeURIComponent(compA.domain)}/${encodeURIComponent(compB.domain)}`;
  const shareText = encodeURIComponent(`ChatGPT Shopping & EU EAA Store Battle: ${compA.brandName} (${compA.beforeScore}/100) vs ${compB.brandName} (${compB.beforeScore}/100) — Winner: ${winner.brandName} (+${diff} pts)`);
  const xShare = `https://twitter.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(canonical)}`;
  const liShare = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonical)}`;

  const cardFor = (c, isWin) => `
    <article class="card card-col lift ${isWin ? 'featured' : ''}">
      <div>
        <span class="pill ${isWin ? '' : 'warn'}">${isWin ? 'LEADING IN AI-SHOPPING & EAA' : 'BEHIND BY ' + diff + ' PTS'}</span>
        <h2 style="margin-top:12px;">${esc(c.brandName)} <small style="font-family:'JetBrains Mono',monospace;font-size:13px;color:var(--muted);">(${esc(c.domain)})</small></h2>
        <div class="score-big" style="color:${scoreColor(c.beforeScore)}">${c.beforeScore}/100</div>
        <div class="k">GMC/EAA: ${c.subscores.shopifyGmcEaa} &middot; AI-GEO: ${c.subscores.aiSearchGeo} &middot; DNS: ${c.subscores.dnsTrust}</div>
        <ul class="issue-list">${c.issues.slice(0, 5).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      </div>
      <a class="btn ${isWin ? 'alt' : 'primary'} full" href="/report/${encodeURIComponent(c.domain)}">View Compiled Fix Pack ($29 Unlock) &rarr;</a>
    </article>
  `;

  const bodyHtml = `
    <section style="padding:48px 0 20px;">
      <span class="eyebrow">HEAD-TO-HEAD AI SHOPPING &amp; EU EAA COMPARISON</span>
      <h1>${esc(compA.brandName)} (${compA.beforeScore}/100) vs. ${esc(compB.brandName)} (${compB.beforeScore}/100)</h1>
      <p class="sub"><strong>${esc(winner.brandName)}</strong> leads by <strong>${diff} points</strong> in AI Shopping discoverability, GMC schema hygiene, and EU EAA readiness. ${esc(loser.brandName)} can jump to <strong>${loser.projectedAfterScore}/100</strong> with its pre-compiled 4-file patch.</p>
      <div class="cta-row">
        <a class="btn primary" href="/report/${encodeURIComponent(loser.domain)}">Fix ${esc(loser.brandName)} ($29 Pack)</a>
        <a class="btn alt" href="${xShare}" target="_blank" rel="noopener">Share on X</a>
        <a class="btn alt" href="${liShare}" target="_blank" rel="noopener">Share on LinkedIn</a>
      </div>
    </section>
    <section class="grid-2">
      ${cardFor(compA, compA.domain === winner.domain)}
      ${cardFor(compB, compB.domain === winner.domain)}
    </section>
    <section class="section">
      <div class="card">
        <h2>Run Your Own Competitor Battle</h2>
        <form class="input-bar" onsubmit="event.preventDefault(); const a=this.a.value.trim().replace(/^https?:\\/\\//i,'').split('/')[0]; const b=this.b.value.trim().replace(/^https?:\\/\\//i,'').split('/')[0]; if(a&&b) location.href='/vs/'+encodeURIComponent(a)+'/'+encodeURIComponent(b);">
          <input name="a" type="text" placeholder="yourstore.com" required />
          <input name="b" type="text" placeholder="competitor.com" required />
          <button class="btn primary" type="submit">Battle Live Now</button>
        </form>
      </div>
    </section>
  `;

  return pageShell({
    title: `${compA.brandName} vs ${compB.brandName} — ChatGPT Shopping & EAA Battle | StoreDoctor AI`,
    description: `Live side-by-side comparison of ${compA.domain} (${compA.beforeScore}/100) vs ${compB.domain} (${compB.beforeScore}/100) on AI Search GEO, GMC schema, and EU EAA compliance.`,
    canonical,
    activeNav: 'battle',
    bodyHtml,
  });
}

export function renderDirectoryHtml(domains, baseUrl = 'https://storedoctor.storedoctor-ai.workers.dev') {
  const rows = domains.map((d) => `
    <div class="card lift" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:16px 20px;">
      <div>
        <strong>${esc(d)}</strong>
        <div class="k">Live AI-Shopping GEO, GMC Schema &amp; EU EAA Pre-Compiled Report</div>
      </div>
      <div class="cta-row">
        <a class="btn alt" href="/report/${encodeURIComponent(d)}">Open Report &rarr;</a>
        <a class="btn alt" href="/vs/${encodeURIComponent(d)}/bellroy.com">Compare</a>
      </div>
    </div>
  `).join('');

  const bodyHtml = `
    <section style="padding:48px 0 18px;">
      <span class="eyebrow">PUBLIC E-COMMERCE AI-SEARCH &amp; EU EAA INDEX</span>
      <h1>Live Audited Stores (${domains.length})</h1>
      <p class="sub">Inspect real-time ChatGPT Shopping (GEO), Google Merchant Center JSON-LD, and EU EAA readiness scores plus auto-compiled Liquid patches, or audit your own store below.</p>
      <form class="input-bar" style="max-width:620px;margin:16px 0 24px;" onsubmit="event.preventDefault(); const d=this.dom.value.trim().replace(/^https?:\\/\\//i,'').split('/')[0]; if(d) location.href='/report/'+encodeURIComponent(d);">
        <input name="dom" type="text" placeholder="Enter any Shopify store (e.g. yourstore.com)" required />
        <button class="btn primary" type="submit">Compile Live Report (4s) &rarr;</button>
      </form>
    </section>
    <section style="display:grid;gap:12px;">${rows}</section>
  `;

  return pageShell({
    title: `Live Shopify AI-Search & EU EAA Directory (${domains.length} Brands) | StoreDoctor AI`,
    description: 'Browse live ChatGPT Shopping (GEO), Google Merchant Center schema, and EU EAA accessibility scores across global DTC brands.',
    canonical: `${baseUrl}/directory`,
    activeNav: 'directory',
    bodyHtml,
  });
}

export function renderDealRoomHtml(compiled, links, baseUrl = 'https://storedoctor.storedoctor-ai.workers.dev') {
  const { domain, brandName, beforeScore, projectedAfterScore, subscores, issues, totalCompiledLines } = compiled;
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const canonical = `${cleanBase}/deal/${encodeURIComponent(domain)}`;
  const reportUrl = `${cleanBase}/report/${encodeURIComponent(domain)}`;
  const lift = Math.max(0, Number(projectedAfterScore) - Number(beforeScore));
  const retainerMailto = `mailto:matiascorrea2024@gmail.com?subject=${encodeURIComponent(`Dedicated Shopify + n8n Ops Retainer ($500/mo) — ${domain}`)}&body=${encodeURIComponent(`Company / Domain: ${domain}\nPreferred Rail: Payoneer USD ACH (XX-1737)\nMonthly Priority Backlog (Shopify Liquid / GMC / GEO / n8n):\n`)}`;
  const agencyMailto = `mailto:matiascorrea2024@gmail.com?subject=${encodeURIComponent(`Agency White-Label Partner ($199/mo · 25 Stores) — ${domain}`)}&body=${encodeURIComponent(`Agency / Domain: ${domain}\nActive Client Stores Count:\nPreferred Rail: Payoneer USD ACH or PayPal\n`)}`;

  const tiersData = JSON.stringify({
    pack29: {
      badge: 'SELF-SERVE SOFTWARE · INSTANT',
      title: 'StoreDoctor 4-File Custom Pack',
      price: '$29',
      cadence: 'one-time · instant Edge download',
      sla: 'Instant (< 60 seconds after Card / PayPal IPN)',
      rail: 'Card or PayPal (Automated Cloudflare KV Unlock)',
      roi: 'Saves 6–10 hours of custom Liquid & JSON-LD engineering ($600+ agency dev time) for $29.',
      deliverables: [
        `Custom /llms.txt generated from ${domain}'s live catalog`,
        'Native GMC OfferShippingDetails & MerchantReturnPolicy JSON-LD Liquid',
        'Native WCAG 2.2 AA / EU EAA semantic shield (zero overlay widgets)',
        '3-minute duplicate-theme diff & verification checklist',
      ],
      primaryLabel: `Unlock 4 Custom Files for ${domain} — $29`,
      primaryHref: links.unlock29Url,
      secondaryLabel: 'Inspect Live Code Preview First',
      secondaryHref: reportUrl,
    },
    sprint250: {
      badge: 'RECOMMENDED · 48H TURNKEY UNDER NDA',
      title: '48h Duplicate-Theme Turnkey Sprint',
      price: '$250',
      cadence: 'flat per store · 100% Working-Code Guarantee',
      sla: '24–48 hours on an unpublished duplicate Shopify theme',
      rail: 'Payoneer USD ACH (XX-1737, 0–1% fee) or Instant Card/PayPal',
      roi: `Lifts ${domain} from ${beforeScore}/100 to ${projectedAfterScore}/100 (+${lift} pts) and replaces $590+/yr overlay widgets permanently.`,
      deliverables: [
        'Full implementation inside an unpublished duplicate copy (live checkout untouched)',
        'Native GMC Product/Shipping/Return JSON-LD + /llms.txt AI Search GEO setup',
        'EU EAA / WCAG 2.2 AA remediation (cart traps, ARIA, contrast, missing alt)',
        'Before/After Google Rich Results + axe-core verification logs + Git diff',
      ],
      primaryLabel: `Book $250 48h Sprint for ${domain} (Payoneer ACH)`,
      primaryHref: links.payoneerTurnkeyMailto,
      secondaryLabel: 'Or Pay $250 Instantly (Card / PayPal)',
      secondaryHref: links.paypalTurnkey250Url || `${cleanBase}/sprint`,
    },
    agency199: {
      badge: 'AGENCY MULTIPLIER · WHITE-LABEL',
      title: 'Agency Unlimited Partner (25 Stores + API)',
      price: '$199',
      cadence: '/month · $7.96 per client store · cancel anytime',
      sla: 'Instant white-label reports + weekly automated regression scans',
      rail: 'Payoneer USD ACH or PayPal Subscription',
      roi: 'Bill $500–$1,500/store to your Shopify clients while paying $7.96/store wholesale (>95% agency margin).',
      deliverables: [
        'Unlimited white-label client diagnostic reports & compiled 4-file Liquid packs',
        'Continuous weekly GMC, GEO & WCAG 2.2 regression monitoring across 25 stores',
        'Direct REST API + Apify bulk integration for prospect lead-magnets',
        'Priority 24–48h white-label engineering overflow at wholesale partner rates',
      ],
      primaryLabel: 'Start $199/mo Agency Plan (PayPal / Card)',
      primaryHref: links.subAgency199Url,
      secondaryLabel: 'Request Payoneer USD ACH Agency Invoice',
      secondaryHref: agencyMailto,
    },
    retainer500: {
      badge: 'DEDICATED ENGINEERING · HIGH VELOCITY',
      title: 'Monthly Shopify + n8n Ops Retainer',
      price: '$500',
      cadence: '/month · dedicated engineering capacity',
      sla: 'Same-day turnaround on schema, Liquid, CRO & n8n webhook pipelines',
      rail: 'Payoneer USD ACH Corporate Invoice (XX-1737)',
      roi: 'Replaces a $6,000+/mo in-house automation & Shopify technical engineer with predictable fixed monthly execution.',
      deliverables: [
        'Continuous Shopify OS 2.0 performance, GMC schema, GEO & WCAG upkeep',
        'Production n8n webhook deduplication, CRM sync & automated reporting pipelines',
        'Priority bug fixes across up to 10 client themes or internal storefronts',
        'Direct Slack / Email engineering access (GMT-3 full US East & UK overlap)',
      ],
      primaryLabel: `Reserve $500/mo Ops Retainer for ${domain} (Payoneer ACH)`,
      primaryHref: retainerMailto,
      secondaryLabel: 'Start With a $250 48h Trial Sprint First',
      secondaryHref: links.payoneerTurnkeyMailto,
    },
  });

  const bodyHtml = `
    <section class="hero-split">
      <div>
        <span class="eyebrow">SCOPEMINT INTERACTIVE DEAL ROOM &middot; ${esc(domain)}</span>
        <h1>Scope &amp; Fix Proposal for ${esc(brandName)}</h1>
        <p class="sub">Prepared live from <strong>${esc(domain)}</strong>'s storefront audit (<strong>${beforeScore}/100 &rarr; ${projectedAfterScore}/100</strong>, ${totalCompiledLines} compiled lines). Select your engagement tier below to inspect deliverables, guarantee terms, and 1-click kickoff.</p>
        <div class="cta-row">
          <a class="btn primary" href="#scope-selector">Select Scope &amp; Kickoff &darr;</a>
          <a class="btn alt" href="${esc(reportUrl)}">Inspect Live Code Preview</a>
        </div>
      </div>

      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="k">AUDITED IMPACT &middot; ${esc(domain)}</span>
          <span class="pill">+${lift} PTS LIFT</span>
        </div>
        <div style="display:flex;align-items:baseline;justify-content:space-between;margin-top:14px;gap:12px;">
          <div><div class="k">CURRENT</div><div class="score-big" style="color:${scoreColor(beforeScore)};">${beforeScore}/100</div></div>
          <div style="font-size:24px;color:var(--muted);">&rarr;</div>
          <div style="text-align:right;"><div class="k">TARGET</div><div class="score-big" style="color:var(--accent);">${projectedAfterScore}/100</div></div>
        </div>
        <div class="meter-track">
          <div class="meter-after" style="width:${Math.min(100, projectedAfterScore)}%;"></div>
          <div class="meter-before" style="width:${Math.min(100, beforeScore)}%;background:${scoreColor(beforeScore)};"></div>
        </div>
        <div class="k" style="margin-bottom:6px;">TOP DETECTED BLOCKERS (${issues.length})</div>
        <ul class="issue-list" style="margin-top:4px;">${(issues.length ? issues.slice(0, 3) : ['Ready for continuous GMC/GEO monitoring & verified badge']).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      </div>
    </section>

    <section id="scope-selector" class="section">
      <span class="eyebrow">INTERACTIVE STATEMENT OF WORK (SOW)</span>
      <h2>Toggle Your Scope — Instant Pricing, ROI &amp; Kickoff.</h2>
      <div class="cta-row" style="margin:18px 0 22px;" id="tierTabs">
        <button class="btn alt" type="button" data-tier="pack29" onclick="pickTier('pack29')">$29 Self-Serve Pack</button>
        <button class="btn primary" type="button" data-tier="sprint250" onclick="pickTier('sprint250')">$250 48h Turnkey Sprint</button>
        <button class="btn alt" type="button" data-tier="agency199" onclick="pickTier('agency199')">$199/mo Agency (25 Stores)</button>
        <button class="btn alt" type="button" data-tier="retainer500" onclick="pickTier('retainer500')">$500/mo Ops Retainer</button>
      </div>

      <div class="card featured" id="dealCard">
        <div class="grid-2" style="margin:0;align-items:start;">
          <div>
            <span class="pill" id="dBadge"></span>
            <h2 id="dTitle" style="margin-top:12px;"></h2>
            <div class="price-big"><span id="dPrice"></span> <small id="dCadence"></small></div>
            <p id="dRoi" style="font-size:14.5px;color:var(--accent);font-weight:600;margin:10px 0 14px;"></p>
            <div class="metric-row"><span>Delivery SLA</span><strong id="dSla"></strong></div>
            <div class="metric-row"><span>Payment Rail</span><strong id="dRail"></strong></div>
          </div>
          <div>
            <div class="k">INCLUDED DELIVERABLES</div>
            <ul class="issue-list" id="dDeliverables"></ul>
            <div style="display:grid;gap:10px;margin-top:20px;">
              <a id="dPrimary" class="btn primary full" href="#" target="_blank" rel="noopener"></a>
              <a id="dSecondary" class="btn alt full" href="#" target="_blank" rel="noopener"></a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="grid-3" style="margin-top:0;">
        <div class="card"><div class="k">CLAUSE 01 &middot; ZERO CHECKOUT RISK</div><h3 style="margin-top:8px;">Unpublished Copy Only</h3><p style="font-size:14px;color:var(--muted);margin:0;">All theme edits ship on an unpublished duplicate copy first. Live checkout and active ads are never touched until you approve.</p></div>
        <div class="card"><div class="k">CLAUSE 02 &middot; RISK REVERSAL</div><h3 style="margin-top:8px;">100% Working-Code Guarantee</h3><p style="font-size:14px;color:var(--muted);margin:0;">Every sprint includes before/after Google Rich Results and axe-core logs. If validation fails, you pay $0 balance (or receive a full refund).</p></div>
        <div class="card"><div class="k">CLAUSE 03 &middot; IP &amp; NDA</div><h3 style="margin-top:8px;">100% Client IP Ownership</h3><p style="font-size:14px;color:var(--muted);margin:0;">Zero proprietary lock-in or recurring overlay scripts. You own 100% of every Liquid snippet, JSON-LD block, and n8n workflow delivered.</p></div>
      </div>
    </section>

    <script>
      const TIERS = ${tiersData};
      function pickTier(key) {
        const t = TIERS[key];
        if (!t) return;
        document.getElementById('dBadge').textContent = t.badge;
        document.getElementById('dTitle').textContent = t.title;
        document.getElementById('dPrice').textContent = t.price;
        document.getElementById('dCadence').textContent = t.cadence;
        document.getElementById('dRoi').textContent = t.roi;
        document.getElementById('dSla').textContent = t.sla;
        document.getElementById('dRail').textContent = t.rail;
        const ul = document.getElementById('dDeliverables');
        ul.innerHTML = '';
        t.deliverables.forEach((item) => { const li = document.createElement('li'); li.textContent = item; ul.appendChild(li); });
        const p = document.getElementById('dPrimary');
        p.textContent = t.primaryLabel; p.href = t.primaryHref;
        const s = document.getElementById('dSecondary');
        s.textContent = t.secondaryLabel; s.href = t.secondaryHref;
        document.querySelectorAll('#tierTabs button').forEach((b) => {
          b.className = b.getAttribute('data-tier') === key ? 'btn primary' : 'btn alt';
        });
      }
      pickTier('sprint250');
    </script>
  `;

  return pageShell({
    title: `${brandName} (${domain}) — Interactive Scope & Deal Room | LunaStudio`,
    description: `Interactive $29 / $250 / $199/mo / $500/mo Shopify & AI-Search remediation Deal Room prepared for ${domain} (${beforeScore}/100 -> ${projectedAfterScore}/100).`,
    canonical,
    activeNav: 'sprint',
    bodyHtml,
  });
}

export function renderSitemapXml(domains, baseUrl = 'https://storedoctor.storedoctor-ai.workers.dev') {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const urls = [
    `${cleanBase}/`,
    `${cleanBase}/sprint`,
    `${cleanBase}/directory`,
    `${cleanBase}/vs/orbitkey.com/bellroy.com`,
    `${cleanBase}/vs/ablecarry.com/evergoods.us`,
    `${cleanBase}/vs/gymshark.com/allbirds.com`,
    `${cleanBase}/vs/peakdesign.com/nomadgoods.com`,
    `${cleanBase}/vs/carawayhome.com/hexclad.com`,
    `${cleanBase}/vs/awaytravel.com/monos.com`,
    `${cleanBase}/vs/fellowproducts.com/greatjonesgoods.com`,
    `${cleanBase}/vs/vuoriclothing.com/gymshark.com`,
    `${cleanBase}/vs/brooklinen.com/parachutehome.com`,
    `${cleanBase}/vs/keychron.com/nuphy.com`,
    `${cleanBase}/vs/grovemade.com/ugmonk.com`,
    `${cleanBase}/vs/mejuri.com/missoma.com`,
    `${cleanBase}/vs/glossier.com/rhodeskin.com`,
    `${cleanBase}/vs/olipop.com/liquiddeath.com`,
    `${cleanBase}/vs/bombas.com/allbirds.com`,
    ...domains.map((d) => `${cleanBase}/report/${encodeURIComponent(d)}`),
  ];
  const entries = urls.map((u) => `  <url><loc>${esc(u)}</loc><changefreq>weekly</changefreq></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>`;
}
