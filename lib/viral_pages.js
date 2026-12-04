function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function scoreColor(n) {
  if (n >= 80) return '#0b6e4f';
  if (n >= 55) return '#b45309';
  return '#b42318';
}

function scoreLabel(n) {
  if (n >= 80) return 'AI-READY';
  if (n >= 55) return 'AT RISK';
  return 'CRITICAL';
}

const SHARED_CSS = `
:root { --bg:#f5f4f0; --surface:#ffffff; --ink:#111315; --muted:#4a515b; --border:#dcd8ce; --accent:#0b6e4f; --warn:#b42318; --amber:#b45309; --dark:#111315; }
* { box-sizing:border-box; }
html, body { margin:0; background:var(--bg); color:var(--ink); font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,sans-serif; line-height:1.58; overflow-x:clip; max-width:100%; }
.wrap { max-width:1120px; margin:0 auto; padding:0 20px; }
header { border-bottom:1px solid var(--border); background:rgba(245,244,240,0.95); padding:14px 0; position:sticky; top:0; z-index:20; backdrop-filter:blur(8px); }
.nav { display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; }
.brand { font-weight:700; font-size:16px; text-decoration:none; color:var(--ink); display:flex; align-items:center; gap:9px; letter-spacing:-0.02em; }
.pill { font-family:'JetBrains Mono',monospace; font-size:11px; padding:3px 9px; border-radius:999px; background:#e6f4ee; color:var(--accent); border:1px solid rgba(11,110,79,0.22); }
.btn { display:inline-flex; align-items:center; justify-content:center; min-height:44px; padding:10px 17px; border-radius:8px; font-weight:600; font-size:14px; text-decoration:none; border:1px solid var(--ink); background:var(--ink); color:#fff; cursor:pointer; }
.btn.primary { background:var(--accent); border-color:var(--accent); color:#fff; }
.btn.alt { background:#fff; color:var(--ink); border-color:#bfb9ac; }
.btn.warn { background:var(--warn); border-color:var(--warn); color:#fff; }
.cta-row { display:flex; gap:10px; flex-wrap:wrap; align-items:center; }
.eyebrow { font-family:'JetBrains Mono',monospace; font-size:11.5px; letter-spacing:0.06em; text-transform:uppercase; color:var(--warn); font-weight:600; }
h1 { font-family:'Instrument Serif',Georgia,serif; font-weight:400; font-size:clamp(34px,4.8vw,54px); line-height:1.05; margin:10px 0 12px; }
h2 { font-family:'Instrument Serif',Georgia,serif; font-weight:400; font-size:clamp(26px,3.4vw,36px); line-height:1.1; margin:0 0 10px; }
.sub { font-size:16px; color:var(--muted); margin:0 0 18px; max-width:780px; }
.grid-4 { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin:20px 0 28px; }
.grid-3 { display:grid; grid-template-columns:repeat(3,1fr); gap:16px; margin:22px 0 34px; }
.grid-2 { display:grid; grid-template-columns:repeat(2,1fr); gap:18px; margin:22px 0 34px; }
.card { background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:20px; }
.card.featured { border:2px solid var(--ink); }
.k { font-family:'JetBrains Mono',monospace; font-size:11px; text-transform:uppercase; letter-spacing:0.05em; color:var(--muted); }
.score-big { font-family:'Instrument Serif',Georgia,serif; font-size:48px; line-height:1; margin:6px 0 4px; }
.code-wrap { position:relative; background:#0d1117; color:#e6edf3; border-radius:10px; padding:16px; font-family:'JetBrains Mono',monospace; font-size:12px; overflow:hidden; margin-top:10px; }
.code-wrap pre { margin:0; white-space:pre-wrap; word-break:break-word; }
.blur-gate { margin-top:8px; padding:18px; border-radius:8px; background:linear-gradient(180deg, rgba(13,17,23,0.45), rgba(13,17,23,0.96)); border:1px dashed rgba(110,231,183,0.45); text-align:center; }
.blur-lines { filter:blur(4px); user-select:none; opacity:0.55; font-size:11px; color:#94a3b8; margin-bottom:12px; pointer-events:none; }
.panel-dark { background:var(--dark); color:#f5f4f0; border-radius:14px; padding:26px; margin:24px 0 34px; }
.panel-dark p, .panel-dark li { color:#d2d6dc; font-size:14px; }
.input-bar { display:flex; gap:10px; flex-wrap:wrap; margin-top:12px; }
.input-bar input { flex:1; min-width:210px; padding:11px 14px; border-radius:8px; border:1px solid var(--border); font-size:15px; background:#fff; color:var(--ink); }
.issue-list { margin:10px 0 0; padding-left:18px; display:grid; gap:7px; font-size:14px; }
footer { border-top:1px solid var(--border); padding:24px 0 44px; margin-top:34px; font-size:13px; color:var(--muted); display:flex; justify-content:space-between; flex-wrap:wrap; gap:12px; }
@media (max-width:900px) { .grid-4, .grid-3, .grid-2 { grid-template-columns:1fr; } }
`;

function pageShell({ title, description, canonical, ogTitle, ogDescription, bodyHtml }) {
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
  <header>
    <div class="wrap nav">
      <a class="brand" href="/">StoreDoctor AI <span class="pill">BY LUNASTUDIO · v2.0</span></a>
      <div class="cta-row">
        <a class="btn alt" href="/directory">Live Store Index</a>
        <a class="btn alt" href="/vs/orbitkey.com/bellroy.com">Competitor Battle</a>
        <a class="btn primary" href="https://matiascorrea2024-star.github.io/lumastudio-seo-tools/shopify-shield.html" target="_blank" rel="noopener">Turnkey Sprint ($290–$350)</a>
      </div>
    </div>
  </header>
  <main class="wrap">${bodyHtml}</main>
  <footer class="wrap">
    <div>&copy; 2026 StoreDoctor AI · LunaStudio Systems · Matias Correa · San Lorenzo, Santa Fe 2200, Argentina</div>
    <div><a href="/directory" style="color:var(--ink)">Directory</a> &middot; <a href="/sitemap.xml" style="color:var(--ink)">Sitemap</a> &middot; <a href="/api/openapi.json" style="color:var(--ink)">OpenAPI 3.0</a></div>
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
  <rect width="${totalW}" height="28" rx="6" fill="#111315"/>
  <rect x="${Math.round(leftW)}" width="${Math.round(rightW)}" height="28" rx="6" fill="${color}"/>
  <rect x="${Math.round(leftW)}" width="8" height="28" fill="${color}"/>
  <g fill="#ffffff" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11" font-weight="600">
    <text x="12" y="18">${leftText}</text>
    <text x="${Math.round(leftW) + 12}" y="18">${esc(rightText)}</text>
  </g>
</svg>`;
}

export function renderReportHtml(compiled, links, queryState = {}, baseUrl = 'https://lumastudio-api-hub.onrender.com') {
  const { domain, brandName, beforeScore, projectedAfterScore, subscores, issues, previewFiles, totalCompiledLines, sampleProductTitles, hasOverlayRisk, techStack } = compiled;
  const canonical = `${baseUrl}/report/${encodeURIComponent(domain)}`;
  const badgeUrl = `${baseUrl}/badge/${encodeURIComponent(domain)}.svg`;
  const embedSnippet = `<a href="${canonical}" target="_blank" rel="noopener"><img src="${badgeUrl}" alt="${brandName} AI-Shopping and WCAG Score" height="28" /></a>`;
  const shareText = encodeURIComponent(`${brandName} (${domain}) scored ${beforeScore}/100 on ChatGPT Shopping (GEO) & EU EAA readiness — live compiled fix preview:`);
  const xShare = `https://twitter.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(canonical)}`;
  const liShare = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonical)}`;

  const paidBanner = queryState.paid
    ? `<div id="ipnStatusBox" class="card" style="border:2px solid var(--accent);background:#e6f4ee;margin-top:18px;">
        <strong>Thank you for your payment — Transaction Completed</strong>
        <p style="margin:6px 0 0;font-size:14px;">Your transaction has been completed, and a receipt for your purchase has been emailed to you. Log into your PayPal account to view transaction details. Verifying live cryptographic IPN confirmation for <code>${esc(domain)}</code> (Order Ref: <code>${esc(queryState.nonce || '')}</code>) so your custom 4-file code bundle unlocks automatically below within seconds. If PayPal holds an eCheck as pending, email <strong>matiascorrea2024@gmail.com</strong> with your receipt ID for immediate release.</p>
        <div id="downloadArea" style="margin-top:10px;"></div>
      </div>`
    : '';

  const overlayAlert = hasOverlayRisk
    ? `<div class="card" style="border-left:4px solid var(--warn);background:#fef2f2;margin-bottom:18px;">
        <strong style="color:var(--warn);">High-Risk Accessibility Overlay Detected</strong>
        <p style="margin:6px 0 0;font-size:14px;">Third-party accessibility overlay widgets do not modify underlying Shopify Liquid semantics and were targeted by the FTC $1M ruling. StoreDoctor compiles native Liquid &amp; ARIA code fixes with zero overlay bloat.</p>
      </div>`
    : '';

  const previewsHtml = (previewFiles || []).slice(0, 3).map((pf) => `
    <div class="card" style="margin-bottom:16px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <strong><code>${esc(pf.filename)}</code></strong>
        <span class="pill">${pf.visibleLines} lines shown · ${pf.lockedLines} tailored lines locked</span>
      </div>
      <div class="code-wrap">
        <pre>${esc(pf.previewText)}</pre>
        ${pf.lockedLines > 0 ? `
          <div class="blur-gate">
            <div class="blur-lines">  "shippingDetails": { "@type": "OfferShippingDetails", "deliveryTime": { ... } },\n  "hasMerchantReturnPolicy": { "@type": "MerchantReturnPolicy", "merchantReturnDays": 30 },\n  // + ${pf.lockedLines} more lines compiled specifically for ${esc(domain)}</div>
            <a class="btn primary" href="${esc(links.unlock29Url)}" target="_blank" rel="noopener">Unlock All 4 Custom Files for ${esc(domain)} — $29 Instant PayPal / Card</a>
          </div>
        ` : ''}
      </div>
    </div>
  `).join('');

  const bodyHtml = `
    <section style="padding:36px 0 12px;">
      <span class="eyebrow">Live Pre-Compiled Store Remediation · ${esc(domain)}</span>
      <h1>${esc(brandName)}: ${beforeScore}/100 AI-Shopping &amp; EU EAA Readiness</h1>
      <p class="sub">Our compiler just analyzed <strong>${esc(domain)}</strong> live${sampleProductTitles.length ? ` (including products such as <em>${esc(sampleProductTitles.slice(0, 2).join(', '))}</em>)` : ''} and generated <strong>${totalCompiledLines} lines of custom drop-in code across 4 files</strong> projected to lift technical readiness from <strong>${beforeScore}/100 to ${projectedAfterScore}/100</strong>.</p>
      <div class="cta-row">
        <a class="btn primary" href="${esc(links.unlock29Url)}" target="_blank" rel="noopener">Instant Unlock 4 Custom Files ($29 Card / PayPal)</a>
        <a class="btn" href="${esc(links.subStore39Url)}" target="_blank" rel="noopener">Weekly Auto-Watchdog ($39/mo)</a>
        <a class="btn alt" href="${esc(links.payoneerTurnkeyMailto)}">Done-For-You Install ($350 / $290 Agency · Payoneer ACH)</a>
      </div>
      <p style="margin:10px 0 0;font-size:12.5px;color:var(--muted);">No PayPal account required &mdash; pay by credit/debit card or PayPal. Instant cryptographic download unlocks automatically on return. Duplicate-theme safe (zero edits to live checkout).</p>
      <form class="input-bar" style="max-width:620px;margin-top:14px;" onsubmit="event.preventDefault(); const d=this.dom.value.trim().replace(/^https?:\\/\\//i,'').split('/')[0]; if(d) location.href='/report/'+encodeURIComponent(d);">
        <input name="dom" type="text" placeholder="Test any client Shopify store (e.g. clientstore.co.uk)" required />
        <button class="btn alt" type="submit">Compile Live Report (4s) &rarr;</button>
      </form>
      ${paidBanner}
    </section>

    ${overlayAlert}

    <section class="grid-4">
      <div class="card"><div class="k">Composite Score</div><div class="score-big" style="color:${scoreColor(beforeScore)}">${beforeScore}/100</div><div class="k">Projected After Fix: ${projectedAfterScore}/100</div></div>
      <div class="card"><div class="k">GMC &amp; EAA Code</div><div class="score-big" style="color:${scoreColor(subscores.shopifyGmcEaa)}">${subscores.shopifyGmcEaa}/100</div><div class="k">${compiled.isShopify ? 'Shopify Storefront' : 'Web Storefront'}</div></div>
      <div class="card"><div class="k">ChatGPT Shopping (GEO)</div><div class="score-big" style="color:${scoreColor(subscores.aiSearchGeo)}">${subscores.aiSearchGeo}/100</div><div class="k">${compiled.hasLlmsTxt ? '/llms.txt present' : '/llms.txt missing'}</div></div>
      <div class="card"><div class="k">DNS &amp; Email Trust</div><div class="score-big" style="color:${scoreColor(subscores.dnsTrust)}">${subscores.dnsTrust}/100</div><div class="k">${techStack.slice(0, 2).join(', ') || 'Direct HTTPS'}</div></div>
    </section>

    <section class="card" style="margin-bottom:24px;">
      <div class="k">Live Technical Blockers Found on ${esc(domain)} (${issues.length})</div>
      <ul class="issue-list">${(issues.length ? issues : ['No critical static issues detected; ready for verified badge & continuous monitoring.']).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
    </section>

    <section>
      <h2>Live Preview: Code Already Compiled for ${esc(brandName)}</h2>
      <p class="sub">Unlike generic PDFs or templates, these 4 files are compiled dynamically from <strong>${esc(domain)}</strong>'s real storefront, catalog, and detected gaps. Unlock instantly via PayPal / credit card with zero account signup.</p>
      ${previewsHtml}
    </section>

    <section class="grid-3">
      <article class="card featured">
        <div class="k">1-CLICK SELF-SERVE SOFTWARE</div>
        <h2 style="margin-top:6px;">Custom Fix Bundle</h2>
        <div class="score-big">$29 <span style="font-family:'Plus Jakarta Sans',sans-serif;font-size:13px;color:var(--muted);">one-time · instant download</span></div>
        <ul class="issue-list">
          <li>Custom <code>llms.txt</code> built from ${esc(domain)}'s real catalog</li>
          <li>Native GMC + GEO <code>Product</code> JSON-LD Liquid snippet</li>
          <li>Native EU EAA / WCAG 2.2 AA Liquid code shield</li>
          <li>3-minute duplicate-theme install guide</li>
        </ul>
        <div style="margin-top:16px;"><a class="btn primary" style="width:100%;" href="${esc(links.unlock29Url)}" target="_blank" rel="noopener">Unlock Now ($29 PayPal / Card)</a></div>
      </article>

      <article class="card">
        <div class="k">RECURRING PROTECTION (MRR)</div>
        <h2 style="margin-top:6px;">Store Watchdog</h2>
        <div class="score-big">$39 <span style="font-family:'Plus Jakarta Sans',sans-serif;font-size:13px;color:var(--muted);">/month · cancel anytime</span></div>
        <ul class="issue-list">
          <li>Includes immediate full 4-file Fix Pack unlock</li>
          <li>Automated weekly regression scans after app/theme updates</li>
          <li>Instant re-compiled patches when new bugs surface</li>
          <li>Priority email alerts to your dev team</li>
        </ul>
        <div style="margin-top:16px;"><a class="btn" style="width:100%;" href="${esc(links.subStore39Url)}" target="_blank" rel="noopener">Start $39/mo PayPal Subscription</a></div>
      </article>

      <article class="card">
        <div class="k">AGENCIES &amp; TURNKEY INSTALL</div>
        <h2 style="margin-top:6px;">Agency Unlimited</h2>
        <div class="score-big">$199 <span style="font-family:'Plus Jakarta Sans',sans-serif;font-size:13px;color:var(--muted);">/month · 25 stores + API</span></div>
        <ul class="issue-list">
          <li>Unlimited white-label client report links &amp; compiled packs</li>
          <li>Direct REST API &amp; Apify bulk integration</li>
          <li>Or book 24–48h Done-For-You install ($350 direct / $290 wholesale via <strong>Payoneer USD ACH</strong>)</li>
        </ul>
        <div style="margin-top:16px;display:grid;gap:8px;">
          <a class="btn" style="width:100%;" href="${esc(links.subAgency199Url)}" target="_blank" rel="noopener">Start $199/mo Agency Plan</a>
          <a class="btn alt" style="width:100%;" href="${esc(links.payoneerTurnkeyMailto)}">Request Payoneer ACH Invoice ($290/$350)</a>
        </div>
      </article>
    </section>

    <section class="panel-dark">
      <div class="grid-2" style="margin:0;align-items:center;">
        <div>
          <span class="eyebrow" style="color:#6ee7b7;">Viral Battle &amp; Verified Footer Badge</span>
          <h2 style="color:#fff;margin-top:6px;">Compare ${esc(brandName)} vs. Any Competitor</h2>
          <p>See head-to-head which store ChatGPT Shopping &amp; Google Merchant Center prefer right now, or embed your live verification badge in your footer:</p>
          <form class="input-bar" onsubmit="event.preventDefault(); const c=this.comp.value.trim().replace(/^https?:\\/\\//i,'').split('/')[0]; if(c) location.href='/vs/${encodeURIComponent(domain)}/'+encodeURIComponent(c);">
            <input name="comp" type="text" placeholder="competitor.com (e.g. bellroy.com)" required />
            <button class="btn primary" type="submit">Run Head-to-Head Battle</button>
          </form>
          <div class="cta-row" style="margin-top:14px;">
            <a class="btn alt" href="${xShare}" target="_blank" rel="noopener">Share Score on X</a>
            <a class="btn alt" href="${liShare}" target="_blank" rel="noopener">Share on LinkedIn</a>
          </div>
        </div>
        <div>
          <div style="margin-bottom:10px;"><img src="${esc(badgeUrl)}" alt="Live verification badge" height="28" /></div>
          <div class="k" style="color:#94a3b8;margin-bottom:6px;">EMBED LIVE BADGE IN FOOTER OR README:</div>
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

export function renderBattleHtml(compA, compB, baseUrl = 'https://lumastudio-api-hub.onrender.com') {
  const winner = compA.beforeScore >= compB.beforeScore ? compA : compB;
  const loser = winner.domain === compA.domain ? compB : compA;
  const diff = Math.abs(compA.beforeScore - compB.beforeScore);
  const canonical = `${baseUrl}/vs/${encodeURIComponent(compA.domain)}/${encodeURIComponent(compB.domain)}`;
  const shareText = encodeURIComponent(`ChatGPT Shopping & EU EAA Store Battle: ${compA.brandName} (${compA.beforeScore}/100) vs ${compB.brandName} (${compB.beforeScore}/100) — Winner: ${winner.brandName} (+${diff} pts)`);
  const xShare = `https://twitter.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(canonical)}`;
  const liShare = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(canonical)}`;

  const cardFor = (c, isWin) => `
    <article class="card ${isWin ? 'featured' : ''}">
      <span class="pill" style="background:${isWin ? '#e6f4ee' : '#fef2f2'};color:${isWin ? 'var(--accent)' : 'var(--warn)'};">${isWin ? 'LEADING IN AI-SHOPPING & EAA' : 'BEHIND BY ' + diff + ' PTS'}</span>
      <h2 style="margin-top:8px;">${esc(c.brandName)} <small style="font-family:'JetBrains Mono',monospace;font-size:13px;color:var(--muted);">(${esc(c.domain)})</small></h2>
      <div class="score-big" style="color:${scoreColor(c.beforeScore)}">${c.beforeScore}/100</div>
      <div class="k">GMC/EAA: ${c.subscores.shopifyGmcEaa} · AI-GEO: ${c.subscores.aiSearchGeo} · DNS: ${c.subscores.dnsTrust}</div>
      <ul class="issue-list">${c.issues.slice(0, 5).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      <div style="margin-top:16px;"><a class="btn ${isWin ? 'alt' : 'primary'}" style="width:100%;" href="/report/${encodeURIComponent(c.domain)}">View Compiled Fix Pack for ${esc(c.brandName)} ($29 Unlock) &rarr;</a></div>
    </article>
  `;

  const bodyHtml = `
    <section style="padding:36px 0 12px;">
      <span class="eyebrow">Live ChatGPT Shopping &amp; EU EAA Competitor Battle</span>
      <h1>${esc(compA.brandName)} (${compA.beforeScore}/100) vs. ${esc(compB.brandName)} (${compB.beforeScore}/100)</h1>
      <p class="sub"><strong>${esc(winner.brandName)}</strong> currently leads by <strong>${diff} points</strong> in AI Shopping discoverability, Google Merchant Center schema hygiene, and EU EAA code compliance. ${esc(loser.brandName)} can jump to <strong>${loser.projectedAfterScore}/100</strong> with its pre-compiled 4-file patch.</p>
      <div class="cta-row">
        <a class="btn primary" href="/report/${encodeURIComponent(loser.domain)}">Fix ${esc(loser.brandName)} in 3 Min ($29 Instant Pack)</a>
        <a class="btn alt" href="${xShare}" target="_blank" rel="noopener">Share Battle on X</a>
        <a class="btn alt" href="${liShare}" target="_blank" rel="noopener">Share on LinkedIn</a>
      </div>
    </section>
    <section class="grid-2">
      ${cardFor(compA, compA.domain === winner.domain)}
      ${cardFor(compB, compB.domain === winner.domain)}
    </section>
    <section class="card">
      <h2>Run Your Own Competitor Battle</h2>
      <form class="input-bar" onsubmit="event.preventDefault(); const a=this.a.value.trim().replace(/^https?:\\/\\//i,'').split('/')[0]; const b=this.b.value.trim().replace(/^https?:\\/\\//i,'').split('/')[0]; if(a&&b) location.href='/vs/'+encodeURIComponent(a)+'/'+encodeURIComponent(b);">
        <input name="a" type="text" placeholder="yourstore.com" required />
        <input name="b" type="text" placeholder="competitor.com" required />
        <button class="btn primary" type="submit">Battle Live Now</button>
      </form>
    </section>
  `;

  return pageShell({
    title: `${compA.brandName} vs ${compB.brandName} — ChatGPT Shopping & EAA Battle | StoreDoctor AI`,
    description: `Live side-by-side comparison of ${compA.domain} (${compA.beforeScore}/100) vs ${compB.domain} (${compB.beforeScore}/100) on AI Search GEO, GMC schema, and EU EAA compliance.`,
    canonical,
    bodyHtml,
  });
}

export function renderDirectoryHtml(domains, baseUrl = 'https://lumastudio-api-hub.onrender.com') {
  const rows = domains.map((d) => `
    <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:14px 18px;">
      <div>
        <strong>${esc(d)}</strong>
        <div class="k">Live AI-Shopping GEO, GMC Schema &amp; EU EAA Pre-Compiled Report</div>
      </div>
      <div class="cta-row">
        <a class="btn alt" href="/report/${encodeURIComponent(d)}">Open Report &amp; Code Preview</a>
        <a class="btn alt" href="/vs/${encodeURIComponent(d)}/bellroy.com">Compare</a>
      </div>
    </div>
  `).join('');

  const bodyHtml = `
    <section style="padding:36px 0 12px;">
      <span class="eyebrow">Public E-Commerce AI-Search &amp; EU EAA Directory</span>
      <h1>Live Audited Stores (${domains.length})</h1>
      <p class="sub">Click any brand below to inspect its real-time ChatGPT Shopping (GEO), Google Merchant Center JSON-LD, and EU EAA readiness score plus auto-compiled Liquid patches, or audit your own store below.</p>
      <form class="input-bar" style="max-width:620px;margin:14px 0 22px;" onsubmit="event.preventDefault(); const d=this.dom.value.trim().replace(/^https?:\\/\\//i,'').split('/')[0]; if(d) location.href='/report/'+encodeURIComponent(d);">
        <input name="dom" type="text" placeholder="Enter any Shopify store (e.g. yourstore.com)" required />
        <button class="btn primary" type="submit">Compile Live Report (4s) &rarr;</button>
      </form>
    </section>
    <section style="display:grid;gap:10px;">${rows}</section>
  `;

  return pageShell({
    title: `Live Shopify AI-Search & EU EAA Directory (${domains.length} Brands) | StoreDoctor AI`,
    description: 'Browse live ChatGPT Shopping (GEO), Google Merchant Center schema, and EU EAA accessibility scores across global DTC brands.',
    canonical: `${baseUrl}/directory`,
    bodyHtml,
  });
}

export function renderSitemapXml(domains, baseUrl = 'https://lumastudio-api-hub.onrender.com') {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const urls = [
    `${cleanBase}/`,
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
