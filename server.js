/**
 * NEXORA — сервер сайта и API продаж.
 * Без внешних зависимостей: node:http + zlib.
 *
 *   GET  /api/health   — статус сервиса
 *   GET  /api/stats    — публичная статистика
 *   GET  /api/pricing  — конфигурация тарифов
 *   POST /api/contact  — форма обратной связи
 *   POST /api/subscribe — подписка на рассылку
 *   POST /api/order    — оформление заказа (генерирует ключ лицензии)
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const store = require('./lib/store');
const pricing = require('./lib/pricing');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');
const VERSION = require('./package.json').version;

/* ---------- MIME-типы и статика ---------- */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.json', '.xml', '.txt', '.svg']);

function securityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  // Никаких X-Frame-Options / frame-ancestors: сайт должен открываться
  // внутри превью-фрейма платформы и любых других обёрток.
}

/* ---------- Лимитер запросов (in-memory) ---------- */
const buckets = new Map();
const RATE_LIMIT = 120; // запросов
const RATE_WINDOW = 60_000; // мс

function rateLimited(ip) {
  const now = Date.now();
  const bucket = buckets.get(ip);
  if (!bucket || now - bucket.start > RATE_WINDOW) {
    buckets.set(ip, { start: now, count: 1 });
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT;
}

// Периодическая уборка старых бакетов
setInterval(() => {
  const now = Date.now();
  for (const [ip, b] of buckets) {
    if (now - b.start > RATE_WINDOW * 2) buckets.delete(ip);
  }
}, RATE_WINDOW).unref?.();

/* ---------- Вспомогательные ---------- */
function sendJSON(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body);
}

function readBody(req, limit = 100 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('Слишком большое тело запроса'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Некорректный JSON'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res, urlPath) {
  // Защита от path traversal
  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    sendJSON(res, 403, { ok: false, error: 'Доступ запрещён' });
    return;
  }

  let stat = fs.existsSync(filePath) ? fs.statSync(filePath) : null;
  if (stat && stat.isDirectory()) {
    filePath = path.join(filePath, 'index.html');
    stat = fs.existsSync(filePath) ? fs.statSync(filePath) : null;
  }

  // SPA-поведение: неизвестные пути → страница 404 (статус 404)
  if (!stat) {
    filePath = path.join(PUBLIC_DIR, '404.html');
    stat = fs.existsSync(filePath) ? fs.statSync(filePath) : null;
    if (!stat) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 — страница не найдена');
      return;
    }
    res.statusCode = 404;
  }

  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME[ext] || 'application/octet-stream';
  const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;

  securityHeaders(res);
  res.setHeader('Content-Type', mime);
  res.setHeader('ETag', etag);
  res.setHeader('Last-Modified', stat.mtime.toUTCString());
  res.setHeader(
    'Cache-Control',
    ext === '.html' ? 'no-cache' : 'public, max-age=86400'
  );
  // Шрифты и ассеты должны загружаться даже из sandbox-фреймов
  // с непрозрачным origin (CORS-mode запросы).
  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304);
    res.end();
    return;
  }

  // Буферизуем и всегда передаём точный Content-Length — так ответ
  // корректно проходит через любые обратные прокси (streamed gzip
  // некоторые из них обрезают, из-за чего страница открывается белой).
  const raw = fs.readFileSync(filePath);
  const acceptGzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  const isHead = req.method === 'HEAD';

  if (acceptGzip && COMPRESSIBLE.has(ext)) {
    const gz = zlib.gzipSync(raw, { level: 6 });
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Vary', 'Accept-Encoding');
    res.setHeader('Content-Length', gz.length);
    res.end(isHead ? undefined : gz);
  } else {
    res.setHeader('Content-Length', raw.length);
    res.end(isHead ? undefined : raw);
  }
}

/* ---------- API ---------- */
const handlers = {
  'GET /api/health': (req, res) => {
    sendJSON(res, 200, {
      ok: true,
      service: 'nexora-api',
      version: VERSION,
      uptime: Math.round(process.uptime()),
      time: new Date().toISOString(),
    });
  },

  'GET /api/stats': (req, res) => {
    const db = store.stats();
    sendJSON(res, 200, {
      ok: true,
      teams: 2400 + Math.floor(db.orders / 10), // демо-шкала от реальных заказов
      uptime: 99.98,
      nps: 72,
      hoursSaved: 1250000,
    });
  },

  'GET /api/pricing': (req, res) => {
    sendJSON(res, 200, {
      ok: true,
      plans: pricing.PLANS,
      promos: Object.entries(pricing.PROMOS).map(([code, p]) => ({ code, ...p })),
    });
  },

  'POST /api/contact': async (req, res) => {
    const body = await readBody(req);

    const name = pricing.cleanStr(body.name, { min: 2, max: 120, field: 'name' });
    if (!name.ok) return sendJSON(res, 400, { ok: false, error: name.error });

    const email = pricing.cleanEmail(body.email);
    if (!email.ok) return sendJSON(res, 400, { ok: false, error: email.error });

    const company = pricing.cleanStr(body.company || '', { min: 0, max: 200, field: 'company' });
    if (!company.ok) return sendJSON(res, 400, { ok: false, error: company.error });

    const topic = pricing.cleanEnum(
      body.topic || 'other',
      ['sales', 'support', 'partnership', 'press', 'other'],
      'topic'
    );
    if (!topic.ok) return sendJSON(res, 400, { ok: false, error: topic.error });

    const message = pricing.cleanStr(body.message, { min: 10, max: 5000, field: 'message' });
    if (!message.ok) return sendJSON(res, 400, { ok: false, error: message.error });

    if (body.consent !== true) {
      return sendJSON(res, 400, { ok: false, error: 'Нужно согласие на обработку данных' });
    }

    const seq = store.nextId('ticket');
    const ticket = pricing.makeTicketId(seq);
    store.append('contacts', {
      ticket,
      name: name.value,
      email: email.value,
      company: company.value,
      topic: topic.value,
      message: message.value,
    });

    sendJSON(res, 201, { ok: true, ticket });
  },

  'POST /api/subscribe': async (req, res) => {
    const body = await readBody(req);
    const email = pricing.cleanEmail(body.email);
    if (!email.ok) return sendJSON(res, 400, { ok: false, error: email.error });

    const exists = store.has('subscribers', (s) => s.email === email.value);
    if (!exists) {
      store.append('subscribers', { email: email.value, source: 'footer' });
    }
    sendJSON(res, 201, { ok: true, already: exists });
  },

  'POST /api/order': async (req, res) => {
    const body = await readBody(req);

    const planId = pricing.cleanEnum(body.plan, ['solo', 'team'], 'plan');
    if (!planId.ok) return sendJSON(res, 400, { ok: false, error: planId.error });

    const billing = pricing.cleanEnum(body.billing, ['monthly', 'yearly'], 'billing');
    if (!billing.ok) return sendJSON(res, 400, { ok: false, error: billing.error });

    const seats = pricing.cleanInt(body.seats, { min: 1, max: 60, field: 'seats' });
    if (!seats.ok) return sendJSON(res, 400, { ok: false, error: seats.error });

    const email = pricing.cleanEmail(body.email);
    if (!email.ok) return sendJSON(res, 400, { ok: false, error: email.error });

    const promo = String(body.promo || '').toUpperCase().trim();
    if (promo && !pricing.PROMOS[promo]) {
      return sendJSON(res, 400, { ok: false, error: 'Промокод не найден или недействителен' });
    }

    // Сервер пересчитывает сумму — клиентским цифрам не доверяем
    const calc = pricing.calcOrder(planId.value, billing.value, seats.value, promo);
    if (!calc.ok) return sendJSON(res, 400, { ok: false, error: calc.error });

    const seq = store.nextId('order');
    const order = {
      id: pricing.makeOrderId(seq),
      licenseKey: pricing.generateLicenseKey(),
      plan: calc.plan,
      planName: calc.planName,
      billing: calc.billing,
      seats: calc.seats,
      email: email.value,
      promo: calc.promo,
      total: calc.finalTotal,
      listTotal: calc.total,
      perMonth: calc.perMonth,
      currency: calc.currency,
    };
    store.append('orders', order);

    sendJSON(res, 201, {
      ok: true,
      order: {
        id: order.id,
        licenseKey: order.licenseKey,
        planName: order.planName,
        billing: order.billing,
        seats: order.seats,
        total: order.total,
        perMonth: order.perMonth,
        currency: order.currency,
      },
    });
  },
};

/* ---------- Сервер ---------- */
const server = http.createServer(async (req, res) => {
  const started = Date.now();
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);
  const ip = req.socket.remoteAddress || 'unknown';

  // Длинный keep-alive за обратным прокси (иначе прокси обрывает соединение
  // и превью иногда «не открывается»)
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;

  res.on('finish', () => {
    const line = `${req.method} ${pathname} → ${res.statusCode} · ${Date.now() - started}мс`;
    console.log(line);
  });

  if (pathname.startsWith('/api/')) {
    securityHeaders(res);
    if (rateLimited(ip)) {
      sendJSON(res, 429, { ok: false, error: 'Слишком много запросов, попробуйте позже' });
      return;
    }
    const key = `${req.method} ${pathname.replace(/\/+$/, '') || '/'}`;
    const handler = handlers[key];
    if (!handler) {
      sendJSON(res, 404, { ok: false, error: 'API-эндпоинт не найден' });
      return;
    }
    try {
      await handler(req, res);
    } catch (err) {
      console.error('API error:', err.message);
      if (!res.headersSent) {
        sendJSON(res, 500, { ok: false, error: err.message || 'Внутренняя ошибка' });
      }
    }
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    securityHeaders(res);
    sendJSON(res, 405, { ok: false, error: 'Метод не поддерживается' });
    return;
  }

  serveStatic(req, res, pathname === '/' ? '/index.html' : pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`\n  NEXORA ${VERSION} · http://${HOST}:${PORT}`);
  console.log(`  Статика: ${PUBLIC_DIR}`);
  console.log(`  API: /api/health · /api/stats · /api/pricing · /api/order · /api/contact · /api/subscribe\n`);
});

function shutdown(signal) {
  console.log(`\n${signal}: останавливаем сервер…`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
