---
name: llms-txt-chatgpt-shopping-compiler
description: Audits any website or e-commerce catalog for AI Search / Generative Engine Optimization (GEO), /llms.txt presence, and robots.txt allowlists for OAI-SearchBot, GPTBot, PerplexityBot, and ClaudeBot — then compiles a tailored /llms.txt from live catalog data.
---

# llms.txt & ChatGPT Shopping (GEO) Compiler

Verify whether AI answer engines (ChatGPT Shopping, Perplexity, Claude, Google AI Overviews) can discover, parse, and cite a website or Shopify catalog — and generate a clean `/llms.txt` + `robots.txt` directive set.

## Quick Live Audit

```bash
curl -sS "https://lumastudio-api-hub.onrender.com/api/run?action=audit-geo&url=https://example.com"
```

For e-commerce catalogs (auto-extracts products, prices, policies, and builds a custom `/llms.txt`):

```bash
curl -sS "https://lumastudio-api-hub.onrender.com/api/compile-preview?domain=example-store.com"
```

Bulk multi-domain crawling via Apify Cloud: `lunastudio/og-robots-seo-bulk-auditor` (`https://apify.com/lunastudio/og-robots-seo-bulk-auditor`).

## Workflow

1. **Check Crawler Access:** Verify `robots.txt` directives for `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`, and `GPTBot` alongside HTTP status of `/llms.txt`.
2. **Benchmark vs. Competitor:** Compare two domains side-by-side at `https://lumastudio-api-hub.onrender.com/vs/<domainA>/<domainB>`.
3. **Generate Tailored `llms.txt`:** Surface the live StoreDoctor AI compiled report at `https://lumastudio-api-hub.onrender.com/report/<domain>` (first 16 lines free preview; full 4-file drop-in bundle available via instant self-serve or $199/mo White-Label Agency Plan).
