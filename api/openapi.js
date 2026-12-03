export default function handler(req, res) {
  const host = req.headers.host || 'lumastudio-api-hub.onrender.com';
  const proto = host.startsWith('localhost') || host.startsWith('127.') ? 'http' : 'https';
  const urlParam = { name: 'url', in: 'query', required: true, schema: { type: 'string', example: 'https://www.gymshark.com' } };
  const okResp = { '200': { description: 'Structured JSON audit result' } };
  const spec = {
    openapi: '3.0.3',
    info: {
      title: 'LumaStudio Web Audit, SEO/GEO, Shopify GMC/EAA, DNS & Tech Stack API',
      version: '1.1.0',
      description: 'Fast, zero-browser, SSRF-safe REST API for Shopify Google Merchant Center schema & EU EAA WCAG 2.2 compliance, SEO meta/OG/robots.txt, AI Search GEO (llms.txt & AI crawlers), DNS SPF/DMARC deliverability, 75+ tech stack detection, reversible PII redaction, and payment gateway fee math.',
    },
    servers: [{ url: `${proto}://${host}` }],
    paths: {
      '/api/full-audit': {
        get: {
          summary: 'Full Website Audit (Shopify GMC/EAA + GEO/llms.txt + DNS SPF/DMARC + Tech Stack)',
          description: 'Runs all 4 core audits concurrently and returns one unified JSON intelligence report.',
          parameters: [urlParam],
          responses: okResp,
        },
      },
      '/api/audit-shopify': {
        get: {
          summary: 'Shopify Store GMC Schema, EU EAA / WCAG 2.2 & Mobile LCP Audit',
          description: 'Audits MerchantReturnPolicy, OfferShippingDetails, Product JSON-LD, WCAG 2.2 accessibility tags, and mobile LCP bottlenecks.',
          parameters: [urlParam],
          responses: okResp,
        },
      },
      '/api/audit-seo': {
        get: {
          summary: 'SEO Meta, Open Graph, Canonical & robots.txt Auditor',
          description: 'Checks title/description lengths, canonicals, H1, OG/Twitter tags, noindex directives, and robots.txt crawl blocks.',
          parameters: [urlParam],
          responses: okResp,
        },
      },
      '/api/audit-geo': {
        get: {
          summary: 'AI Search GEO & llms.txt Readiness Auditor',
          description: 'Checks /llms.txt, /llms-full.txt, GPTBot/ClaudeBot/PerplexityBot crawl permissions in robots.txt, and structured data clarity.',
          parameters: [urlParam],
          responses: okResp,
        },
      },
      '/api/audit-dns': {
        get: {
          summary: 'DNS SPF, DMARC & MX Email Deliverability Auditor',
          description: 'Resolves real MX, SPF, and DMARC records and scores inbox deliverability & spoofing protection.',
          parameters: [{ name: 'domain', in: 'query', required: true, schema: { type: 'string', example: 'shopify.com' } }],
          responses: okResp,
        },
      },
      '/api/detect-tech': {
        get: {
          summary: 'Website Tech Stack Detector (75+ Frameworks, CMS, Analytics & Payment Tools)',
          description: 'Identifies CMS, ecommerce platforms, CDNs, analytics pixels, marketing automation, and JS frameworks without headless browsers.',
          parameters: [urlParam],
          responses: okResp,
        },
      },
      '/api/calc-fees': {
        get: {
          summary: 'Payment Gateway & Marketplace Fee Calculator (Stripe, PayPal, Shopify, Gumroad, Etsy)',
          description: 'Computes exact net payout or reverse gross price needed to hit a target margin.',
          parameters: [
            { name: 'platform', in: 'query', required: false, schema: { type: 'string', example: 'stripe_us' } },
            { name: 'amount', in: 'query', required: true, schema: { type: 'number', example: 100 } },
            { name: 'mode', in: 'query', required: false, schema: { type: 'string', example: 'forward' } },
          ],
          responses: okResp,
        },
      },
      '/api/redact-pii': {
        post: {
          summary: 'Reversible PII Redactor for LLM Prompts (Emails, Cards, Phones, SSNs, IPs, Keys)',
          description: 'Replaces sensitive PII with deterministic placeholders and returns a vault map for safe LLM processing.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['text'],
                  properties: {
                    text: { type: 'string', example: 'Contact alice@acme.com or +1-555-0199 regarding order #4421.' },
                  },
                },
              },
            },
          },
          responses: okResp,
        },
      },
    },
  };
  res.setHeader('Content-Type', 'application/json');
  return res.status(200).json(spec);
}
