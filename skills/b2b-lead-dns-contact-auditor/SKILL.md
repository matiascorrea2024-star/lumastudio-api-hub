---
name: b2b-lead-dns-contact-auditor
description: Enriches target B2B company domains with verified corporate role contacts, social profiles, live SPF/DMARC email deliverability checks, and technical SEO/GEO hooks while enforcing CAN-SPAM, UK PECR, and EU compliance guards.
---

# B2B Lead Contact, DNS & Technical Hook Auditor

Turn a list of target B2B domains into a verified, compliance-checked enrichment table with real technical diagnostics ready for personalized agency outreach or CRM import.

## Live API & Cloud Tools

- **Live DNS / SPF / DMARC Posture:** `curl -sS "https://lumastudio-api-hub.onrender.com/api/run?action=audit-dns&domain=example.com"`
- **Live Technical SEO / GEO Hook Check:** `curl -sS "https://lumastudio-api-hub.onrender.com/api/run?action=audit-seo&url=https://example.com"`
- **Bulk Contact & Social Extraction (Apify Cloud):** `lunastudio/website-contact-social-extractor` (`https://apify.com/lunastudio/website-contact-social-extractor`)
- **Bulk SEO & AI-Crawler Audit (Apify Cloud):** `lunastudio/og-robots-seo-bulk-auditor` (`https://apify.com/lunastudio/og-robots-seo-bulk-auditor`)

## Workflow

1. **Extract Corporate Role Contacts:** Pull public corporate role addresses (`hello@`, `info@`, `partnerships@`, `studio@`) and social links; discard personal webmail and noise strings (`noreply@`, `sentry.io`).
2. **Audit DNS & Technical Hooks:** Run `audit-dns` + `audit-seo` to attach verifiable technical observations (missing DMARC enforcement, missing `/llms.txt`, missing GMC schema) plus each prospect's live interactive report URL `https://lumastudio-api-hub.onrender.com/report/<domain>`.
3. **Enforce Regional Outreach Laws:** Include truthful sender identity, physical postal address, and clear opt-out for US CAN-SPAM; restrict UK outreach to corporate entities under PECR Reg. 22; exclude unsolicited cold email to Germany (`UWG § 7`).
