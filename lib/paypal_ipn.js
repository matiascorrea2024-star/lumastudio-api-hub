import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { normalizeDomainOnly } from './tools.js';

export const PAYPAL_BUSINESS = 'matiascorrea2024@gmail.com';
const DEFAULT_UNLOCK_STORE_PATH = '/tmp/lunastudio_ipn_unlocks.json';
const DEFAULT_VERIFY_URL = 'https://ipnpb.paypal.com/cgi-bin/webscr';
let overrideStorePath = null;

export function getUnlockStorePath() {
  return overrideStorePath || process.env.UNLOCK_STORE_PATH || DEFAULT_UNLOCK_STORE_PATH;
}

export const CURRENCY_FX_TO_USD = {
  USD: 1.0,
  EUR: 1.08,
  GBP: 1.27,
  CAD: 0.72,
  AUD: 0.65,
  MXN: 0.05,
  CHF: 1.13,
  SEK: 0.093,
  DKK: 0.145,
  PLN: 0.25,
};

export function toUsdEquivalent(amount, currency = 'USD') {
  const code = String(currency || 'USD').trim().toUpperCase();
  if (!Object.prototype.hasOwnProperty.call(CURRENCY_FX_TO_USD, code)) return NaN;
  const fx = CURRENCY_FX_TO_USD[code];
  const num = Number(amount);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Number((num * fx).toFixed(2));
}

function getHmacKey() {
  const seed = process.env.UNLOCK_SECRET || 'lunastudio-ipn-v2-matiascorrea2024-7f9a3b1e';
  return crypto.createHash('sha256').update(seed).digest();
}

export function signUnlockToken(domain, txnId) {
  const cleanDomain = normalizeDomainOnly(domain) || String(domain || '').toLowerCase();
  const payload = `${cleanDomain}|${String(txnId || '').trim()}`;
  return crypto.createHmac('sha256', getHmacKey()).update(payload).digest('hex').slice(0, 32);
}

export function verifyUnlockToken(domain, txnId, sig) {
  if (!domain || !txnId || !sig) return false;
  const expected = signUnlockToken(domain, txnId);
  const a = Buffer.from(String(sig), 'utf-8');
  const b = Buffer.from(expected, 'utf-8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function generateOrderNonce() {
  return crypto.randomBytes(8).toString('hex');
}

function loadStore(storePath = getUnlockStorePath()) {
  try {
    if (fs.existsSync(storePath)) {
      const parsed = JSON.parse(fs.readFileSync(storePath, 'utf-8'));
      if (parsed && typeof parsed === 'object') {
        return {
          byNonce: parsed.byNonce && typeof parsed.byNonce === 'object' ? parsed.byNonce : {},
          seenTxns: parsed.seenTxns && typeof parsed.seenTxns === 'object' ? parsed.seenTxns : {},
        };
      }
    }
  } catch (_e) {}
  return { byNonce: {}, seenTxns: {} };
}

function saveStore(store, storePath = getUnlockStorePath()) {
  try {
    fs.mkdirSync(path.dirname(storePath), { recursive: true });
    fs.writeFileSync(storePath, JSON.stringify(store, null, 2), 'utf-8');
  } catch (_e) {}
}

let activeStorePath = getUnlockStorePath();
let memStore = loadStore(activeStorePath);

function getStore() {
  const targetPath = getUnlockStorePath();
  if (targetPath !== activeStorePath) {
    activeStorePath = targetPath;
    memStore = loadStore(activeStorePath);
  }
  return memStore;
}

export function resetUnlockStore(customStorePath = null) {
  overrideStorePath = customStorePath || null;
  activeStorePath = getUnlockStorePath();
  memStore = loadStore(activeStorePath);
  return activeStorePath;
}

export function buildPayPalLinks(domain, baseUrl, nonce) {
  const cleanDomain = normalizeDomainOnly(domain) || domain;
  const cleanBase = String(baseUrl || 'https://lumastudio-api-hub.onrender.com').replace(/\/+$/, '');
  const orderNonce = nonce || generateOrderNonce();
  const notifyUrl = `${cleanBase}/api/paypal-ipn`;
  const returnUrl = `${cleanBase}/report/${encodeURIComponent(cleanDomain)}?paid=1&nonce=${encodeURIComponent(orderNonce)}`;
  const cancelUrl = `${cleanBase}/report/${encodeURIComponent(cleanDomain)}`;

  const q = (obj) => new URLSearchParams(obj).toString();

  const unlock29Url = 'https://www.paypal.com/cgi-bin/webscr?' + q({
    cmd: '_xclick',
    business: PAYPAL_BUSINESS,
    item_name: `StoreDoctor AI Custom Fix Pack (${cleanDomain})`,
    amount: '29.00',
    currency_code: 'USD',
    no_shipping: '1',
    rm: '1',
    custom: `fixpack|${cleanDomain}|${orderNonce}`,
    notify_url: notifyUrl,
    return: returnUrl,
    cancel_return: cancelUrl,
  });

  const subStore39Url = 'https://www.paypal.com/cgi-bin/webscr?' + q({
    cmd: '_xclick-subscriptions',
    business: PAYPAL_BUSINESS,
    item_name: `StoreDoctor Weekly Watchdog (${cleanDomain})`,
    a3: '39.00',
    p3: '1',
    t3: 'M',
    src: '1',
    sra: '1',
    currency_code: 'USD',
    no_shipping: '1',
    custom: `sub39|${cleanDomain}|${orderNonce}`,
    notify_url: notifyUrl,
    return: returnUrl,
    cancel_return: cancelUrl,
  });

  const subAgency199Url = 'https://www.paypal.com/cgi-bin/webscr?' + q({
    cmd: '_xclick-subscriptions',
    business: PAYPAL_BUSINESS,
    item_name: 'StoreDoctor Agency Unlimited White-Label (25 Stores + API)',
    a3: '199.00',
    p3: '1',
    t3: 'M',
    src: '1',
    sra: '1',
    currency_code: 'USD',
    no_shipping: '1',
    custom: `sub199|${cleanDomain}|${orderNonce}`,
    notify_url: notifyUrl,
    return: returnUrl,
    cancel_return: cancelUrl,
  });

  const paypalTurnkey250Url = 'https://www.paypal.com/cgi-bin/webscr?' + q({
    cmd: '_xclick',
    business: PAYPAL_BUSINESS,
    item_name: `LunaStudio 48h Turnkey Shopify Sprint (${cleanDomain})`,
    amount: '250.00',
    currency_code: 'USD',
    no_shipping: '1',
    rm: '1',
    custom: `sprint250|${cleanDomain}|${orderNonce}`,
    notify_url: notifyUrl,
    return: returnUrl,
    cancel_return: cancelUrl,
  });

  const paypalGmc79Url = 'https://www.paypal.com/cgi-bin/webscr?' + q({
    cmd: '_xclick',
    business: PAYPAL_BUSINESS,
    item_name: `LunaStudio 24h Shopify GMC Schema Rescue (${cleanDomain})`,
    amount: '79.00',
    currency_code: 'USD',
    no_shipping: '1',
    rm: '1',
    custom: `gmc79|${cleanDomain}|${orderNonce}`,
    notify_url: notifyUrl,
    return: returnUrl,
    cancel_return: cancelUrl,
  });

  const payoneerTurnkeyMailto =
    `mailto:${PAYPAL_BUSINESS}?` +
    q({
      subject: `Shopify Shield 48h Turnkey Sprint ($250 Flat) — ${cleanDomain}`,
      body: `Store URL: https://${cleanDomain}\nCollaborator Code (Themes only): \nPreferred Rail: Payoneer USD ACH (XX-1737, 1-3d) / Corporate Card / PayPal\nScope: 48h Turnkey Duplicate-Theme Install ($250 Flat, 100% Working-Code Guarantee)\n`,
    });

  return {
    nonce: orderNonce,
    unlock29Url,
    paypalGmc79Url,
    paypalTurnkey250Url,
    subStore39Url,
    subAgency199Url,
    payoneerTurnkeyMailto,
    shieldLandingUrl: 'https://storedoctor.storedoctor-ai.workers.dev/sprint',
  };
}

export async function handlePayPalIpn(rawFormBody, verifyEndpoint = process.env.PAYPAL_IPN_VERIFY_URL || DEFAULT_VERIFY_URL) {
  const raw = String(rawFormBody || '').trim();
  if (!raw) return { ok: false, verified: false, reason: 'empty_body' };

  const validateBody = `cmd=_notify-validate&${raw}`;
  const resp = await fetch(verifyEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': 'LunaStudio-StoreDoctor-IPN/2.0',
    },
    body: validateBody,
  });
  const verifyText = (await resp.text()).trim();
  if (verifyText !== 'VERIFIED') {
    return { ok: false, verified: false, reason: 'paypal_invalid', verifyText };
  }

  const params = new URLSearchParams(raw);
  const receiver = (params.get('receiver_email') || params.get('business') || '').trim().toLowerCase();
  if (receiver !== PAYPAL_BUSINESS.toLowerCase()) {
    return { ok: false, verified: true, reason: 'receiver_mismatch', receiver };
  }

  const txnType = (params.get('txn_type') || '').trim().toLowerCase();
  const paymentStatus = (params.get('payment_status') || '').trim();
  const txnId = (params.get('txn_id') || params.get('subscr_id') || '').trim();
  const rawGross = Number(params.get('mc_gross'));
  const rawAmt3 = Number(params.get('mc_amount3'));
  const gross = Number.isFinite(rawGross) && rawGross > 0
    ? rawGross
    : (Number.isFinite(rawAmt3) && rawAmt3 > 0 ? rawAmt3 : 0);
  const currency = (params.get('mc_currency') || 'USD').trim().toUpperCase();
  if (!Object.prototype.hasOwnProperty.call(CURRENCY_FX_TO_USD, currency)) {
    return { ok: false, verified: true, reason: 'unsupported_currency', currency };
  }
  const grossUsd = toUsdEquivalent(gross, currency);
  const payerEmail = (params.get('payer_email') || '').trim();
  const customRaw = (params.get('custom') || '').trim();
  const itemName = (params.get('item_name') || '').trim();

  if (!txnId) {
    return { ok: false, verified: true, reason: 'missing_txn_id' };
  }

  let tier = 'fixpack';
  let rawDomain = '';
  let nonce = '';
  if (customRaw.includes('|')) {
    const parts = customRaw.split('|');
    tier = (parts[0] || '').trim() || 'fixpack';
    rawDomain = (parts[1] || '').trim();
    nonce = (parts[2] || '').trim();
  } else if (customRaw) {
    tier = customRaw.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').slice(0, 60) || 'direct-checkout';
    rawDomain = customRaw;
  } else {
    tier = itemName ? itemName.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').slice(0, 60) : 'direct-checkout';
    rawDomain = itemName || 'direct-checkout';
  }
  const fallbackSlug = (itemName || customRaw || 'direct-checkout')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'direct-checkout';
  const domain = normalizeDomainOnly(rawDomain)
    || rawDomain.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120)
    || fallbackSlug;

  const tierKey = String(tier || '').toLowerCase();
  const minUsd = (
    tierKey.startsWith('fixpack') ||
    tierKey.startsWith('es_fixpack') ||
    tierKey.startsWith('gmc') ||
    tierKey.startsWith('es_gmc') ||
    tierKey.startsWith('sprint') ||
    tierKey.startsWith('es_sprint')
  ) ? 20 : 9;
  const subMinUsd = tierKey.includes('199')
    ? 140
    : ((tierKey.includes('39') || tierKey.startsWith('sub') || tierKey.includes('watchdog')) ? 25 : minUsd);

  const isSubSignup = txnType === 'subscr_signup' && Number.isFinite(grossUsd) && grossUsd >= subMinUsd;
  const isSubPayment = txnType === 'subscr_payment' && paymentStatus === 'Completed' && Number.isFinite(grossUsd) && grossUsd >= subMinUsd;
  const isCompletedOneTime = paymentStatus === 'Completed' && Number.isFinite(grossUsd) && grossUsd >= minUsd;
  if (!isSubSignup && !isSubPayment && !isCompletedOneTime) {
    return { ok: false, verified: true, reason: 'status_or_amount_not_eligible', paymentStatus, gross, currency, grossUsd, txnType, minUsd, subMinUsd };
  }

  const store = getStore();
  if (store.seenTxns[txnId]) {
    return { ok: true, verified: true, duplicate: true, record: store.seenTxns[txnId] };
  }

  const sig = signUnlockToken(domain, txnId);
  const record = {
    domain,
    nonce,
    txnId,
    sig,
    tier,
    gross,
    grossOriginal: Number.isFinite(gross) ? gross : 0,
    currency,
    grossUsd,
    payerEmail,
    unlockedAt: new Date().toISOString(),
  };

  store.seenTxns[txnId] = record;
  if (nonce) {
    store.byNonce[`${domain}|${nonce}`] = record;
  }
  saveStore(store, getUnlockStorePath());

  return { ok: true, verified: true, duplicate: false, record };
}

export function checkNonceStatus(domain, nonce) {
  const store = getStore();
  const cleanDomain = normalizeDomainOnly(domain) || String(domain || '').toLowerCase();
  const key = `${cleanDomain}|${String(nonce || '').trim()}`;
  const rec = store.byNonce[key] || null;
  if (!rec) return { ok: true, unlocked: false };
  return {
    ok: true,
    unlocked: true,
    domain: rec.domain,
    tier: rec.tier,
    txnId: rec.txnId,
    sig: rec.sig,
    downloadUrl: `/api/download-pack?domain=${encodeURIComponent(rec.domain)}&txn=${encodeURIComponent(rec.txnId)}&sig=${encodeURIComponent(rec.sig)}`,
    markdownUrl: `/api/download-pack?domain=${encodeURIComponent(rec.domain)}&txn=${encodeURIComponent(rec.txnId)}&sig=${encodeURIComponent(rec.sig)}&format=markdown`,
  };
}

export function getPayPalStats() {
  const store = getStore();
  const txns = Object.values(store.seenTxns || {});
  let totalGrossUsd = 0;
  let lastPaymentAt = null;
  for (const r of txns) {
    const usdVal = r.grossUsd !== undefined ? Number(r.grossUsd) : toUsdEquivalent(r.gross, r.currency || 'USD');
    totalGrossUsd += Number.isFinite(usdVal) ? usdVal : 0;
    if (r.unlockedAt && (!lastPaymentAt || r.unlockedAt > lastPaymentAt)) {
      lastPaymentAt = r.unlockedAt;
    }
  }
  return {
    ok: true,
    verifiedPaymentsCount: txns.length,
    totalGrossUsd: Number(totalGrossUsd.toFixed(2)),
    lastPaymentAt,
  };
}
