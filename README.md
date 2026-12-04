# LumaStudio Web Audit, SEO/GEO, Shopify GMC/EAA & Tech Stack API

Production REST API (Node.js, zero headless browser bloat) serving **12** high-speed audit, B2B lead, e-commerce catalog, and LLM prep endpoints.

- **Live Base URL (Render):** `https://lumastudio-api-hub.onrender.com`
- **Health Check:** `GET https://lumastudio-api-hub.onrender.com/health`
- **OpenAPI 3.0.3 Spec:** `GET https://lumastudio-api-hub.onrender.com/api/openapi.json`
- **RapidAPI Marketplace:** `https://rapidapi.com/MatiasCorrea-QgkuqNijU/api/lumastudio-web-audit-seo-geo-api`

## Endpoints (12)
1. `GET /api/full-audit?url=https://example.com` — Combined SEO + AI Search GEO + Tech Stack + DNS audit
2. `GET /api/audit-shopify?url=https://store.example.com` — Shopify Google Merchant Center (GMC) & EU EAA / WCAG 2.2 compliance audit
3. `GET /api/audit-seo?url=https://example.com` — Meta tags, canonicals, JSON-LD, OpenGraph, robots.txt & sitemap check
4. `GET /api/audit-geo?url=https://example.com` — AI Search Readiness (`llms.txt`, GPTBot/ClaudeBot/PerplexityBot access, structured FAQ)
5. `GET /api/audit-dns?domain=example.com` — Live MX, SPF, DMARC & email deliverability scoring
6. `GET /api/detect-tech?url=https://example.com` — Detect 75+ frameworks, CDNs, analytics & e-commerce platforms
7. `GET /api/extract-contacts?url=https://example.com` — B2B public email, phone & social handle extractor (with `/contact` fallback)
8. `GET /api/url-to-markdown?url=https://example.com` — Clean HTML-to-Markdown converter with token estimate for LLMs & RAG
9. `GET /api/audit-headers?url=https://example.com` — HTTP Security Headers grader (`HSTS`, `CSP`, `X-Frame-Options`, `Referrer-Policy`)
10. `GET /api/extract-products?url=https://store.example.com` — Shopify `/products.json` & JSON-LD `Product` catalog extractor
11. `GET /api/calc-fees?platform=stripe_us&amount=100` — Gateway & marketplace fee calculator (Stripe, PayPal, Shopify, Gumroad, Etsy)
12. `POST /api/redact-pii` — Strip emails, SSNs, credit cards, API keys & phone numbers before LLM prompts

## Quick Start
```bash
npm start
# Server listens on 0.0.0.0:${PORT:-3000}
```

---

## Managed Remediation & White-Label Implementation

Every audit endpoint returns a structured `next_steps_fix` object with recommended production remediation paths. If your scan surfaces critical EU EAA / WCAG 2.2 AA gaps, Google Merchant Center JSON-LD mismatches, or checkout friction, LunaStudio provides fixed-scope turnkey code remediation within 24 to 48 hours:

1. **Direct Priority Sprint (24-48h SLA | Agency White-Label Available):** https://matiascorrea2024-star.github.io/lumastudio-seo-tools/shopify-shield.html
2. **Verified Fiverr Escrow Tiers ($45 / $125 / $295):** https://www.fiverr.com/matiascorreaxls/fix-shopify-wcag-and-eu-eaa-accessibility-bugs
