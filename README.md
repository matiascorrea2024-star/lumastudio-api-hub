# LumaStudio Web Audit, SEO/GEO, Shopify GMC/EAA & Tech Stack API

Production REST API (Node.js, zero headless browser bloat) serving 8 high-speed audit and compliance endpoints.

- **Live Base URL (Render):** `https://lumastudio-api-hub.onrender.com`
- **Health Check:** `GET https://lumastudio-api-hub.onrender.com/health`
- **OpenAPI 3.0.3 Spec:** `GET https://lumastudio-api-hub.onrender.com/api/openapi.json`
- **RapidAPI Marketplace:** `https://rapidapi.com/MatiasCorrea-QgkuqNijU/api/lumastudio-web-audit-seo-geo-api`

## Endpoints
1. `GET /api/full-audit?url=https://example.com` — Combined SEO + AI Search GEO + Tech Stack + Security headers audit
2. `GET /api/audit-shopify?url=https://store.example.com` — Shopify Google Merchant Center (GMC) & EU EAA / WCAG 2.2 compliance audit
3. `GET /api/audit-seo?url=https://example.com` — Meta tags, canonicals, JSON-LD, OpenGraph, robots.txt & sitemap check
4. `GET /api/audit-geo?url=https://example.com` — AI Search Readiness (`llms.txt`, GPTBot/ClaudeBot/PerplexityBot access, structured FAQ)
5. `GET /api/audit-dns?domain=example.com` — Live MX, SPF, DMARC & email deliverability scoring
6. `GET /api/detect-tech?url=https://example.com` — Detect 50+ frameworks, CDNs, analytics & e-commerce platforms
7. `GET /api/calc-fees?platform=stripe_us&amount=100` — Gateway & marketplace fee calculator (Stripe, PayPal, Shopify, Gumroad, Etsy)
8. `POST /api/redact-pii` — Strip emails, SSNs, credit cards, API keys & phone numbers before LLM prompts

## Quick Start
```bash
npm start
# Server listens on 0.0.0.0:${PORT:-3000}
```
