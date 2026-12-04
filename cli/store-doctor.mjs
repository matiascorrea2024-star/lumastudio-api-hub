#!/usr/bin/env node
/**
 * StoreDoctor AI CLI (Zero dependencies, Node.js 20+)
 * Usage:
 *   node cli/store-doctor.mjs orbitkey.com
 *   node cli/store-doctor.mjs --vs orbitkey.com bellroy.com
 */
const BASE = (process.env.STOREDOCTOR_API_BASE || 'https://lumastudio-api-hub.onrender.com').replace(/\/+$/, '');

function clean(raw) {
  return String(raw || '').trim().replace(/^https?:\/\//i, '').split('/')[0];
}

async function fetchPreview(domain) {
  const r = await fetch(`${BASE}/api/compile-preview?domain=${encodeURIComponent(domain)}`);
  const d = await r.json();
  if (!d.ok) throw new Error(d.error || `Audit failed for ${domain}`);
  return d;
}

function colorScore(s) {
  if (s >= 80) return `\x1b[32m${s}/100\x1b[0m`;
  if (s >= 55) return `\x1b[33m${s}/100\x1b[0m`;
  return `\x1b[31m${s}/100\x1b[0m`;
}

async function main() {
  const args = process.argv.slice(2);
  if (!args.length || args.includes('-h') || args.includes('--help')) {
    console.log('StoreDoctor AI CLI — ChatGPT Shopping (GEO), GMC Schema & EU EAA Auditor');
    console.log('Usage:');
    console.log('  node cli/store-doctor.mjs <domain>');
    console.log('  node cli/store-doctor.mjs --vs <domainA> <domainB>');
    process.exit(0);
  }

  if (args[0] === '--vs' && args[1] && args[2]) {
    const a = clean(args[1]);
    const b = clean(args[2]);
    const [rA, rB] = await Promise.all([fetchPreview(a), fetchPreview(b)]);
    console.log(`\n=== STOREDOCTOR BATTLE: ${rA.brandName} vs ${rB.brandName} ===`);
    console.log(`  ${rA.domain.padEnd(28)} Score: ${colorScore(rA.beforeScore)} (GMC/EAA ${rA.subscores.shopifyGmcEaa} | GEO ${rA.subscores.aiSearchGeo} | DNS ${rA.subscores.dnsTrust})`);
    console.log(`  ${rB.domain.padEnd(28)} Score: ${colorScore(rB.beforeScore)} (GMC/EAA ${rB.subscores.shopifyGmcEaa} | GEO ${rB.subscores.aiSearchGeo} | DNS ${rB.subscores.dnsTrust})`);
    console.log(`\nLive Battle Card: ${BASE}/vs/${encodeURIComponent(rA.domain)}/${encodeURIComponent(rB.domain)}\n`);
    return;
  }

  const domain = clean(args[0]);
  const d = await fetchPreview(domain);
  console.log(`\n=== STOREDOCTOR AI REPORT: ${d.brandName} (${d.domain}) ===`);
  console.log(`  Composite Score : ${colorScore(d.beforeScore)}  ->  Projected After Fix: \x1b[32m${d.projectedAfterScore}/100\x1b[0m`);
  console.log(`  GMC/EAA: ${d.subscores.shopifyGmcEaa}/100 | AI-GEO: ${d.subscores.aiSearchGeo}/100 | DNS: ${d.subscores.dnsTrust}/100 | /llms.txt: ${d.hasLlmsTxt ? 'YES' : 'MISSING'}`);
  console.log(`  Compiled Files  : ${d.previewFiles.length} custom files (${d.totalCompiledLines} tailored lines)`);
  console.log('\nTop Live Issues:');
  for (const iss of d.issues.slice(0, 6)) console.log(`  - ${iss}`);
  console.log(`\nLive Preview & Instant $29 Unlock : ${d.reportUrl}`);
  console.log(`Live Embeddable SVG Badge         : ${d.badgeUrl}\n`);
}

main().catch((err) => {
  console.error('StoreDoctor CLI Error:', err.message);
  process.exit(1);
});
