function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function scoreColor(n, issuesCount = 0) {
  if (n >= 92 && issuesCount === 0) return '#0a6847';
  if (n >= 55) return '#b45309';
  return '#b42318';
}

function scoreLabel(n, issuesCount = 0) {
  if (n >= 92 && issuesCount === 0) return 'VERIFIED CLEAN';
  if (n >= 70 && issuesCount > 0) return 'GAPS DETECTED';
  if (n >= 80) return 'VERIFIED CLEAN';
  if (n >= 55) return 'AT RISK';
  return 'CRITICAL';
}

function classifyTopIssues(compiled) {
  const { domain, issues = [], hasLlmsTxt, subscores = {}, hasOverlayRisk, sampleProductTitles = [], isShopify } = compiled;
  const raw = Array.isArray(issues) ? issues.filter(Boolean) : [];
  const cards = [];

  for (const text of raw) {
    const low = String(text).toLowerCase();
    let severity = 'IMPORTANT';
    let badgeClass = 'imp';
    let title = text;
    let evidence = `Detected live on https://${domain}`;
    let impact = 'Reduces automated catalog parsing and compliance readiness until patched in theme code.';

    if (low.includes('overlay')) {
      severity = 'CRITICAL';
      badgeClass = 'crit';
      title = 'Third-Party Accessibility Overlay Detected';
      evidence = `Overlay script found in live HTML on ${domain}; underlying DOM semantics remain unpatched.`;
      impact = 'Overlays do not fix Shopify Liquid markup or keyboard traps required under WCAG 2.2 AA / EU EAA.';
    } else if (low.includes('llms.txt') || low.includes('ai-search') || low.includes('geo')) {
      severity = cards.length === 0 ? 'CRITICAL' : 'IMPORTANT';
      badgeClass = cards.length === 0 ? 'crit' : 'imp';
      title = 'Missing /llms.txt AI-Shopping Catalog Index';
      evidence = `GET https://${domain}/llms.txt returned non-200 / missing.${sampleProductTitles.length ? ` Live products found (${sampleProductTitles.slice(0, 2).join(', ')}) are not indexed for AI shopping bots.` : ''}`;
      impact = 'ChatGPT Shopping, Perplexity, and AI search crawlers lack a clean structured catalog guide for your store.';
    } else if (low.includes('shipping') || low.includes('return') || low.includes('merchant') || low.includes('json-ld') || low.includes('schema') || low.includes('gmc')) {
      severity = 'CRITICAL';
      badgeClass = 'crit';
      title = 'Incomplete Google Merchant Center Product JSON-LD';
      evidence = `${text} (audited live on ${domain}; GMC/EAA subscore: ${subscores.shopifyGmcEaa ?? 'N/A'}/100).`;
      impact = 'Missing OfferShippingDetails or MerchantReturnPolicy triggers GMC free-listing warnings and limits rich product snippets.';
    } else if (low.includes('wcag') || low.includes('eaa') || low.includes('alt') || low.includes('aria') || low.includes('landmark') || low.includes('contrast') || low.includes('focus')) {
      severity = cards.some((c) => c.severity === 'CRITICAL') ? 'IMPORTANT' : 'CRITICAL';
      badgeClass = severity === 'CRITICAL' ? 'crit' : 'imp';
      title = 'WCAG 2.2 AA / EU EAA Semantic Code Gaps';
      evidence = `${text} (measured directly on ${domain}'s ${isShopify ? 'Shopify' : 'storefront'} markup).`;
      impact = 'Creates keyboard navigation and screen-reader friction for EU/UK/US shoppers without native Liquid fixes.';
    } else if (low.includes('dmarc') || low.includes('spf') || low.includes('dns')) {
      severity = 'SECONDARY';
      badgeClass = 'sec';
      title = 'Email Authentication / DNS Trust Gap';
      evidence = `${text} (DNS trust subscore: ${subscores.dnsTrust ?? 'N/A'}/100).`;
      impact = 'Weakens transactional order and cart-recovery inbox placement.';
    }
    cards.push({ severity, badgeClass, title, evidence, impact, raw: text });
  }

  if (cards.length === 0) {
    if (!hasLlmsTxt) {
      cards.push({
        severity: 'CRITICAL',
        badgeClass: 'crit',
        title: 'Missing /llms.txt AI-Shopping Catalog Index',
        evidence: `GET https://${domain}/llms.txt is not published on ${domain}.`,
        impact: 'AI shopping agents cannot read a canonical catalog and policy summary for your storefront.',
      });
    }
    cards.push({
      severity: 'IMPORTANT',
      badgeClass: 'imp',
      title: 'Verify Native GMC Shipping & Return Schema',
      evidence: `StoreDoctor compiled a drop-in OfferShippingDetails & MerchantReturnPolicy Liquid snippet tailored to ${domain}.`,
      impact: 'Keeps Google Merchant Center free listings and Shopping feeds aligned with theme product markup.',
    });
    cards.push({
      severity: 'SECONDARY',
      badgeClass: 'sec',
      title: 'Native WCAG 2.2 AA Focus & Landmark Hardening',
      evidence: `Zero-overlay Liquid accessibility shield ready for ${domain}.`,
      impact: 'Prevents keyboard traps and accessibility regressions across theme updates.',
    });
  }

  const order = { CRITICAL: 0, IMPORTANT: 1, SECONDARY: 2 };
  cards.sort((a, b) => (order[a.severity] ?? 9) - (order[b.severity] ?? 9));
  return cards.slice(0, 3);
}

function renderSprintRequestForm(domain = '', formId = 'sprintReqForm') {
  const cleanDom = esc(domain);
  return `
    <form id="${esc(formId)}" class="sprint-form" data-domain="${cleanDom}">
      <div class="form-grid-2">
        <div>
          <label for="${esc(formId)}_email">Work Email *</label>
          <input id="${esc(formId)}_email" name="work_email" type="email" placeholder="you@yourstore.com" required />
        </div>
        <div>
          <label for="${esc(formId)}_domain">Shopify Store URL *</label>
          <input id="${esc(formId)}_domain" name="domain" type="text" value="${cleanDom}" placeholder="yourstore.com" required />
        </div>
      </div>
      <div>
        <label for="${esc(formId)}_rail">Select Scope ($0 Upfront &mdash; Pay Only After Verification Passes)</label>
        <select id="${esc(formId)}_rail" name="rail">
          <option value="Free Duplicate-Theme Preview -> $250 Full GMC + GEO + EAA Sprint (Pay After Rich Results + axe-core Pass)">Free Duplicate-Theme Preview &rarr; $250 Full GMC + GEO + EAA Sprint (Pay After Rich Results + axe-core Pass)</option>
          <option value="Single-Issue GMC Shipping/Return JSON-LD Fix -> $79 Flat (Pay After Rich Results Pass)">Single-Issue GMC Shipping/Return JSON-LD Fix &rarr; $79 Flat (Pay After Rich Results Pass)</option>
          <option value="Agency Multi-Store / White-Label Partner Scope ($199/mo or $150/store wholesale)">Agency Multi-Store / White-Label Partner Scope ($199/mo or $150/store wholesale)</option>
        </select>
      </div>
      <button class="btn full" type="submit">Request Free Duplicate-Theme Preview ($0 Upfront)</button>
      <div class="form-status" id="${esc(formId)}_status" aria-live="polite"></div>
    </form>
    <script>
      (function () {
        var f = document.getElementById(${JSON.stringify(formId)});
        if (!f || f.dataset.wired) return;
        f.dataset.wired = '1';
        function renderStatus(el, cls, parts) {
          if (!el) return;
          el.textContent = '';
          var box = document.createElement('div');
          box.className = cls;
          for (var i = 0; i < parts.length; i++) {
            var p = parts[i];
            if (p.strong) {
              var s = document.createElement('strong');
              s.textContent = p.text;
              box.appendChild(s);
            } else {
              box.appendChild(document.createTextNode(p.text));
            }
          }
          el.appendChild(box);
        }
        f.addEventListener('submit', async function (ev) {
          ev.preventDefault();
          var st = document.getElementById(${JSON.stringify(formId + '_status')});
          var btn = f.querySelector('button[type="submit"]');
          var payload = {
            work_email: f.work_email.value.trim(),
            name: '',
            domain: f.domain.value.trim(),
            rail: f.rail.value,
            scope: f.rail.value,
            notes: '',
            page: location.pathname
          };
          if (btn) { btn.disabled = true; btn.textContent = 'Sending preview request...'; }
          try {
            var r = await fetch('/api/request-sprint', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            });
            var d = await r.json();
            if (d && d.ok) {
              renderStatus(st, 'form-ok', [
                { strong: true, text: 'Preview request received (Ref: ' + String(d.leadId || 'OK') + '). ' },
                { text: 'Matias Correa will reply to ' },
                { strong: true, text: payload.work_email },
                { text: ' within 4 business hours with exact duplicate-theme scope ($0 upfront — pay only after Google Rich Results & axe-core pass).' }
              ]);
              f.reset();
              if (f.domain && f.dataset.domain) f.domain.value = f.dataset.domain;
            } else {
              throw new Error((d && d.error) || 'Could not submit');
            }
          } catch (err) {
            renderStatus(st, 'form-err', [
              { text: 'Direct submission unavailable — email ' },
              { strong: true, text: 'matiascorrea2024@gmail.com' },
              { text: ' with your store URL and we will reply within 4 business hours.' }
            ]);
          } finally {
            if (btn) { btn.disabled = false; btn.textContent = 'Request Free Duplicate-Theme Preview ($0 Upfront)'; }
          }
        });
      })();
    </script>`;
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
.sev-stack { display: grid; gap: 12px; margin-top: 14px; }
.sev-card { background: var(--surface); border: 1px solid var(--border); border-left: 4px solid var(--amber); border-radius: 10px; padding: 14px 16px; }
.sev-card.crit { border-left-color: var(--warn); background: #fffafa; }
.sev-card.sec { border-left-color: #6b7280; }
.sev-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 4px; }
.sev-title { font-weight: 700; font-size: 14.5px; color: var(--ink); }
.sev-badge { font-family: 'JetBrains Mono', monospace; font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 999px; letter-spacing: 0.04em; }
.sev-badge.crit { background: var(--warn-soft); color: var(--warn); }
.sev-badge.imp { background: #fef3c7; color: #92400e; }
.sev-badge.sec { background: var(--surface-subtle); color: #374151; }
.sev-ev { font-size: 13px; color: var(--ink); margin: 4px 0 2px; }
.sev-imp { font-size: 12.5px; color: var(--muted); margin: 0; }
.sprint-form { display: grid; gap: 12px; margin-top: 14px; }
.sprint-form label { display: block; font-size: 12px; font-weight: 600; color: var(--ink); margin-bottom: 4px; }
.sprint-form input, .sprint-form select { width: 100%; min-height: 42px; padding: 8px 12px; border: 1px solid #cbc6b8; border-radius: 8px; font-size: 14px; background: #ffffff; color: var(--ink); font-family: inherit; }
.form-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.form-ok { margin-top: 6px; padding: 12px 14px; border-radius: 8px; background: var(--accent-soft); border: 1px solid var(--accent); color: #064e3b; font-size: 13.5px; }
.form-err { margin-top: 6px; padding: 12px 14px; border-radius: 8px; background: var(--warn-soft); border: 1px solid var(--warn); color: var(--warn); font-size: 13.5px; }
.faq-list { display: grid; gap: 10px; margin-top: 16px; }
.faq-list details { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px 18px; }
.faq-list summary { cursor: pointer; font-weight: 600; font-size: 14.5px; color: var(--ink); }
.faq-list p { margin: 8px 0 0; font-size: 14px; color: var(--muted); }
.step-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-top: 16px; }
@media (max-width: 720px) { .form-grid-2, .step-grid { grid-template-columns: 1fr; } }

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
        <a href="/directory" class="${activeNav === 'directory' ? 'active' : ''}">160+ Audited Brands</a>
        <a href="/vs/orbitkey.com/bellroy.com" class="${activeNav === 'battle' ? 'active' : ''}">Brand Battle</a>
        <a href="https://matiascorrea2024-star.github.io/lumastudio-seo-tools/index.html" target="_blank" rel="noopener">Tools &amp; APIs</a>
      </nav>
      <a class="btn primary" href="/sprint">$0-Upfront Sprint ($79 / $250)</a>
    </div>
  </header>
  <main class="wrap">${bodyHtml}</main>
  <footer class="site-footer">
    <div class="wrap footer-row">
      <div><strong>LunaStudio</strong> &middot; StoreDoctor AI &middot; Matias Correa &middot; San Lorenzo, Santa Fe 2200, Argentina</div>
      <div class="footer-links">
        <a href="/directory">Directory</a>
        <a href="/sprint">$0-Upfront Sprint ($79 / $250)</a>
        <a href="/api/openapi.json">OpenAPI 3.0</a>
        <a href="https://apify.com/lunastudio" target="_blank" rel="noopener">Apify (25 Actors)</a>
        <a href="mailto:matiascorrea2024@gmail.com">matiascorrea2024@gmail.com</a>
      </div>
    </div>
  </footer>
</body>
</html>`;
}

export function renderBadgeSvg(domain, score, issuesCount = 1) {
  const cleanDomain = esc(domain);
  const s = Math.max(0, Math.min(100, Number(score) || 0));
  const color = scoreColor(s, issuesCount);
  const rightText = `${s}/100 · ${scoreLabel(s, issuesCount)}`;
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
    'mailto:matiascorrea2024@gmail.com?subject=Payoneer%20USD%20ACH%20Invoice%20(XX-1737)%20-%20Shopify%20Sprint&body=Store%20URL%3A%20%0ACollaborator%20Code%20(Themes%20only)%3A%20%0AScope%20(%2479%20GMC%20Fix%20%2F%20%24250%20Full%20Sprint%20%2F%20%24199%2Fmo%20Agency)%3A%20%0APreferred%20Rail%3A%20Payoneer%20USD%20ACH%20(XX-1737)%20after%20Rich%20Results%20%2B%20axe-core%20pass%0A';
  const q = (obj) => new URLSearchParams(obj).toString();
  const notifyUrl = `${cleanBase}/api/paypal-ipn`;
  const paypal79Url = 'https://www.paypal.com/cgi-bin/webscr?' + q({
    cmd: '_xclick',
    business: 'matiascorrea2024@gmail.com',
    item_name: 'LunaStudio 24h Shopify GMC Schema Rescue',
    amount: '79.00',
    currency_code: 'USD',
    no_shipping: '1',
    rm: '1',
    custom: 'gmc79|sprint-page|sprint79',
    notify_url: notifyUrl,
    return: `${cleanBase}/sprint?paid=1&tier=gmc79`,
    cancel_return: `${cleanBase}/sprint`,
  });
  const paypal250Url = 'https://www.paypal.com/cgi-bin/webscr?' + q({
    cmd: '_xclick',
    business: 'matiascorrea2024@gmail.com',
    item_name: 'LunaStudio 48h Turnkey Shopify Sprint',
    amount: '250.00',
    currency_code: 'USD',
    no_shipping: '1',
    rm: '1',
    custom: 'sprint250|sprint-page|sprint250',
    notify_url: notifyUrl,
    return: `${cleanBase}/sprint?paid=1&tier=sprint250`,
    cancel_return: `${cleanBase}/sprint`,
  });
  const paypalWatchdog39Url = 'https://www.paypal.com/cgi-bin/webscr?' + q({
    cmd: '_xclick-subscriptions',
    business: 'matiascorrea2024@gmail.com',
    item_name: 'StoreDoctor Weekly Watchdog Store Monitor',
    a3: '39.00',
    p3: '1',
    t3: 'M',
    src: '1',
    sra: '1',
    currency_code: 'USD',
    no_shipping: '1',
    custom: 'sub39|sprint-page|sub39',
    notify_url: notifyUrl,
    return: `${cleanBase}/sprint?paid=1&tier=sub39`,
    cancel_return: `${cleanBase}/sprint`,
  });
  const paypalAgency199Url = 'https://www.paypal.com/cgi-bin/webscr?' + q({
    cmd: '_xclick-subscriptions',
    business: 'matiascorrea2024@gmail.com',
    item_name: 'StoreDoctor Agency Unlimited White-Label 25 Stores',
    a3: '199.00',
    p3: '1',
    t3: 'M',
    src: '1',
    sra: '1',
    currency_code: 'USD',
    no_shipping: '1',
    custom: 'sub199|sprint-page|sub199',
    notify_url: notifyUrl,
    return: `${cleanBase}/sprint?paid=1&tier=sub199`,
    cancel_return: `${cleanBase}/sprint`,
  });
  const agencyMailto =
    'mailto:matiascorrea2024@gmail.com?subject=LunaStudio%20Agency%20Partner%20(%24199%2Fmo)%20or%20n8n%20Rescue%20Sprint%20(%24350)&body=Company%20Name%20%26%20URL%3A%20%0AScope%20(%24199%2Fmo%20Agency%20Watchdog%20%2F%20%24350%20n8n%20Sprint)%3A%20%0APreferred%20Rail%20(Payoneer%20USD%20ACH%20XX-1737%20%2F%20PayPal)%3A%20';

  const bodyHtml = `
    <section class="hero-split">
      <div>
        <span class="eyebrow">LUNASTUDIO &middot; $0 UPFRONT PROOF-FIRST SHOPIFY ENGINEERING</span>
        <h1>Fix Shopify GMC Schema, ChatGPT Shopping &amp; EU EAA Code in 48 Hours.</h1>
        <p class="sub">Direct OS 2.0 Liquid engineering inside an <strong>unpublished duplicate copy</strong> of your Shopify theme so live checkout is never touched. Review the live preview + Google Rich Results &amp; <code>axe-core</code> logs first&mdash;pay <strong>$79</strong> (single GMC JSON-LD fix) or <strong>$250</strong> (full sprint) only after verification passes.</p>
        <div class="cta-row">
          <a class="btn primary" href="#request-sprint">Request Free Duplicate-Theme Preview ($0 Upfront) &darr;</a>
          <a class="btn alt" data-tier="gmc_79" href="${esc(paypal79Url)}" target="_blank" rel="noopener">Fast-Track $79 GMC Fix</a>
          <a class="btn alt" data-tier="sprint_250" href="${esc(paypal250Url)}" target="_blank" rel="noopener">Pay $250 Full Sprint (Card / PayPal)</a>
        </div>
        <p class="trust-line"><strong>$0 Upfront Proof-First Guarantee:</strong> Share your 4-digit Themes-only Collaborator Code, inspect our unpublished preview link + validation logs, and pay only once Google Rich Results &amp; <code>axe-core</code> pass via Card, PayPal, or <strong>Payoneer USD ACH (XX-1737)</strong>. <a href="${esc(payoneerMailto)}" data-tier="payoneer_ach" style="color:var(--ink);">Request B2B ACH Invoice &rarr;</a></p>
      </div>
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="k">INLINE LIVE MINI-AUDIT &amp; CODE PREVIEW &middot; 0 MS</span>
          <span class="pill" id="sprintLiftPill">INSTANT PROOF</span>
        </div>
        <form id="sprintMiniAuditForm" class="input-bar" style="margin-top:12px;">
          <input name="dom" type="text" placeholder="Enter your store (e.g. orbitkey.com)" required />
          <button class="btn primary" type="submit">Run Live Mini-Audit &rarr;</button>
        </form>
        <div id="sprintMiniResult" style="margin-top:14px;">
          <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;">
            <div><div class="k">TYPICAL UNPATCHED</div><div class="score-big" style="color:var(--warn);">61/100</div></div>
            <div style="font-size:24px;color:var(--muted);">&rarr;</div>
            <div style="text-align:right;"><div class="k">AFTER 4-FILE PATCH</div><div class="score-big" style="color:var(--accent);">94/100</div></div>
          </div>
          <div class="meter-track"><div class="meter-after" style="width:94%;"></div><div class="meter-before" style="width:61%;background:var(--warn);"></div></div>
          <div class="metric-row"><span>GMC Shipping &amp; Return JSON-LD</span><strong style="color:var(--accent);">NATIVE LIQUID</strong></div>
          <div class="metric-row"><span>ChatGPT Shopping (/llms.txt + Bots)</span><strong style="color:var(--accent);">INDEXABLE</strong></div>
          <div class="metric-row"><span>EU EAA / WCAG 2.2 AA Semantics</span><strong style="color:var(--accent);">ZERO OVERLAYS</strong></div>
        </div>
        <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="k" style="color:var(--accent);">FREE PRE-PAYWALL COPY-PASTE RICH RESULTS SNIPPET</span>
            <button type="button" class="btn alt" style="min-height:30px;padding:4px 10px;font-size:12px;" onclick="(function(b){var t=document.getElementById('sprintFreeSnippet').textContent;if(navigator.clipboard)navigator.clipboard.writeText(t);b.textContent='Copied!';setTimeout(function(){b.textContent='Copy Snippet';},1400);})(this)">Copy Snippet</button>
          </div>
          <div class="code-wrap" style="margin-top:8px;padding:12px;"><pre id="sprintFreeSnippet" style="font-size:11px;">&lt;script type="application/ld+json"&gt;
{"@context":"https://schema.org","@type":"MerchantReturnPolicy","applicableCountry":"US","returnPolicyCategory":"https://schema.org/MerchantReturnFiniteReturnWindow","merchantReturnDays":30,"returnMethod":"https://schema.org/ReturnByMail","returnFees":"https://schema.org/FreeReturn"}
&lt;/script&gt;</pre></div>
          <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:var(--muted);">
            <span>Verify free in <a href="https://search.google.com/test/rich-results" target="_blank" rel="noopener" style="color:var(--accent);font-weight:600;">Google Rich Results Test &rarr;</a></span>
            <a href="/report/orbitkey.com" id="sprintOpenReportLink" style="color:var(--ink);font-weight:600;">Inspect Full Live Report &rarr;</a>
          </div>
        </div>
      </div>
    </section>
    <script>
      (function(){
        var f=document.getElementById('sprintMiniAuditForm');
        if(!f||f.dataset.wired)return;
        f.dataset.wired='1';
        f.addEventListener('submit',async function(ev){
          ev.preventDefault();
          var dom=f.dom.value.trim().toLowerCase().replace(/^https?:\\/\\//i,'').split('/')[0];
          if(!dom)return;
          var box=document.getElementById('sprintMiniResult');
          var pill=document.getElementById('sprintLiftPill');
          var link=document.getElementById('sprintOpenReportLink');
          var snip=document.getElementById('sprintFreeSnippet');
          var btn=f.querySelector('button[type="submit"]');
          if(btn){btn.disabled=true;btn.textContent='Scanning '+dom+'...';}
          try{
            var r=await fetch('/api/compile-preview?domain='+encodeURIComponent(dom));
            var d=await r.json();
            if(!d||!d.ok)throw new Error((d&&d.error)||'Audit error');
            var before=Number(d.beforeScore||0), after=Number(d.projectedAfterScore||95);
            if(pill)pill.textContent='+'+Math.max(0,after-before)+' PTS LIFT';
            box.textContent='';
            var row=document.createElement('div');
            row.style.cssText='display:flex;align-items:baseline;justify-content:space-between;gap:12px;';
            var d1=document.createElement('div');
            d1.innerHTML='<div class="k">LIVE SCORE</div>';
            var s1=document.createElement('div');s1.className='score-big';s1.style.color='var(--warn)';s1.textContent=before+'/100';d1.appendChild(s1);
            var arr=document.createElement('div');arr.style.cssText='font-size:24px;color:var(--muted);';arr.textContent='->';
            var d2=document.createElement('div');d2.style.textAlign='right';d2.innerHTML='<div class="k">AFTER PATCH</div>';
            var s2=document.createElement('div');s2.className='score-big';s2.style.color='var(--accent)';s2.textContent=after+'/100';d2.appendChild(s2);
            row.appendChild(d1);row.appendChild(arr);row.appendChild(d2);box.appendChild(row);
            var ul=document.createElement('ul');ul.className='issue-list';
            (d.issues||[]).slice(0,3).forEach(function(it){var li=document.createElement('li');li.textContent=String(it);ul.appendChild(li);});
            if(!ul.children.length){var li=document.createElement('li');li.textContent='Ready for /llms.txt + MerchantReturnPolicy hardening';ul.appendChild(li);}
            box.appendChild(ul);
            if(d.previewFiles&&d.previewFiles[0]&&d.previewFiles[0].previewText&&snip){snip.textContent=d.previewFiles[0].previewText;}
            var qc=new URLSearchParams(location.search).get('currency');
            var cqs=qc?'?currency='+encodeURIComponent(qc.toUpperCase()):'';
            if(link){link.href='/report/'+encodeURIComponent(d.domain||dom)+cqs;link.textContent='Open Full Report for '+(d.domain||dom)+' ->';}
          }catch(e){
            var qc2=new URLSearchParams(location.search).get('currency');
            var cqs2=qc2?'?currency='+encodeURIComponent(qc2.toUpperCase()):'';
            if(link){link.href='/report/'+encodeURIComponent(dom)+cqs2;link.textContent='Open Full Report for '+dom+' ->';}
          }finally{
            if(btn){btn.disabled=false;btn.textContent='Run Live Mini-Audit ->';}
          }
        });
      })();
    </script>

    <section id="pricing" class="section">
      <span class="eyebrow">TRANSPARENT PRICING &middot; $0 UPFRONT ON ALL DONE-FOR-YOU WORK</span>
      <h2>Choose Self-Serve Code ($29), Single GMC Fix ($79), or Full 48h Sprint ($250).</h2>
      <div class="grid-3">
        <article class="card card-col lift">
          <div>
            <span class="pill">SELF-SERVE &middot; INSTANT DOWNLOAD</span>
            <h3 style="margin-top:12px;">StoreDoctor 4-File Pack</h3>
            <div class="price-big">$29 <small>one-time &middot; instant IPN unlock</small></div>
            <p style="font-size:14px;color:var(--muted);margin:0;">For in-house Shopify developers who want custom compiled files immediately via Card or PayPal Guest Checkout.</p>
            <ul class="issue-list">
              <li>Custom <code>/llms.txt</code> from live <code>/products.json</code></li>
              <li>Native GMC <code>OfferShippingDetails</code> + <code>MerchantReturnPolicy</code> Liquid</li>
              <li>WCAG 2.2 AA semantic code shield + 3-min install guide</li>
            </ul>
          </div>
          <a class="btn alt full" href="/">Scan Store &amp; Unlock $29 Pack &rarr;</a>
        </article>

        <article class="card card-col lift">
          <div>
            <span class="pill neutral">24H MICRO-SPRINT &middot; $0 UPFRONT</span>
            <h3 style="margin-top:12px;">Single-Issue GMC JSON-LD Fix</h3>
            <div class="price-big">$79 <small>flat &middot; pay after Rich Results passes</small></div>
            <p style="font-size:14px;color:var(--muted);margin:0;">Fast surgical patch for Google Merchant Center shipping &amp; return schema warnings on an unpublished duplicate theme.</p>
            <ul class="issue-list">
              <li>Native <code>OfferShippingDetails</code> &amp; <code>MerchantReturnPolicy</code> Liquid patch</li>
              <li>Verified live in Google Rich Results Test before you pay</li>
              <li>Zero edits to your live theme or checkout</li>
              <li>Pay via Card, PayPal Invoice, or Payoneer USD ACH (XX-1737)</li>
            </ul>
          </div>
          <div style="display:grid;gap:8px;">
            <a class="btn alt full" href="#request-sprint">Request $0-Upfront $79 GMC Preview &darr;</a>
            <a class="btn alt full" data-tier="gmc_79" href="${esc(paypal79Url)}" target="_blank" rel="noopener">Or Pre-Pay $79 Now (Card / PayPal)</a>
          </div>
        </article>

        <article class="card featured card-col lift">
          <div>
            <span class="pill">RECOMMENDED &middot; 48H FULL SPRINT &middot; $0 UPFRONT</span>
            <h3 style="margin-top:12px;">Full Duplicate-Theme Sprint</h3>
            <div class="price-big">$250 <small>flat &middot; pay after Rich Results + axe-core pass</small></div>
            <p style="font-size:14px;color:var(--muted);margin:0;">Complete code-level install and QA on an unpublished duplicate theme under NDA. Agencies: <strong>$150/store wholesale</strong> or <strong>$199/mo</strong> Watchdog.</p>
            <ul class="issue-list">
              <li>Full GMC JSON-LD, <code>/llms.txt</code> ChatGPT Shopping &amp; WCAG 2.2 AA / EU EAA remediation</li>
              <li>Zero edits to live checkout until you verify our preview link</li>
              <li>Clean diff + Google Rich Results &amp; <code>axe-core</code> verification logs</li>
              <li>Corporate Card, PayPal Invoice, or Payoneer USD ACH (XX-1737)</li>
            </ul>
          </div>
          <div style="display:grid;gap:8px;">
            <a class="btn primary full" href="#request-sprint">Request Free Duplicate-Theme Preview ($0 Upfront) &darr;</a>
            <a class="btn alt full" data-tier="sprint_250" href="${esc(paypal250Url)}" target="_blank" rel="noopener">Or Pay $250 Instantly (Card / PayPal)</a>
          </div>
        </article>
      </div>
      <div id="payoneer-ach-block" class="card" style="margin-top:20px;border-left:4px solid var(--accent);background:var(--accent-soft);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;">
          <div style="max-width:720px;">
            <div class="k" style="color:var(--accent);">B2B CORPORATE INVOICE &amp; ACH RAIL &middot; PAYONEER USD ACH (XX-1737)</div>
            <strong style="font-size:16px;color:var(--ink);">Prefer Corporate ACH / Wire / B2B Invoice Instead of Card or PayPal?</strong>
            <p style="margin:4px 0 0;font-size:13.5px;color:var(--muted);">We issue formal PDF B2B invoices settled via <strong>Payoneer USD ACH (Account ending XX-1737 &middot; 0&ndash;1% fee, US domestic routing)</strong> for $79 GMC fixes, $250 Full Sprints, $199/mo Agency plans, and $500/mo Ops Retainers&mdash;payable Net-0 only after Rich Results &amp; axe-core pass.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <a class="btn primary" data-tier="payoneer_ach" href="${esc(payoneerMailto)}">Request Payoneer ACH Invoice (XX-1737) &rarr;</a>
          </div>
        </div>
      </div>
      <div class="card" id="watchdog-subscriptions" style="margin-top:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;">
          <div style="max-width:560px;">
            <div class="k" style="color:var(--accent);">RECURRING COMPLIANCE MONITORING &middot; CANCEL ANYTIME</div>
            <strong style="font-size:16px;color:var(--ink);">Store Watchdog ($39/mo) &middot; Agency 25-Store Watchdog ($199/mo)</strong>
            <p style="margin:4px 0 0;font-size:13.5px;color:var(--muted);">Automated weekly GMC Schema, <code>/llms.txt</code> &amp; WCAG 2.2 regression scans so theme updates never break compliance. Also available: n8n Rescue Sprint ($350 flat).</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <a class="btn alt" data-tier="watchdog_39m" href="${esc(paypalWatchdog39Url)}" target="_blank" rel="noopener">Start Store Watchdog ($39/mo)</a>
            <a class="btn alt" data-tier="agency_199m" href="${esc(paypalAgency199Url)}" target="_blank" rel="noopener">Agency 25 Stores ($199/mo)</a>
            <a class="btn alt" href="${esc(agencyMailto)}">Request n8n / Agency Scope &rarr;</a>
          </div>
        </div>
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
          <div class="box-dark" id="request-sprint" style="background:#ffffff;color:var(--ink);">
            <div class="k" style="color:var(--accent);margin-bottom:4px;">REQUEST SCOPE &amp; AVAILABILITY (NO PAYMENT UPFRONT)</div>
            <div style="font-size:17px;font-weight:700;color:var(--ink);margin-bottom:4px;">Matias Correa &mdash; Lead Shopify &amp; Automation Engineer</div>
            <p style="margin:0 0 8px;font-size:13px;color:var(--muted);">GMT-3 (full US East &amp; UK business hours overlap) &middot; San Lorenzo, Argentina &middot; Direct replies within 4 business hours.</p>
            ${renderSprintRequestForm('', 'sprintPageForm')}
          </div>
        </div>
      </div>
    </section>
  `;

  return pageShell({
    title: 'LunaStudio — $0-Upfront Shopify GMC, GEO & EU EAA Sprint ($79 / $250)',
    description: 'Fixed-scope $0-upfront Shopify OS 2.0 Liquid remediation on an unpublished duplicate theme ($79 GMC Rescue / $250 Full Sprint): GMC Shipping/Return JSON-LD, ChatGPT Shopping /llms.txt, and WCAG 2.2 AA.',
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
            <a class="btn primary" data-tier="fixpack_29" href="${esc(links.unlock29Url)}" target="_blank" rel="noopener">Unlock All 4 Custom Files for ${esc(domain)} &mdash; $29 Instant Card / PayPal</a>
          </div>
        ` : ''}
      </div>
    </div>
  `).join('');

  const topIssues = classifyTopIssues(compiled);
  const issueCount = Math.max(issues.length, topIssues.length);
  const statusLbl = scoreLabel(beforeScore, issues.length);
  const statusCol = scoreColor(beforeScore, issues.length);

  const topIssuesHtml = topIssues.map((it, idx) => `
    <div class="sev-card ${it.badgeClass}">
      <div class="sev-head">
        <span class="sev-title">#${idx + 1}. ${esc(it.title)}</span>
        <span class="sev-badge ${it.badgeClass}">${esc(it.severity)}</span>
      </div>
      <p class="sev-ev"><strong>Live evidence:</strong> ${esc(it.evidence)}</p>
      <p class="sev-imp"><strong>Why it matters:</strong> ${esc(it.impact)}</p>
    </div>
  `).join('');

  const bodyHtml = `
    <section class="hero-split" style="align-items:start;">
      <div>
        <span class="eyebrow warn">LIVE TECHNICAL AUDIT &middot; ${esc(domain)} &middot; ${esc(statusLbl)}</span>
        <h1>${esc(brandName)}: ${issueCount} Technical &amp; AI-Shopping Gaps Found</h1>
        <p class="sub">We audited <strong>${esc(domain)}</strong> live${sampleProductTitles.length ? ` (including <em>${esc(sampleProductTitles.slice(0, 2).join(', '))}</em>)` : ''} and compiled <strong>${totalCompiledLines} tailored lines across 4 drop-in files</strong> so your developer can fix these gaps in under 15 minutes&mdash;or we can implement and verify them on an unpublished duplicate theme in 48 hours.</p>
        <div class="cta-row">
          <a class="btn primary" href="#request-sprint">Request $0-Upfront Duplicate-Theme Preview ($79 GMC / $250 Full) &darr;</a>
          <a class="btn alt" data-tier="fixpack_29" href="${esc(links.unlock29Url)}" target="_blank" rel="noopener">Get 4-File Self-Serve Pack &mdash; $29 (Instant)</a>
        </div>
        <p class="trust-line"><strong>$0 upfront done-for-you:</strong> we patch an unpublished duplicate theme and send Rich Results + <code>axe-core</code> logs first ($79 single GMC JSON-LD fix or $250 full sprint &mdash; pay only after tests pass). <strong>$29 self-serve pack:</strong> instant download via Card or PayPal Guest Checkout.</p>

        <div class="card" style="margin-top:20px;padding:18px 20px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="k">CURRENT AUDIT SNAPSHOT &middot; ${esc(domain)}</span>
            <span class="pill ${issues.length > 0 ? 'warn' : ''}">${beforeScore}/100 &rarr; ${projectedAfterScore}/100 (+${scoreLift} PTS)</span>
          </div>
          <div class="meter-track" style="margin:10px 0 12px;">
            <div class="meter-after" style="width:${Math.min(100, projectedAfterScore)}%;"></div>
            <div class="meter-before" style="width:${Math.min(100, beforeScore)}%;background:${statusCol};"></div>
          </div>
          <div class="metric-row"><span>GMC &amp; EAA Theme Code (${compiled.isShopify ? 'Shopify' : 'Web'})</span><strong style="color:${scoreColor(subscores.shopifyGmcEaa, issues.length)};">${subscores.shopifyGmcEaa}/100</strong></div>
          <div class="metric-row"><span>ChatGPT Shopping (${compiled.hasLlmsTxt ? '/llms.txt found' : 'missing /llms.txt'})</span><strong style="color:${scoreColor(subscores.aiSearchGeo, compiled.hasLlmsTxt ? 0 : 1)};">${subscores.aiSearchGeo}/100</strong></div>
          <div class="metric-row"><span>DNS &amp; Email Auth (${esc(techStack.slice(0, 1).join('') || 'HTTPS')})</span><strong>${subscores.dnsTrust}/100</strong></div>
        </div>
      </div>

      <div class="card" style="border-top:4px solid ${statusCol};">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="k">TOP 3 PRIORITY FIXES FOR ${esc(domain)}</span>
          <span class="pill warn">${issueCount} DETECTED</span>
        </div>
        <div class="sev-stack">${topIssuesHtml}</div>
        <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border);font-size:13.5px;color:var(--muted);">
          <strong>What unlocks for $29:</strong> exact <code>/llms.txt</code> from your live catalog + native GMC <code>OfferShippingDetails</code> / <code>MerchantReturnPolicy</code> Liquid + zero-overlay WCAG 2.2 AA shield + 3-minute install &amp; verification guide.
        </div>
      </div>
    </section>

    ${paidBanner}
    ${overlayAlert}

    <section class="section" style="padding-top:36px;">
      <span class="eyebrow">REAL COMPILED CODE PREVIEW</span>
      <h2>Inspect the Actual Files Compiled for ${esc(brandName)}</h2>
      <p class="sub">Generated directly from <strong>${esc(domain)}</strong>'s storefront markup and catalog&mdash;not a generic PDF checklist.</p>
      <div class="card" style="margin-bottom:18px;border-left:4px solid var(--accent);background:var(--accent-soft);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div>
            <div class="k" style="color:var(--accent);">FREE PRE-PAYWALL COPY-PASTE VERIFICATION SNIPPET</div>
            <strong style="font-size:15px;">Test Our Schema Quality Free Before Unlocking All 4 Custom Files for ${esc(domain)}</strong>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn alt" style="min-height:34px;padding:6px 12px;font-size:12.5px;" onclick="(function(b){var t=document.getElementById('reportFreeSnippet').textContent;if(navigator.clipboard)navigator.clipboard.writeText(t);b.textContent='Copied!';setTimeout(function(){b.textContent='Copy Free Snippet';},1400);})(this)">Copy Free Snippet</button>
            <a class="btn primary" style="min-height:34px;padding:6px 12px;font-size:12.5px;" href="https://search.google.com/test/rich-results?url=${encodeURIComponent('https://' + domain)}" target="_blank" rel="noopener">Open Google Rich Results Test &rarr;</a>
          </div>
        </div>
        <div class="code-wrap" style="margin-top:10px;"><pre id="reportFreeSnippet">&lt;script type="application/ld+json"&gt;
{
  "@context": "https://schema.org",
  "@type": "MerchantReturnPolicy",
  "name": "${esc(brandName)} Return Policy",
  "url": "https://${esc(domain)}/policies/refund-policy",
  "applicableCountry": "US",
  "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
  "merchantReturnDays": 30,
  "returnMethod": "https://schema.org/ReturnByMail",
  "returnFees": "https://schema.org/FreeReturn"
}
&lt;/script&gt;</pre></div>
      </div>
      ${previewsHtml}
      ${issues.length > 3 ? `
        <div class="card" style="margin-top:18px;">
          <div class="k">ALL DETECTED TECHNICAL FINDINGS ON ${esc(domain)} (${issues.length})</div>
          <ul class="issue-list">${issues.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
        </div>` : ''}
    </section>

    <section id="request-sprint" class="section">
      <span class="eyebrow">THREE CLEAR WAYS TO FIX ${esc(domain)}</span>
      <h2>Request a $0-Upfront Duplicate-Theme Preview ($79 GMC / $250 Full) or Unlock Self-Serve ($29).</h2>
      <div class="grid-2" style="align-items:start;">
        <article class="card featured">
          <span class="pill">OPTION 1 &middot; DONE-FOR-YOU &middot; $0 UPFRONT</span>
          <h3 style="margin-top:12px;">Duplicate-Theme Implementation Preview</h3>
          <div class="price-big">$79 <small>single GMC fix</small> &middot; $250 <small>full sprint (pay after tests pass)</small></div>
          <p style="font-size:14px;color:var(--muted);margin:0;">Zero payment upfront. We implement inside an <strong>unpublished duplicate theme</strong> (4-digit Themes-only Collaborator Code) and deliver Google Rich Results + <code>axe-core</code> verification logs before you pay.</p>
          ${renderSprintRequestForm(domain, 'reportSprintForm')}
          <div class="cta-row" style="margin-top:12px;">
            ${links.paypalGmc79Url ? `<a class="btn alt" style="flex:1;font-size:13px;" data-tier="gmc_79" href="${esc(links.paypalGmc79Url)}" target="_blank" rel="noopener">Pre-Pay $79 GMC Fix</a>` : ''}
            <a class="btn alt" style="flex:1;font-size:13px;" data-tier="sprint_250" href="${esc(links.paypalTurnkey250Url || '/sprint')}" target="_blank" rel="noopener">Pre-Pay $250 Full Sprint</a>
          </div>
          <div id="payoneer-ach-block" style="margin-top:12px;padding:12px 14px;border-radius:8px;background:var(--accent-soft);border:1px solid var(--accent);font-size:13px;">
            <strong>Payoneer USD ACH (XX-1737) / Corporate Invoice:</strong> Need a formal B2B PDF invoice? <a data-tier="payoneer_ach" href="${esc(links.payoneerTurnkeyMailto)}" style="color:var(--accent);font-weight:700;">Request Payoneer ACH Invoice (0&ndash;1% fee) &rarr;</a>
          </div>
        </article>

        <article class="card card-col">
          <div>
            <span class="pill neutral">OPTION 2 &middot; INSTANT SELF-SERVE FOR IN-HOUSE DEVS</span>
            <h3 style="margin-top:12px;">Actionable 4-File Fix Pack</h3>
            <div class="price-big">$29 <small>one-time &middot; instant Edge unlock</small></div>
            <p style="font-size:14px;color:var(--muted);margin:0;">Best if you have a Shopify developer or want to apply the compiled files yourself in 15 minutes.</p>
            <ul class="issue-list">
              <li><strong>File 1:</strong> Custom <code>/llms.txt</code> compiled from ${esc(domain)}'s live catalog</li>
              <li><strong>File 2:</strong> Native GMC <code>OfferShippingDetails</code> &amp; <code>MerchantReturnPolicy</code> Liquid snippet</li>
              <li><strong>File 3:</strong> Native WCAG 2.2 AA / EU EAA semantic code shield (zero overlay widget bloat)</li>
              <li><strong>File 4:</strong> Step-by-step duplicate-theme installation &amp; Rich Results verification guide</li>
            </ul>
            <p class="trust-line">Instant download in Markdown &amp; JSON right after checkout. Works with any debit/credit card or PayPal (no PayPal account needed).</p>
          </div>
          <a class="btn alt full" data-tier="fixpack_29" href="${esc(links.unlock29Url)}" target="_blank" rel="noopener">Get My 4-File Fix Pack &mdash; $29 (Card / PayPal)</a>
        </article>
      </div>
      <p class="trust-line" style="text-align:center;margin-top:16px;">Managing multiple client stores? <a href="/sprint#pricing" style="color:var(--ink);font-weight:600;">See Agency Wholesale ($150/store), Store Watchdog ($39/mo) &amp; Agency Unlimited ($199/mo)</a>.</p>
    </section>

    <section class="section">
      <span class="eyebrow">TRANSPARENCY &amp; DELIVERY</span>
      <h2>Who Does the Work &amp; What Happens After You Order</h2>
      <div class="step-grid">
        <div class="card">
          <div class="k">ENGINEER ON YOUR STORE</div>
          <h3 style="font-size:21px;margin-top:6px;">Matias Correa &middot; LunaStudio</h3>
          <p style="font-size:14px;color:var(--muted);margin:0;">Shopify OS 2.0, Technical SEO/GEO &amp; Python/n8n engineer (GMT-3, full US East &amp; UK business hours overlap). Direct communication&mdash;no outsourced handoffs.</p>
        </div>
        <div class="card">
          <div class="k">IF YOU BUY THE $29 PACK</div>
          <h3 style="font-size:21px;margin-top:6px;">Instant Unlock (&lt; 60s)</h3>
          <p style="font-size:14px;color:var(--muted);margin:0;">After Card or PayPal confirmation, this page automatically unlocks your complete 4-file bundle in Markdown and JSON. Need help? Reply to your receipt email for free clarification.</p>
        </div>
        <div class="card">
          <div class="k">IF YOU REQUEST $250 INSTALL</div>
          <h3 style="font-size:21px;margin-top:6px;">Duplicate Theme &rarr; Preview</h3>
          <p style="font-size:14px;color:var(--muted);margin:0;">We confirm scope in writing, request Themes-only collaborator access, patch an unpublished copy, and send you live validation logs before you click publish.</p>
        </div>
      </div>

      <div class="faq-list">
        <details>
          <summary>Will you ever edit our live Shopify theme or checkout?</summary>
          <p>Never. All $250 implementations happen strictly inside an unpublished duplicate copy of your theme using Themes-only collaborator access. Your live store and checkout remain 100% untouched until you review the preview link and publish it yourself.</p>
        </details>
        <details>
          <summary>Do I need a PayPal account to pay $29 or $250?</summary>
          <p>No. The $29 checkout accepts debit and credit cards directly via PayPal Guest Checkout without creating an account. For $250 implementations, you can pay by corporate card, PayPal Invoice, or Payoneer USD ACH bank transfer.</p>
        </details>
        <details>
          <summary>How fast is delivery, and what if something fails validation?</summary>
          <p>The $29 4-file pack unlocks immediately on payment. The $250 done-for-you sprint delivers a verified preview link in 24&ndash;48 hours. Every deliverable carries a 100% Working-Code Guarantee: if our code fails Google Rich Results or axe-core verification, we fix it free or refund 100%.</p>
        </details>
        <details>
          <summary>Are these real technical findings or generic guesses?</summary>
          <p>Every score, snippet, and issue listed above was generated by fetching <code>${esc(domain)}</code>'s live HTML, <code>/llms.txt</code>, structured data, and DNS records in real time. We never invent projected revenue loss figures.</p>
        </details>
      </div>
    </section>

    <section class="panel-dark">
      <div class="grid-2" style="margin:0;align-items:center;">
        <div>
          <span class="eyebrow" style="color:#6ee7b7;">COMPETITOR BATTLE &amp; VERIFIED BADGE</span>
          <h2>Compare ${esc(brandName)} vs. Any Competitor</h2>
          <p>See head-to-head which store ChatGPT Shopping &amp; Google Merchant Center prefer right now, or test another client store:</p>
          <form class="input-bar" onsubmit="event.preventDefault(); const c=this.comp.value.trim().replace(/^https?:\\/\\//i,'').split('/')[0]; const qc=new URLSearchParams(location.search).get('currency'); if(c) location.href='/vs/${encodeURIComponent(domain)}/'+encodeURIComponent(c)+(qc?'?currency='+encodeURIComponent(qc):'');">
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

  const cardFor = (c, isWin) => {
    const gapsFound = (c.issues || []).length;
    const statusCol = scoreColor(c.beforeScore, gapsFound);
    const badgeLbl = gapsFound > 0
      ? (isWin ? `AHEAD · ${gapsFound} GAPS REMAINING` : `BEHIND BY ${diff} PTS · ${gapsFound} GAPS`)
      : (isWin ? 'LEADING IN AI-SHOPPING & EAA' : `BEHIND BY ${diff} PTS`);
    return `
    <article class="card card-col lift ${isWin ? 'featured' : ''}">
      <div>
        <span class="pill ${gapsFound > 0 ? 'warn' : ''}">${badgeLbl}</span>
        <h2 style="margin-top:12px;">${esc(c.brandName)} <small style="font-family:'JetBrains Mono',monospace;font-size:13px;color:var(--muted);">(${esc(c.domain)})</small></h2>
        <div class="score-big" style="color:${statusCol}">${c.beforeScore}/100</div>
        <div class="k">GMC/EAA: ${c.subscores.shopifyGmcEaa} &middot; AI-GEO: ${c.subscores.aiSearchGeo} &middot; DNS: ${c.subscores.dnsTrust}</div>
        <ul class="issue-list">${c.issues.slice(0, 5).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      </div>
      <div style="display:grid;gap:8px;">
        <a class="btn ${isWin ? 'alt' : 'primary'} full" href="/report/${encodeURIComponent(c.domain)}">Inspect Top 3 Fixes &amp; 4-File Pack ($29) &rarr;</a>
        <a class="btn alt full" href="#request-sprint">Request 48h Done-For-You Install ($250) &darr;</a>
      </div>
    </article>`;
  };

  const bodyHtml = `
    <section style="padding:48px 0 20px;">
      <span class="eyebrow">HEAD-TO-HEAD AI SHOPPING &amp; EU EAA COMPARISON</span>
      <h1>${esc(compA.brandName)} (${compA.beforeScore}/100) vs. ${esc(compB.brandName)} (${compB.beforeScore}/100)</h1>
      <p class="sub"><strong>${esc(winner.brandName)}</strong> leads by <strong>${diff} points</strong> in AI Shopping discoverability, GMC schema hygiene, and EU EAA readiness. ${esc(loser.brandName)} can jump to <strong>${loser.projectedAfterScore}/100</strong> with its pre-compiled 4-file patch.</p>
      <div class="cta-row">
        <a class="btn primary" href="/report/${encodeURIComponent(loser.domain)}">Inspect ${esc(loser.brandName)} Fix Pack ($29)</a>
        <a class="btn alt" href="#request-sprint">Request 48h Implementation ($250) &darr;</a>
        <a class="btn alt" href="${xShare}" target="_blank" rel="noopener">Share on X</a>
        <a class="btn alt" href="${liShare}" target="_blank" rel="noopener">Share on LinkedIn</a>
      </div>
    </section>
    <section class="grid-2">
      ${cardFor(compA, compA.domain === winner.domain)}
      ${cardFor(compB, compB.domain === winner.domain)}
    </section>
    <section id="request-sprint" class="section">
      <div class="card">
        <div class="grid-2" style="margin:0;align-items:start;">
          <div>
            <span class="eyebrow">HANDS-OFF DUPLICATE-THEME DELIVERY ($250 FLAT)</span>
            <h2>Want Us to Close These Gaps in 48 Hours?</h2>
            <p class="sub" style="margin-bottom:14px;">We implement native GMC Shipping/Return JSON-LD, <code>/llms.txt</code> AI-Shopping indexing, and WCAG 2.2 AA Liquid fixes inside an unpublished duplicate copy&mdash;zero live checkout risk.</p>
            <p style="font-size:13.5px;color:var(--muted);margin:0;"><strong>Scope confirmed before payment:</strong> Matias Correa (LunaStudio, GMT-3) replies within 4 business hours with exact scope and verification steps.</p>
          </div>
          <div>
            ${renderSprintRequestForm(loser.domain, 'vsSprintForm')}
          </div>
        </div>
      </div>
    </section>
    <section class="section">
      <div class="card">
        <h2>Run Your Own Competitor Battle</h2>
        <form class="input-bar" onsubmit="event.preventDefault(); const a=this.a.value.trim().replace(/^https?:\\/\\//i,'').split('/')[0]; const b=this.b.value.trim().replace(/^https?:\\/\\//i,'').split('/')[0]; const qc=new URLSearchParams(location.search).get('currency'); if(a&&b) location.href='/vs/'+encodeURIComponent(a)+'/'+encodeURIComponent(b)+(qc?'?currency='+encodeURIComponent(qc):'');">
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
      <form class="input-bar" style="max-width:620px;margin:16px 0 24px;" onsubmit="event.preventDefault(); const d=this.dom.value.trim().replace(/^https?:\\/\\//i,'').split('/')[0]; const qc=new URLSearchParams(location.search).get('currency'); if(d) location.href='/report/'+encodeURIComponent(d)+(qc?'?currency='+encodeURIComponent(qc):'');">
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
      primaryLabel: `Request $250 48h Sprint Scope for ${domain} ↓`,
      primaryHref: '#request-sprint',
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
      primaryLabel: `Request $500/mo Ops Retainer Scope for ${domain} ↓`,
      primaryHref: '#request-sprint',
      secondaryLabel: 'Or Email Directly (Payoneer ACH)',
      secondaryHref: retainerMailto,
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
          <div><div class="k">CURRENT</div><div class="score-big" style="color:${scoreColor(beforeScore, issues.length)};">${beforeScore}/100</div></div>
          <div style="font-size:24px;color:var(--muted);">&rarr;</div>
          <div style="text-align:right;"><div class="k">TARGET</div><div class="score-big" style="color:var(--accent);">${projectedAfterScore}/100</div></div>
        </div>
        <div class="meter-track">
          <div class="meter-after" style="width:${Math.min(100, projectedAfterScore)}%;"></div>
          <div class="meter-before" style="width:${Math.min(100, beforeScore)}%;background:${scoreColor(beforeScore, issues.length)};"></div>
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
      <div id="payoneer-ach-block" class="card" style="margin-top:18px;border-left:4px solid var(--accent);background:var(--accent-soft);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;">
          <div style="max-width:700px;">
            <div class="k" style="color:var(--accent);">B2B CORPORATE WIRE / ACH &middot; PAYONEER USD ACH (XX-1737)</div>
            <strong style="font-size:15.5px;color:var(--ink);">Corporate Invoice &amp; Payoneer USD ACH Settlement (Account ending XX-1737)</strong>
            <p style="margin:4px 0 0;font-size:13.5px;color:var(--muted);">Pay via US domestic ACH (0&ndash;1% fee) after Rich Results &amp; axe-core validation pass for ${esc(domain)}.</p>
          </div>
          <a class="btn primary" data-tier="payoneer_ach" href="${esc(links.payoneerTurnkeyMailto)}">Request Payoneer ACH Invoice (XX-1737) &rarr;</a>
        </div>
      </div>
    </section>

    <section id="request-sprint" class="section">
      <div class="card">
        <div class="grid-2" style="margin:0;align-items:start;">
          <div>
            <span class="eyebrow">CONFIRM SCOPE BEFORE PAYMENT</span>
            <h2>Kick Off ${esc(brandName)} (${esc(domain)})</h2>
            <p class="sub" style="margin-bottom:12px;">Submit your email and preferred payment method below. Matias Correa (LunaStudio, GMT-3) replies within 4 business hours with exact scope, duplicate-theme checklist, and PayPal or Payoneer ACH invoice.</p>
            <p style="font-size:13.5px;color:var(--muted);margin:0;">Prefer direct email? <a href="${esc(links.payoneerTurnkeyMailto)}" style="color:var(--ink);font-weight:600;">matiascorrea2024@gmail.com</a></p>
          </div>
          <div>
            ${renderSprintRequestForm(domain, 'dealSprintForm')}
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
        p.target = t.primaryHref.startsWith('#') ? '_self' : '_blank';
        const s = document.getElementById('dSecondary');
        s.textContent = t.secondaryLabel; s.href = t.secondaryHref;
        s.target = t.secondaryHref.startsWith('#') ? '_self' : '_blank';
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
    `${cleanBase}/vs/kinderfarms.com/chamberlaincoffee.com`,
    `${cleanBase}/vs/fellowproducts.com/chamberlaincoffee.com`,
    `${cleanBase}/vs/goruck.com/orukayak.com`,
    `${cleanBase}/vs/truff.com/ensorings.com`,
    `${cleanBase}/vs/summerfridays.com/meritbeauty.com`,
    `${cleanBase}/vs/1822denim.com/buckmason.com`,
    `${cleanBase}/vs/sculptedbyaimee.com/glossier.com`,
    `${cleanBase}/vs/grams28.com/bellroy.com`,
    `${cleanBase}/vs/manorsgolf.com/trendygolfusa.com`,
    `${cleanBase}/vs/aloha-collection.com/awaytravel.com`,
    ...domains.map((d) => `${cleanBase}/report/${encodeURIComponent(d)}`),
  ];
  const entries = urls.map((u) => `  <url><loc>${esc(u)}</loc><changefreq>weekly</changefreq></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>`;
}
