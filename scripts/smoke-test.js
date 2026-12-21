/* ============================================================================
   ALCHIMON · smoke-test.js — проверка сборки и API магазина (22 проверки).
   Запуск: npm test (сервер должен быть запущен) или node scripts/smoke-test.js.
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

let BASE = process.env.BASE_URL || 'http://localhost:3000';
const PUBLIC = path.join(__dirname, '..', 'public');

let passed = 0, failed = 0;

function ok(name, cond, detail) {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.error(`  ✗ ${name}${detail ? ' — ' + detail : ''}`); }
}

async function json(url, opts) {
  const r = await fetch(BASE + url, opts);
  const data = await r.json().catch(() => ({}));
  return { status: r.status, data };
}

/** Если сервер не отвечает — поднимаем свой на свободном порту. */
async function ensureServer() {
  try {
    const r = await fetch(BASE + '/api/health', { signal: AbortSignal.timeout(1500) });
    if (r.ok) return null;
  } catch (e) { /* не запущен */ }

  const port = process.env.TEST_PORT || 3456;
  const child = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: Object.assign({}, process.env, { PORT: String(port), HOST: '127.0.0.1' }),
    stdio: 'ignore'
  });
  BASE = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(BASE + '/api/health', { signal: AbortSignal.timeout(500) });
      if (r.ok) return child;
    } catch (e) { /* ещё стартует */ }
    await new Promise((s) => setTimeout(s, 250));
  }
  child.kill('SIGKILL');
  throw new Error('Не удалось поднять тестовый сервер');
}

(async () => {
  console.log('\nALCHIMON · Smoke-тесты\n');
  const server = await ensureServer();
  if (server) console.log('  (поднят тестовый сервер ' + BASE + ')');

  /* ---------- API ---------- */
  const health = await json('/api/health');
  ok('GET /api/health → 200', health.status === 200);
  ok('service = alchimonstore', health.data.service === 'alchimonstore');

  const catalog = await json('/api/catalog');
  ok('GET /api/catalog → 200', catalog.status === 200);
  ok('20 продуктов', catalog.data.products && catalog.data.products.length === 20,
    `фактически ${catalog.data.products && catalog.data.products.length}`);
  ok('3 тарифа (30 дней / 1 год / бессрочно)',
    catalog.data.plans && catalog.data.plans.length === 3);
  ok('комплект = 49 900 ₽', catalog.data.bundle && catalog.data.bundle.price === 49900,
    `фактически ${catalog.data.bundle && catalog.data.bundle.price}`);

  const order = await json('/api/order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId: 'electrozen', term: 'perp', hwid: 'TEST-HWID', email: 'test@example.com' })
  });
  ok('POST /api/order → 200', order.status === 200);
  ok('ключ формата ALCH-XXXX-XXXX-XXXX', /^ALCH-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(order.data.activationKey || ''),
    `фактически ${order.data.activationKey}`);
  ok('итог = 3 890 ₽ (ЭлектроЩит бессрочно)', order.data.total === 3890,
    `фактически ${order.data.total}`);

  const badOrder = await json('/api/order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId: 'nesuschestvuet', term: 'perp' })
  });
  ok('неизвестный продукт → 400', badOrder.status === 400);

  const badTerm = await json('/api/order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId: 'deskzen', term: 'vechno' })
  });
  ok('неизвестный тариф → 400', badTerm.status === 400);

  const bundle = await json('/api/order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId: 'bundle20', term: 'perp', email: 'test@example.com' })
  });
  ok('комплект → 200 и 49 900 ₽', bundle.status === 200 && bundle.data.total === 49900,
    `фактически ${bundle.data.total}`);

  const sub = await json('/api/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'reader@example.com' })
  });
  ok('POST /api/subscribe → 200', sub.status === 200);

  const badSub = await json('/api/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'nope' })
  });
  ok('плохой email → 400', badSub.status === 400);

  /* ---------- Статика ---------- */
  for (const file of ['index.html', '404.html']) {
    const r = await fetch(`${BASE}/${file}`);
    const html = await r.text();
    ok(`${file} → 200`, r.status === 200);
    ok(`${file}: нет незаменённых {{...}}`, !/\{\{\w+\}\}/.test(html), 'остались шаблонные метки');
  }

  const idx = await (await fetch(`${BASE}/index.html`)).text();
  ok('index.html: 20 карточек артефактов', (idx.match(/class="artifact"/g) || []).length === 20,
    `фактически ${(idx.match(/class="artifact"/g) || []).length}`);
  ok('index.html: модалка заказа на месте', idx.includes('id="order-modal"'));
  ok('index.html: Telegram-бот указан', idx.includes('t.me/AlchimonStore_bot'));
  ok('index.html: почта поддержки указана', idx.includes('Alchimon@yandex.ru'));
  ok('index.html: библиотека гайдов на месте', idx.includes('id="guides"'));
  ok('index.html: свиток продукта на месте', idx.includes('id="folio-modal"'));
  ok('index.html: три оракула', (idx.match(/data-opanel=/g) || []).length === 3);
  ok('index.html: без абсолютных путей (/assets)', !/(href|src|action)="\//.test(idx));

  const nf = await (await fetch(`${BASE}/404.html`)).text();
  ok('404.html: секция nf на месте', nf.includes('class="nf"'));

  /* ---------- Ассеты ---------- */
  for (const f of [
    'assets/css/base.css', 'assets/css/sections.css',
    'assets/js/app.js', 'assets/fonts/fonts.css', 'assets/img/favicon.svg'
  ]) {
    ok(`файл ${f} существует`, fs.existsSync(path.join(PUBLIC, f)));
  }

  const fontsCount = fs.readdirSync(path.join(PUBLIC, 'assets/fonts')).filter(f => f.endsWith('.woff2')).length;
  ok('woff2-шрифты скачаны (>4)', fontsCount > 4, `фактически ${fontsCount}`);

  /* ---------- Итог ---------- */
  if (server) server.kill('SIGTERM');
  console.log(`\nПройдено: ${passed}, провалено: ${failed}\n`);
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error('Ошибка smoke-тестов:', e.message);
  process.exit(1);
});
