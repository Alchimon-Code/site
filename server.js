/* ============================================================================
   ALCHIMON · server.js — статика + API магазина. Zero-dep Node.js ≥ 18.
   API:
     GET  /api/health    — проверка
     GET  /api/catalog   — 20 программ + тарифы + комплект
     POST /api/order     — { productId, term, hwid, email } → ключ активации
     POST /api/subscribe — { email }
   ========================================================================== */
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const pricing = require('./lib/pricing');

const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
};

const compressible = new Set(['.html', '.css', '.js', '.json', '.svg', '.xml', '.txt']);

function sendJSON(res, status, data) {
  const body = Buffer.from(JSON.stringify(data));
  res.writeHead(status, {
    'Content-Type': MIME['.json'],
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 32 * 1024) { reject(new Error('Слишком большой запрос')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) { resolve({}); return; }
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch (e) { reject(new Error('Некорректный JSON')); }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res, pathname) {
  let filePath = path.normalize(path.join(PUBLIC_DIR, decodeURIComponent(pathname)));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    sendJSON(res, 403, { error: 'Доступ запрещён' });
    return;
  }
  if (pathname.endsWith('/')) filePath = path.join(filePath, 'index.html');

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      const notFound = path.join(PUBLIC_DIR, '404.html');
      fs.readFile(notFound, (e2, buf) => {
        if (e2) { sendJSON(res, 404, { error: 'Не найдено' }); return; }
        res.writeHead(404, {
          'Content-Type': MIME['.html'],
          'Content-Length': buf.length,
          'Access-Control-Allow-Origin': '*'
        });
        res.end(buf);
      });
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    fs.readFile(filePath, (readErr, buf) => {
      if (readErr) { sendJSON(res, 500, { error: 'Ошибка чтения файла' }); return; }
      const enc = (req.headers['accept-encoding'] || '').toString();
      const headers = {
        'Content-Type': type,
        'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
        'Last-Modified': stat.mtime.toUTCString()
      };
      if (compressible.has(ext) && /\bgzip\b/.test(enc) && buf.length > 512) {
        const gz = zlib.gzipSync(buf);
        headers['Content-Encoding'] = 'gzip';
        headers['Content-Length'] = gz.length;
        res.writeHead(200, headers);
        res.end(gz);
      } else {
        headers['Content-Length'] = buf.length;
        res.writeHead(200, headers);
        res.end(buf);
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  try {
    // ---------- API ----------
    if ('GET' === req.method && '/api/health' === pathname) {
      sendJSON(res, 200, { ok: true, service: 'alchimonstore', version: '5.1.0' });
      return;
    }

    if ('GET' === req.method && '/api/catalog' === pathname) {
      sendJSON(res, 200, {
        products: pricing.listProducts(),
        plans: pricing.PLANS,
        bundle: pricing.BUNDLE
      });
      return;
    }

    if ('POST' === req.method && '/api/order' === pathname) {
      const order = await readBody(req);
      const isBundle = order.productId === pricing.BUNDLE.id;
      const total = isBundle
        ? pricing.calculateBundleTotal()
        : pricing.calculateTotal({ productId: order.productId, term: order.term });
      if (!total.ok) { sendJSON(res, 400, { error: total.error }); return; }
      sendJSON(res, 200, {
        orderId: pricing.makeOrderId(),
        activationKey: pricing.makeLicenseKey(),
        productId: total.productId,
        productName: total.productName,
        term: total.term,
        termLabel: total.termLabel,
        total: total.total,
        currency: 'RUB',
        demo: true,
        message: 'Демо-режим: оплата не списана, ключ выдан локально.'
      });
      return;
    }

    if ('POST' === req.method && '/api/subscribe' === pathname) {
      const body = await readBody(req);
      if (!body.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
        sendJSON(res, 400, { error: 'Некорректный email' });
        return;
      }
      sendJSON(res, 200, { ok: true, message: 'Подписка оформлена' });
      return;
    }

    // ---------- Статика ----------
    if ('GET' === req.method || 'HEAD' === req.method) {
      serveStatic(req, res, pathname);
      return;
    }
    sendJSON(res, 405, { error: 'Метод не поддерживается' });
  } catch (err) {
    sendJSON(res, 500, { error: err.message || 'Внутренняя ошибка' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`ALCHIMON · Гримуар расчётов запущен → http://localhost:${PORT}`);
  console.log(`Каталог: ${pricing.listProducts().length} программ · комплект ${pricing.formatPrice(pricing.BUNDLE.price)}`);
});
