import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import runHandler from './api/run.js';
import openapiHandler from './api/openapi.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const INDEX_HTML = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf-8');

function wrapRes(res) {
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (obj) => {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.end(JSON.stringify(obj));
  };
  return res;
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  req.query = Object.fromEntries(u.searchParams.entries());
  wrapRes(res);

  if (req.method === 'POST') {
    const chunks = [];
    let bytes = 0;
    for await (const c of req) {
      bytes += c.length;
      if (bytes > 512 * 1024) { res.status(413).json({ ok: false, error: 'Payload too large' }); return; }
      chunks.push(c);
    }
    req.body = Buffer.concat(chunks).toString('utf-8');
  }

  if (u.pathname === '/health') {
    res.status(200).json({ ok: true, service: 'lumastudio-api-hub', version: '1.2.0' });
    return;
  }
  const ROUTE_TO_ACTION = {
    '/api/audit-shopify': 'audit-shopify',
    '/api/audit-seo': 'audit-seo',
    '/api/audit-geo': 'audit-geo',
    '/api/audit-dns': 'audit-dns',
    '/api/detect-tech': 'detect-tech',
    '/api/full-audit': 'full-audit',
    '/api/redact-pii': 'redact-pii',
    '/api/restore-pii': 'restore-pii',
    '/api/calc-fees': 'calc-fees',
    '/api/extract-contacts': 'extract-contacts',
    '/api/url-to-markdown': 'url-to-markdown',
    '/api/audit-headers': 'audit-headers',
    '/api/extract-products': 'extract-products',
  };
  if (ROUTE_TO_ACTION[u.pathname]) {
    req.query.action = ROUTE_TO_ACTION[u.pathname];
    return runHandler(req, res);
  }
  if (u.pathname === '/api/run') return runHandler(req, res);
  if (u.pathname === '/api/openapi' || u.pathname === '/api/openapi.json') return openapiHandler(req, res);
  if (u.pathname === '/' || u.pathname === '/index.html') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(INDEX_HTML);
    return;
  }
  res.status(404).json({ ok: false, error: 'Not found' });
});

server.listen(PORT, '0.0.0.0', () => console.log(`LumaStudio API Hub listening on 0.0.0.0:${PORT}`));
