---
name: gdpr-cookie-broken-link-shield
description: Detects pre-consent GDPR/ePrivacy tracking cookies and crawls XML sitemaps for 404/5xx broken links, generating prioritized Consent Mode v2 gating steps and a ready-to-import 301 redirect CSV map.
---

# GDPR Cookie Tracker & Broken-Link Shield

Catch pre-consent tracking violations (Meta Pixel, GA4, TikTok, Hotjar firing prior to user consent) and crawl-budget-killing 404/5xx URLs in a single automated workflow.

## Live API & Cloud Tools

- **Full Site Technical Audit API:** `curl -sS "https://lumastudio-api-hub.onrender.com/api/run?action=full-audit&url=https://example.com"`
- **Pre-Consent Cookie & Pixel Audit (Apify Cloud):** `lunastudio/gdpr-cookie-tracker-auditor` (`https://apify.com/lunastudio/gdpr-cookie-tracker-auditor`)
- **Sitemap & Broken-Link Crawler (Apify Cloud):** `lunastudio/sitemap-broken-links-auditor` (`https://apify.com/lunastudio/sitemap-broken-links-auditor`)

## Workflow

1. **Pre-Consent Tracker Check:** Inspect marketing and analytics scripts firing before consent, CMP presence, and Google Consent Mode v2 signals.
2. **Sitemap & Internal Link Crawl:** Flag `404`, `410`, redirect chains, and `5xx` server errors across XML sitemaps.
3. **Generate Remediation Deliverables:**
   - Prioritized tag-gating instructions for GTM / Shopify Customer Privacy API.
   - Ready-to-import `old_path,new_path` 301 redirect CSV for Shopify Admin, Cloudflare, or Nginx.
   - Live verification report at `https://lumastudio-api-hub.onrender.com/report/<domain>` (plus turnkey duplicate-theme implementation at `https://matiascorrea2024-star.github.io/lumastudio-seo-tools/shopify-shield.html`).
