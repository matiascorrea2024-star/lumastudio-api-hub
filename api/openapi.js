export default function handler(req, res) {
  const host = req.headers.host || 'lumastudio-api-hub.vercel.app';
  const spec = {
    openapi: '3.0.3',
    info: {
      title: 'LumaStudio Web Audit, SEO/GEO, Shopify GMC/EAA, DNS & Tech Stack API',
      version: '1.0.0',
      description: 'Zero-browser, SSRF-safe REST API for Shopify Google Merchant Center schema, EU EAA / WCAG 2.2 accessibility, Mobile LCP, AI Search GEO (llms.txt & AI crawlers), DNS SPF/DMARC deliverability, 75+ tech stack detection, reversible PII redaction, and payment gateway fee math.',
    },
    servers: [{ url: `https://${host}` }],
    paths: {
      '/api/run': {
        get: {
          summary: 'Run any LumaStudio audit or utility via action query parameter',
          parameters: [
            {
              name: 'action',
              in: 'query',
              required: true,
              schema: {
                type: 'string',
                enum: ['health', 'full-audit', 'audit-shopify', 'audit-seo', 'audit-geo', 'audit-dns', 'detect-tech', 'calc-fees'],
              },
            },
            { name: 'url', in: 'query', required: false, schema: { type: 'string', example: 'https://shopify.com' } },
            { name: 'domain', in: 'query', required: false, schema: { type: 'string', example: 'shopify.com' } },
            { name: 'platform', in: 'query', required: false, schema: { type: 'string', example: 'stripe_us' } },
            { name: 'amount', in: 'query', required: false, schema: { type: 'number', example: 100 } },
          ],
          responses: { '200': { description: 'Structured JSON audit result' } },
        },
        post: {
          summary: 'Run POST actions (redact-pii, restore-pii, or JSON-body audits)',
          parameters: [
            {
              name: 'action',
              in: 'query',
              required: true,
              schema: { type: 'string', enum: ['redact-pii', 'restore-pii', 'full-audit', 'audit-shopify', 'audit-seo', 'audit-geo', 'audit-dns', 'detect-tech', 'calc-fees'] },
            },
          ],
          requestBody: {
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    url: { type: 'string' },
                    domain: { type: 'string' },
                    text: { type: 'string' },
                    platform: { type: 'string' },
                    amount: { type: 'number' },
                  },
                },
              },
            },
          },
          responses: { '200': { description: 'Structured JSON result' } },
        },
      },
    },
  };
  res.setHeader('Content-Type', 'application/json');
  return res.status(200).json(spec);
}
